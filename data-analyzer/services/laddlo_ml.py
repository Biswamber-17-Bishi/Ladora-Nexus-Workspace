"""Machine-learning preparation and small, dependency-free model experiments.

The preparation pipeline is deterministic and explicit: target selection,
missing-value handling, categorical encoding, scaling, train/test split,
class-imbalance detection and leakage warnings. Model training only runs when
the caller explicitly confirms it.

Models are implemented with NumPy so the module works with the existing
requirements (no scikit-learn install required). Datasets are sampled and
feature counts are bounded to keep requests responsive.
"""

from __future__ import annotations

import math
import re
from datetime import datetime, timezone

import numpy as np
import pandas as pd

MAX_TRAIN_ROWS = 20_000
MAX_KMEANS_ROWS = 8_000
MAX_FEATURES = 80
MAX_CATEGORIES = 20
DEFAULT_SEED = 42


class MLError(ValueError):
    """Raised when an ML request is invalid or unsafe to run."""


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _number(value):
    if value is None:
        return None

    try:
        number = float(value)
    except (TypeError, ValueError):
        return None

    if math.isnan(number) or math.isinf(number):
        return None

    return round(number, 6)


def _scalar(value):
    if value is None:
        return None

    if isinstance(value, (np.integer,)):
        return int(value)

    if isinstance(value, (np.floating,)):
        return _number(value)

    if isinstance(value, (np.bool_,)):
        return bool(value)

    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass

    return value if isinstance(value, (str, int, float, bool)) else str(value)


def _is_numeric(series: pd.Series) -> bool:
    return pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series)


def _safe_name(name: str) -> str:
    cleaned = re.sub(r"[^0-9a-zA-Z]+", "_", str(name)).strip("_").lower()
    return cleaned or "feature"


def _detect_problem(dataframe: pd.DataFrame, target: str | None, requested: str | None) -> str:
    requested = str(requested or "auto").lower()

    if requested in {"regression", "classification", "clustering"}:
        return requested

    if not target:
        return "clustering"

    series = dataframe[target].dropna()

    if _is_numeric(series) and series.nunique() > 12:
        return "regression"

    return "classification"


def _choose_features(
    dataframe: pd.DataFrame,
    target: str | None,
    requested: list[str] | None,
) -> list[str]:
    available = [str(column) for column in dataframe.columns]

    if requested:
        features = [str(name) for name in requested if str(name) in available and str(name) != target]
    else:
        features = [name for name in available if name != target]

    if not features:
        raise MLError("Select at least one feature column.")

    if len(features) > MAX_FEATURES:
        raise MLError(
            f"Too many features ({len(features)}). Keep at most {MAX_FEATURES}."
        )

    return features


def _feature_warnings(
    dataframe: pd.DataFrame,
    features: list[str],
    target: str | None,
    problem: str,
) -> tuple[list[str], list[dict]]:
    warnings: list[str] = []
    target_correlation: list[dict] = []
    rows = max(int(dataframe.shape[0]), 1)

    for feature in features:
        series = dataframe[feature]
        lower = feature.lower()

        if target and (lower == target.lower() or lower.startswith(f"{target.lower()}_")):
            warnings.append(
                f'"{feature}" looks derived from the target and will leak the answer.'
            )

        if int(series.nunique(dropna=True)) >= rows and rows > 10:
            warnings.append(
                f'"{feature}" is unique on almost every row (likely an ID); '
                "it adds noise and can memorise rows."
            )

        if target and _is_numeric(series) and problem == "regression":
            try:
                correlation = pd.to_numeric(series, errors="coerce").corr(
                    pd.to_numeric(dataframe[target], errors="coerce")
                )
            except Exception:  # noqa: BLE001
                correlation = None

            if correlation is not None and not pd.isna(correlation):
                value = _number(correlation)
                target_correlation.append({"feature": feature, "correlation": value})

                if value is not None and abs(value) > 0.98:
                    warnings.append(
                        f'"{feature}" correlates {value:.2f} with the target — '
                        "check whether it is a copy or a post-outcome field."
                    )

    target_correlation.sort(key=lambda item: abs(item.get("correlation") or 0), reverse=True)

    return warnings, target_correlation[:12]


def _clean_features(
    dataframe: pd.DataFrame,
    features: list[str],
    *,
    handle_missing: str,
) -> tuple[pd.DataFrame, list[str], list[str], dict]:
    frame = dataframe[features].copy()
    numeric = [feature for feature in features if _is_numeric(frame[feature])]
    categorical = [feature for feature in features if feature not in numeric]
    meta: dict = {"filled": {}, "encoded": {}}

    if str(handle_missing).lower() == "drop":
        frame = frame.dropna(subset=features)
    else:
        for feature in numeric:
            values = pd.to_numeric(frame[feature], errors="coerce")
            fill = values.median()

            if pd.isna(fill):
                fill = 0.0

            frame[feature] = values.fillna(fill)
            meta["filled"][feature] = _number(fill)

        for feature in categorical:
            frame[feature] = frame[feature].astype("string").fillna("Unknown")

    for feature in categorical:
        frame[feature] = frame[feature].astype("string").fillna("Unknown")

    return frame, numeric, categorical, meta


def _build_matrix(
    frame: pd.DataFrame,
    numeric: list[str],
    categorical: list[str],
    *,
    scale: bool,
    categories: dict | None = None,
) -> tuple[np.ndarray, list[str], dict, dict]:
    """Return (matrix, feature_names, categories, scaling)."""

    parts: list[np.ndarray] = []
    names: list[str] = []
    scaling: dict = {}
    categories = categories or {}

    for feature in numeric:
        values = pd.to_numeric(frame[feature], errors="coerce").astype(float).to_numpy()
        scaling[feature] = {"mean": 0.0, "std": 1.0}

        if scale:
            mean = float(np.nanmean(values)) if values.size else 0.0
            std = float(np.nanstd(values)) if values.size else 1.0

            if not std or math.isnan(std):
                std = 1.0

            values = (values - mean) / std
            scaling[feature] = {"mean": _number(mean), "std": _number(std)}

        parts.append(values.reshape(-1, 1))
        names.append(feature)

    for feature in categorical:
        series = frame[feature].astype("string").fillna("Unknown")
        known = categories.get(feature)

        if not known:
            top = series.value_counts().head(MAX_CATEGORIES).index.tolist()
            known = [str(value) for value in top]
            categories[feature] = known

        for value in known:
            parts.append(
                (series == str(value)).astype(float).to_numpy().reshape(-1, 1)
            )
            names.append(f"{feature}={value}")

        other = ~series.isin([str(value) for value in known])
        parts.append(other.astype(float).to_numpy().reshape(-1, 1))
        names.append(f"{feature}=Other")

    if not parts:
        raise MLError("No usable feature columns were produced.")

    matrix = np.hstack(parts)

    return matrix, names, categories, scaling


def _split(
    matrix: np.ndarray,
    target: np.ndarray | None,
    test_size: float,
    problem: str,
    seed: int,
) -> tuple[np.ndarray, np.ndarray, np.ndarray | None, np.ndarray | None]:
    count = int(matrix.shape[0])

    if count < 8:
        raise MLError("At least 8 complete rows are required to prepare a model.")

    try:
        test_size = float(test_size)
    except (TypeError, ValueError):
        test_size = 0.2

    test_size = min(0.4, max(0.1, test_size))
    rng = np.random.default_rng(seed)
    indices = np.arange(count)

    if problem == "clustering" or target is None:
        rng.shuffle(indices)
        cut = max(1, int(round(count * (1 - test_size))))
        return matrix[indices[:cut]], matrix[indices[cut:]], None, None

    if problem == "classification":
        train_parts: list[np.ndarray] = []
        test_parts: list[np.ndarray] = []

        for label in np.unique(target):
            label_indices = indices[target == label]
            rng.shuffle(label_indices)
            test_count = max(1, int(round(len(label_indices) * test_size)))

            if len(label_indices) < 2:
                train_parts.append(label_indices)
                continue

            test_parts.append(label_indices[:test_count])
            train_parts.append(label_indices[test_count:])

        train_idx = np.concatenate(train_parts) if train_parts else indices
        test_idx = np.concatenate(test_parts) if test_parts else indices[:1]
    else:
        rng.shuffle(indices)
        cut = max(1, int(round(count * (1 - test_size))))
        train_idx, test_idx = indices[:cut], indices[cut:]

    return (
        matrix[train_idx],
        matrix[test_idx],
        target[train_idx] if target is not None else None,
        target[test_idx] if target is not None else None,
    )


def _prepare(
    dataframe: pd.DataFrame,
    spec: dict,
) -> dict:
    spec = spec or {}
    target = str(spec.get("target") or "").strip()
    target = target if target in dataframe.columns else ""

    if not target and str(spec.get("problem") or "").lower() not in {"clustering"}:
        raise MLError("Choose the target column to predict.")

    problem = _detect_problem(dataframe, target, spec.get("problem"))
    features = _choose_features(dataframe, target, spec.get("features"))

    if problem == "regression" and not _is_numeric(dataframe[target]):
        raise MLError(f'Target "{target}" must be numeric for regression.')

    frame = dataframe.copy()

    if target:
        frame = frame.dropna(subset=[target])

    rows_before = int(dataframe.shape[0])
    clean, numeric, categorical, fill_meta = _clean_features(
        frame,
        features,
        handle_missing=spec.get("handleMissing") or "median",
    )

    # Keep target aligned with the cleaned frame.
    if target:
        target_series = frame.loc[clean.index, target]
    else:
        target_series = None

    warnings, target_correlation = _feature_warnings(clean, features, target, problem)

    dropped = max(0, int(frame.shape[0]) - int(clean.shape[0]))

    if dropped:
        warnings.append(f"{dropped} row(s) with missing feature values were handled.")

    matrix, feature_names, categories, scaling = _build_matrix(
        clean,
        numeric,
        categorical,
        scale=bool(spec.get("scale", True)),
    )

    if problem == "classification":
        labels, encoded = np.unique(target_series.astype("string").fillna("Unknown"), return_inverse=True)
        target_values = encoded
        class_labels = [str(label) for label in labels]

        counts = np.bincount(encoded)
        ratio = float(counts.min() / counts.max()) if len(counts) and counts.max() else 1.0

        if ratio < 0.25:
            warnings.append(
                "Class imbalance detected "
                f"({', '.join(f'{label}: {int(count)}' for label, count in zip(class_labels, counts))}). "
                "Accuracy alone will be misleading; inspect precision/recall."
            )
    else:
        class_labels = []
        counts = np.array([])
        ratio = None
        target_values = (
            pd.to_numeric(target_series, errors="coerce").astype(float).to_numpy()
            if target_series is not None
            else None
        )

    if target_values is not None:
        valid = ~pd.isna(target_values)

        if not valid.all():
            matrix = matrix[valid]
            target_values = target_values[valid]
            warnings.append("Rows with an unreadable target value were dropped.")

    try:
        seed = int(spec.get("seed") or DEFAULT_SEED)
    except (TypeError, ValueError):
        seed = DEFAULT_SEED

    X_train, X_test, y_train, y_test = _split(
        matrix,
        target_values,
        spec.get("testSize") or 0.2,
        problem,
        seed,
    )

    if X_train.shape[1] > 400:
        raise MLError("The encoded feature matrix is too wide. Reduce categories or features.")

    preview_frame = clean[features].head(8).copy()

    if target:
        preview_frame[target] = target_series.head(8).values

    preview_rows = [
        {str(column): _scalar(value) for column, value in row.items()}
        for row in preview_frame.to_dict(orient="records")
    ]

    return {
        "matrix": matrix,
        "X_train": X_train,
        "X_test": X_test,
        "y_train": y_train,
        "y_test": y_test,
        "problem": problem,
        "target": target or None,
        "features": features,
        "featureNames": feature_names,
        "numeric": numeric,
        "categorical": categorical,
        "classLabels": class_labels,
        "classCounts": [int(count) for count in counts],
        "imbalanceRatio": _number(ratio),
        "warnings": warnings,
        "targetCorrelation": target_correlation,
        "preview": {
            "columns": [str(column) for column in preview_frame.columns],
            "rows": preview_rows,
        },
        "summary": {
            "problem": problem,
            "target": target or None,
            "features": features,
            "featureCount": len(features),
            "encodedFeatureCount": int(X_train.shape[1]),
            "trainRows": int(X_train.shape[0]),
            "testRows": int(X_test.shape[0]),
            "rowsBefore": rows_before,
            "rowsUsed": int(matrix.shape[0]),
            "droppedRows": rows_before - int(matrix.shape[0]),
            "numericFeatures": numeric,
            "categoricalFeatures": categorical,
            "scaling": bool(spec.get("scale", True)),
            "handleMissing": str(spec.get("handleMissing") or "median"),
            "classBalance": (
                [
                    {"label": label, "count": int(count)}
                    for label, count in zip(class_labels, counts)
                ]
                if class_labels
                else []
            ),
            "imbalanceRatio": _number(ratio),
            "generatedAt": _now(),
        },
        "fillMeta": fill_meta,
    }


def prepare(dataframe: pd.DataFrame, spec: dict | None = None) -> dict:
    prepared = _prepare(dataframe, spec or {})

    return {
        **prepared["summary"],
        "warnings": prepared["warnings"],
        "targetCorrelation": prepared["targetCorrelation"],
        "preview": prepared["preview"],
        "sampleFeatureNames": prepared["featureNames"][:40],
    }


# ==========================================
# Metrics
# ==========================================

def _regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    y_true = np.asarray(y_true, dtype=float)
    y_pred = np.asarray(y_pred, dtype=float)
    mask = ~(np.isnan(y_true) | np.isnan(y_pred))
    y_true, y_pred = y_true[mask], y_pred[mask]

    if y_true.size == 0:
        return {"r2": None, "rmse": None, "mae": None}

    residual = y_true - y_pred
    mean = float(np.mean(y_true))
    total = float(np.sum((y_true - mean) ** 2))
    r2 = 1 - float(np.sum(residual**2)) / total if total else 0.0

    return {
        "r2": _number(r2),
        "rmse": _number(np.sqrt(np.mean(residual**2))),
        "mae": _number(np.mean(np.abs(residual))),
        "count": int(y_true.size),
    }


def _confusion(y_true: np.ndarray, y_pred: np.ndarray, classes: int) -> list[list[int]]:
    matrix = np.zeros((classes, classes), dtype=int)

    for actual, predicted in zip(y_true.astype(int), y_pred.astype(int)):
        if 0 <= actual < classes and 0 <= predicted < classes:
            matrix[actual, predicted] += 1

    return matrix.tolist()


def _classification_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    class_labels: list[str],
) -> dict:
    y_true = np.asarray(y_true, dtype=int)
    y_pred = np.asarray(y_pred, dtype=int)
    classes = len(class_labels)
    accuracy = float(np.mean(y_true == y_pred)) if y_true.size else 0.0
    precision_scores: list[float] = []
    recall_scores: list[float] = []
    f1_scores: list[float] = []

    for index in range(classes):
        true_positive = int(np.sum((y_pred == index) & (y_true == index)))
        false_positive = int(np.sum((y_pred == index) & (y_true != index)))
        false_negative = int(np.sum((y_pred != index) & (y_true == index)))
        precision = true_positive / (true_positive + false_positive) if (true_positive + false_positive) else 0.0
        recall = true_positive / (true_positive + false_negative) if (true_positive + false_negative) else 0.0
        f1 = 2 * precision * recall / (precision + recall) if (precision + recall) else 0.0
        precision_scores.append(precision)
        recall_scores.append(recall)
        f1_scores.append(f1)

    return {
        "accuracy": _number(accuracy),
        "precision": _number(np.mean(precision_scores)) if precision_scores else None,
        "recall": _number(np.mean(recall_scores)) if recall_scores else None,
        "f1": _number(np.mean(f1_scores)) if f1_scores else None,
        "confusionMatrix": _confusion(y_true, y_pred, classes),
        "classLabels": class_labels,
        "count": int(y_true.size),
    }


# ==========================================
# Models
# ==========================================

def _linear_regression(X_train, y_train, X_test, y_test) -> dict:
    X_train = np.asarray(X_train, dtype=float)
    X_test = np.asarray(X_test, dtype=float)
    y_train = np.asarray(y_train, dtype=float)

    design = np.hstack([np.ones((X_train.shape[0], 1)), X_train])
    test_design = np.hstack([np.ones((X_test.shape[0], 1)), X_test])

    coefficients, *_ = np.linalg.lstsq(design, y_train, rcond=None)
    predictions = test_design @ coefficients

    return {
        "algorithm": "linear_regression",
        "label": "Linear Regression",
        "metrics": _regression_metrics(y_test, predictions),
        "predictions": np.asarray(predictions, dtype=float)[:20].round(4).tolist(),
        "actual": np.asarray(y_test, dtype=float)[:20].round(4).tolist(),
        "featureImportance": [
            {"feature": f"bias", "importance": _number(coefficients[0])}
        ]
        + [
            {"feature": f"coefficient_{index + 1}", "importance": _number(value)}
            for index, value in enumerate(coefficients[1:])
        ],
    }


def _sigmoid(values: np.ndarray) -> np.ndarray:
    clipped = np.clip(values, -40, 40)
    return 1.0 / (1.0 + np.exp(-clipped))


def _fit_logistic_binary(X: np.ndarray, y: np.ndarray, *, iterations: int = 350, learning_rate: float = 0.25) -> np.ndarray:
    design = np.hstack([np.ones((X.shape[0], 1)), X])
    weights = np.zeros(design.shape[1])
    count = max(design.shape[0], 1)

    for _ in range(iterations):
        probabilities = _sigmoid(design @ weights)
        gradient = design.T @ (probabilities - y) / count
        gradient[1:] += 0.001 * weights[1:]
        weights -= learning_rate * gradient

    return weights


def _logistic_regression(X_train, y_train, X_test, y_test, class_labels) -> dict:
    X_train = np.asarray(X_train, dtype=float)
    X_test = np.asarray(X_test, dtype=float)
    y_train = np.asarray(y_train, dtype=int)
    classes = len(class_labels)
    weights: list[np.ndarray] = []

    if classes <= 2:
        target = (y_train == 1).astype(float) if classes == 2 else np.zeros_like(y_train, dtype=float)
        weights.append(_fit_logistic_binary(X_train, target))
        design = np.hstack([np.ones((X_test.shape[0], 1)), X_test])
        probabilities = _sigmoid(design @ weights[0])
        predictions = (probabilities >= 0.5).astype(int)
    else:
        for index in range(classes):
            target = (y_train == index).astype(float)
            weights.append(_fit_logistic_binary(X_train, target))

        design = np.hstack([np.ones((X_test.shape[0], 1)), X_test])
        scores = np.column_stack([_sigmoid(design @ weight) for weight in weights])
        predictions = np.argmax(scores, axis=1)

    metrics = _classification_metrics(y_test, predictions, class_labels)
    importance = []

    if weights:
        averaged = np.mean([np.abs(weight[1:]) for weight in weights], axis=0)
        importance = [
            {"feature": f"weight_{index + 1}", "importance": _number(value)}
            for index, value in enumerate(averaged)
        ]

    return {
        "algorithm": "logistic_regression",
        "label": "Logistic Regression",
        "metrics": metrics,
        "featureImportance": importance,
        "predictions": predictions[:20].tolist(),
        "actual": np.asarray(y_test, dtype=int)[:20].tolist(),
    }


class _TreeNode:
    __slots__ = ("feature", "threshold", "left", "right", "value", "probabilities")

    def __init__(self):
        self.feature = None
        self.threshold = None
        self.left = None
        self.right = None
        self.value = None
        self.probabilities = None


def _impurity(y: np.ndarray, problem: str) -> float:
    if y.size == 0:
        return 0.0

    if problem == "regression":
        return float(np.var(y)) * y.size

    counts = np.bincount(y.astype(int))
    probabilities = counts / max(counts.sum(), 1)
    return float(1.0 - np.sum(probabilities**2)) * y.size


def _build_tree(
    X: np.ndarray,
    y: np.ndarray,
    problem: str,
    *,
    depth: int,
    max_depth: int,
    min_samples: int,
    feature_indices: np.ndarray,
    importance: np.ndarray,
    rng: np.random.Generator,
    max_features: int | None,
) -> _TreeNode:
    node = _TreeNode()

    if problem == "regression":
        node.value = float(np.mean(y)) if y.size else 0.0
    else:
        counts = np.bincount(y.astype(int))
        node.value = int(np.argmax(counts)) if counts.size else 0
        node.probabilities = (counts / max(counts.sum(), 1)).tolist()

    if (
        depth >= max_depth
        or y.size < min_samples
        or (problem == "regression" and float(np.var(y)) <= 1e-12)
        or (problem == "classification" and len(np.unique(y)) <= 1)
    ):
        return node

    candidates = feature_indices

    if max_features and len(candidates) > max_features:
        candidates = rng.choice(candidates, size=max_features, replace=False)

    best_gain = 0.0
    best_feature = None
    best_threshold = None

    parent_impurity = _impurity(y, problem)
    count = float(y.size)

    for feature in candidates:
        column = X[:, feature]
        unique = np.unique(column)

        if unique.size < 2:
            continue

        if unique.size > 24:
            quantiles = np.quantile(column, np.linspace(0.05, 0.95, 12))
            thresholds = np.unique(quantiles)
        else:
            thresholds = (unique[:-1] + unique[1:]) / 2

        for threshold in thresholds:
            left_mask = column <= threshold
            left_count = int(left_mask.sum())

            if left_count < 2 or y.size - left_count < 2:
                continue

            left_impurity = _impurity(y[left_mask], problem)
            right_impurity = _impurity(y[~left_mask], problem)
            weighted = (left_impurity + right_impurity) / count
            gain = (parent_impurity / count) - weighted

            if gain > best_gain:
                best_gain = gain
                best_feature = int(feature)
                best_threshold = float(threshold)

    if best_feature is None or best_gain <= 1e-12:
        return node

    left_mask = X[:, best_feature] <= best_threshold
    node.feature = best_feature
    node.threshold = best_threshold
    node.left = _build_tree(
        X[left_mask],
        y[left_mask],
        problem,
        depth=depth + 1,
        max_depth=max_depth,
        min_samples=min_samples,
        feature_indices=feature_indices,
        importance=importance,
        rng=rng,
        max_features=max_features,
    )
    node.right = _build_tree(
        X[~left_mask],
        y[~left_mask],
        problem,
        depth=depth + 1,
        max_depth=max_depth,
        min_samples=min_samples,
        feature_indices=feature_indices,
        importance=importance,
        rng=rng,
        max_features=max_features,
    )

    importance[best_feature] += best_gain * y.size

    return node


def _predict_tree(node: _TreeNode, X: np.ndarray) -> np.ndarray:
    predictions = np.empty(X.shape[0], dtype=float)

    for index, row in enumerate(X):
        current = node

        while current is not None and current.feature is not None:
            current = current.left if row[current.feature] <= current.threshold else current.right

        predictions[index] = current.value if current is not None else 0.0

    return predictions


def _tree_model(X_train, y_train, X_test, problem: str, *, forest: bool) -> dict:
    rng = np.random.default_rng(DEFAULT_SEED)
    feature_indices = np.arange(X_train.shape[1])
    importance = np.zeros(X_train.shape[1])
    max_features = max(1, int(math.sqrt(X_train.shape[1]))) if problem == "classification" else max(1, X_train.shape[1] // 3)

    if not forest:
        tree = _build_tree(
            np.asarray(X_train, dtype=float),
            np.asarray(y_train),
            problem,
            depth=0,
            max_depth=7,
            min_samples=8,
            feature_indices=feature_indices,
            importance=importance,
            rng=rng,
            max_features=max_features,
        )
        predictions = _predict_tree(tree, np.asarray(X_test, dtype=float))
        trees = [tree]
    else:
        bootstraps = 24
        trees = []
        all_predictions = []

        for _ in range(bootstraps):
            sample = rng.integers(0, X_train.shape[0], size=X_train.shape[0])
            tree = _build_tree(
                np.asarray(X_train, dtype=float)[sample],
                np.asarray(y_train)[sample],
                problem,
                depth=0,
                max_depth=8,
                min_samples=5,
                feature_indices=feature_indices,
                importance=importance,
                rng=rng,
                max_features=max_features,
            )
            trees.append(tree)
            all_predictions.append(_predict_tree(tree, np.asarray(X_test, dtype=float)))

        stacked = np.vstack(all_predictions)

        if problem == "regression":
            predictions = np.mean(stacked, axis=0)
        else:
            # Majority vote per row is correct for multiclass labels; averaging
            # integer class indices would invent classes between categories.
            predictions = np.apply_along_axis(
                lambda column: int(np.bincount(column.astype(int)).argmax()),
                0,
                stacked,
            )

    importance_total = float(np.sum(importance)) or 1.0
    feature_importance = [
        {"feature": f"feature_{index + 1}", "importance": _number(value / importance_total)}
        for index, value in enumerate(importance)
    ]
    feature_importance.sort(key=lambda item: item["importance"] or 0, reverse=True)

    return {
        "algorithm": "random_forest" if forest else "decision_tree",
        "label": "Random Forest" if forest else "Decision Tree",
        "predictions": predictions[:20].tolist(),
        "allPredictions": predictions,
        "featureImportance": feature_importance[:20],
        "treeCount": len(trees),
    }


def _kmeans(X_train, k: int) -> dict:
    X = np.asarray(X_train, dtype=float)

    if X.shape[0] < k:
        raise MLError("The dataset has fewer rows than clusters.")

    rng = np.random.default_rng(DEFAULT_SEED)
    centroids = X[rng.choice(X.shape[0], size=k, replace=False)]
    labels = np.zeros(X.shape[0], dtype=int)
    iterations = 0

    for iteration in range(120):
        # Chunked assignment keeps memory bounded for wide one-hot matrices.
        new_labels = np.empty(X.shape[0], dtype=int)

        for start in range(0, X.shape[0], 500):
            chunk = X[start : start + 500]
            distances = np.linalg.norm(chunk[:, None, :] - centroids[None, :, :], axis=2)
            new_labels[start : start + chunk.shape[0]] = np.argmin(distances, axis=1)

        if iteration and np.array_equal(new_labels, labels):
            break

        labels = new_labels
        iterations = iteration + 1

        for index in range(k):
            members = X[labels == index]

            if members.size:
                centroids[index] = members.mean(axis=0)
            else:
                centroids[index] = X[rng.integers(0, X.shape[0])]

    inertia = float(np.sum((X - centroids[labels]) ** 2))
    sizes = np.bincount(labels, minlength=k)

    # Silhouette on a bounded sample.
    sample_indices = rng.choice(X.shape[0], size=min(600, X.shape[0]), replace=False)
    sample = X[sample_indices]
    sample_labels = labels[sample_indices]
    silhouette_values = []

    for index, point in enumerate(sample):
        same = sample[sample_labels == sample_labels[index]]
        other_labels = [label for label in range(k) if label != sample_labels[index]]

        if len(same) <= 1 or not other_labels:
            continue

        a = float(np.mean(np.linalg.norm(same - point, axis=1)))
        b = min(
            float(np.mean(np.linalg.norm(sample[sample_labels == label] - point, axis=1)))
            for label in other_labels
            if np.any(sample_labels == label)
        ) if any(np.any(sample_labels == label) for label in other_labels) else a
        denominator = max(a, b)

        if denominator:
            silhouette_values.append((b - a) / denominator)

    return {
        "algorithm": "kmeans",
        "label": "K-Means Clustering",
        "metrics": {
            "inertia": _number(inertia),
            "silhouette": _number(np.mean(silhouette_values)) if silhouette_values else None,
            "iterations": iterations,
            "clusters": k,
        },
        "clusterSizes": [int(size) for size in sizes],
        "labels": labels[:40].tolist(),
        "featureImportance": [],
        "treeCount": 0,
    }


def train(dataframe: pd.DataFrame, spec: dict | None = None) -> dict:
    spec = spec or {}

    if not bool(spec.get("confirm")):
        raise MLError("Model training requires explicit confirmation.")

    if dataframe.shape[0] > MAX_TRAIN_ROWS:
        frame = dataframe.sample(MAX_TRAIN_ROWS, random_state=DEFAULT_SEED)
        sampled = True
    else:
        frame = dataframe
        sampled = False

    prepared = _prepare(frame, spec)
    problem = prepared["problem"]
    algorithm = str(spec.get("algorithm") or "").strip().lower()
    allowed = {
        "regression": {"linear_regression", "decision_tree", "random_forest"},
        "classification": {"logistic_regression", "decision_tree", "random_forest"},
        "clustering": {"kmeans"},
    }

    if algorithm not in allowed[problem]:
        algorithm = {
            "regression": "linear_regression",
            "classification": "logistic_regression",
            "clustering": "kmeans",
        }[problem]

    # Tree ensembles are quadratic-ish in rows; keep training responsive.
    if algorithm in {"decision_tree", "random_forest"} and frame.shape[0] > 6_000:
        frame = frame.sample(6_000, random_state=DEFAULT_SEED)
        prepared = _prepare(frame, spec)
        sampled = True

    X_train, X_test = prepared["X_train"], prepared["X_test"]
    y_train, y_test = prepared["y_train"], prepared["y_test"]

    if problem == "clustering":
        if X_train.shape[0] > MAX_KMEANS_ROWS:
            X_train = X_train[:MAX_KMEANS_ROWS]

        try:
            k = int(spec.get("k") or 3)
        except (TypeError, ValueError):
            k = 3

        k = min(20, max(2, k))
        result = _kmeans(X_train, k)
    elif algorithm == "linear_regression":
        result = _linear_regression(X_train, y_train, X_test, y_test)
    elif algorithm == "logistic_regression":
        result = _logistic_regression(
            X_train,
            y_train,
            X_test,
            y_test,
            prepared["classLabels"],
        )
    else:
        result = _tree_model(
            X_train,
            y_train,
            X_test,
            problem,
            forest=algorithm == "random_forest",
        )

        all_predictions = result.pop("allPredictions")

        if problem == "regression":
            result["metrics"] = _regression_metrics(y_test, all_predictions)
            result["actual"] = np.asarray(y_test, dtype=float)[:20].round(4).tolist()
        else:
            result["metrics"] = _classification_metrics(
                y_test,
                np.asarray(all_predictions, dtype=int),
                prepared["classLabels"],
            )
            result["actual"] = np.asarray(y_test).astype(int).tolist()[:20]

    if problem == "classification":
        labels = prepared["classLabels"]

        def to_label(value) -> str:
            try:
                index = int(value)
            except (TypeError, ValueError):
                return str(value)

            return labels[index] if 0 <= index < len(labels) else str(value)

        result["predictions"] = [to_label(value) for value in result.get("predictions") or []]
        result["actual"] = [to_label(value) for value in result.get("actual") or []]

    # Replace placeholder feature indices with readable names.
    feature_names = prepared["featureNames"]

    for item in result.get("featureImportance") or []:
        name = str(item.get("feature") or "")

        if name.startswith("feature_") or name.startswith("weight_") or name.startswith("coefficient_"):
            try:
                index = int(name.rsplit("_", 1)[1]) - 1
            except (ValueError, IndexError):
                index = -1

            if algorithm in {"logistic_regression"}:
                index = int(name.rsplit("_", 1)[1]) - 1

            if 0 <= index < len(feature_names):
                item["feature"] = feature_names[index]

    result.update(
        {
            "problem": problem,
            "target": prepared["target"],
            "rowsUsed": prepared["summary"]["rowsUsed"],
            "trainRows": int(X_train.shape[0]),
            "testRows": int(X_test.shape[0]) if X_test is not None else 0,
            "sampleUsed": sampled,
            "warnings": prepared["warnings"] + ([
                f"Training used a {MAX_TRAIN_ROWS:,}-row sample for responsiveness."
            ] if sampled else []),
            "completedAt": _now(),
        }
    )

    return result
