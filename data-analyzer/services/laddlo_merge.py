"""Dataset joins and concatenation for the Laddlo merge workspace."""

from __future__ import annotations

import pandas as pd

from services.laddlo_analytics import _number, _scalar


class MergeError(ValueError):
    """Raised when a merge request is invalid."""


def _key_list(value) -> list[str]:
    if isinstance(value, str):
        return [value.strip()] if value.strip() else []

    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]

    return []


def merge_datasets(frames: list[tuple[str, pd.DataFrame]], spec: dict | None = None) -> dict:
    """Join or concatenate two or more dataframes.

    ``frames`` is a list of ``(label, dataframe)`` pairs in upload order.
    The first frame defines the left side of a join.
    """

    spec = spec or {}

    if len(frames) < 2:
        raise MergeError("Select at least two datasets to merge.")

    mode = str(spec.get("mode") or "join").lower()
    how = str(spec.get("how") or "inner").lower()

    if how not in {"inner", "left", "right", "outer"}:
        how = "inner"

    warnings: list[str] = []
    rows_before = [int(frame.shape[0]) for _, frame in frames]

    if mode in {"concat", "concatenate", "append"}:
        axis = 1 if str(spec.get("axis") or "rows").lower() in {"columns", "column", "1"} else 0

        if axis == 0:
            merged = pd.concat([frame for _, frame in frames], ignore_index=True, sort=False)
            note = "Concatenated rows from all datasets."
        else:
            merged = pd.concat(
                [frame.reset_index(drop=True) for _, frame in frames],
                axis=1,
                sort=False,
            )
            note = "Concatenated columns from all datasets."

        keys: list[str] = []
    elif mode in {"join", "merge"}:
        left_label, left = frames[0]
        left_keys = _key_list(spec.get("leftKey") or spec.get("keys"))
        right_keys = _key_list(spec.get("rightKey") or spec.get("keys"))
        keys = left_keys or right_keys

        if not keys:
            raise MergeError("Choose the join key column(s).")

        for key in keys:
            if key not in left.columns:
                raise MergeError(f'Join key "{key}" is not in "{left_label}".')

        merged = left

        for index, (label, right) in enumerate(frames[1:], start=1):
            right_keys_for_pair = right_keys or keys
            pair_left_keys = keys

            for key in right_keys_for_pair:
                if key not in right.columns:
                    raise MergeError(f'Join key "{key}" is not in "{label}".')

            # Allow differently named keys by renaming the right side for the
            # merge, then restoring the left-side names afterwards.
            renamed = right.copy()
            rename_map = {}

            for left_key, right_key in zip(pair_left_keys, right_keys_for_pair):
                if left_key != right_key:
                    rename_map[right_key] = left_key

            if rename_map:
                renamed = renamed.rename(columns=rename_map)

            if len(pair_left_keys) != len(right_keys_for_pair):
                raise MergeError("Left and right join keys must have the same length.")

            merged = pd.merge(
                merged,
                renamed,
                on=pair_left_keys,
                how=how,
                suffixes=("", f"_{index}"),
            )

        note = f"{how.capitalize()} join on {', '.join(keys)}."
    else:
        raise MergeError('Mode must be "join" or "concat".')

    drop_duplicates = bool(spec.get("dropDuplicates", False))

    if drop_duplicates:
        before = int(merged.shape[0])
        merged = merged.drop_duplicates()
        removed = before - int(merged.shape[0])

        if removed:
            warnings.append(f"Removed {removed} duplicate row(s) after merging.")

    if merged.empty:
        warnings.append("The merged dataset has no rows. Check the join keys and type.")

    preview = [
        {str(column): _scalar(value) for column, value in row.items()}
        for row in merged.head(15).to_dict(orient="records")
    ]

    return {
        "dataframe": merged,
        "summary": {
            "mode": "concat" if mode.startswith("concat") else "join",
            "how": how if mode.startswith("join") or mode == "merge" else None,
            "keys": keys,
            "rowsBefore": rows_before,
            "rowsAfter": int(merged.shape[0]),
            "columnsAfter": int(merged.shape[1]),
            "columnNames": [str(column) for column in merged.columns],
            "warnings": warnings,
            "note": note,
            "preview": preview,
            "columnCount": int(merged.shape[1]),
            "numericColumns": int(merged.select_dtypes(include="number").shape[1]),
            "missingCells": int(merged.isna().sum().sum()),
            "sizeBytes": int(merged.memory_usage(deep=True).sum()),
            "rowsKeptPct": _number(
                merged.shape[0] / max(sum(rows_before), 1) * 100
            ),
        },
    }
