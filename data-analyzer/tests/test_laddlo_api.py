import io
import os
import uuid
from pathlib import Path

import pandas as pd

os.environ["LADDLO_INTERNAL_SECRET"] = "smoke-secret"

import app as application  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

client = TestClient(application.app)
owner = f"smoke-{uuid.uuid4().hex[:8]}"
other = f"other-{uuid.uuid4().hex[:8]}"
headers = {"X-Ladora-User": owner, "X-Ladora-Internal": "smoke-secret"}
other_headers = {"X-Ladora-User": other, "X-Ladora-Internal": "smoke-secret"}

frame = pd.DataFrame(
    {
        "order_id": [f"O{i}" for i in range(60)],
        "region": [" North ", "South", "East", "West"] * 15,
        "product": ["Alpha", "Beta", "Gamma"] * 20,
        "sales": [100 + i * 3 for i in range(60)],
        "profit": [20 + i for i in range(60)],
        "rating": [1, 2, 3, 4, 5, None] * 10,
    }
)
frame.loc[::9, "sales"] = None
frame = pd.concat([frame, frame.head(3)], ignore_index=True)

buffer = io.StringIO()
frame.to_csv(buffer, index=False)
payload = buffer.getvalue().encode()

print("health", client.get("/health").status_code)

upload = client.post(
    "/api/data/clean/upload",
    headers=headers,
    files={"file": ("sales.csv", payload, "text/csv")},
)
assert upload.status_code == 200, upload.text
dataset = upload.json()["dataset"]
dataset_id = dataset["id"]
print("upload", dataset["rows"], dataset["columns"], dataset["profile"]["qualityScore"])

assert client.get("/api/laddlo/datasets", headers={}).status_code == 401
assert client.get(f"/api/laddlo/datasets/{dataset_id}", headers=other_headers).status_code == 404

listing = client.get("/api/laddlo/datasets", headers=headers)
assert listing.status_code == 200 and listing.json()["datasets"][0]["id"] == dataset_id
print("list", len(listing.json()["datasets"]))

got = client.get(f"/api/laddlo/datasets/{dataset_id}", headers=headers)
assert got.status_code == 200
print("get", got.json()["dataset"]["rows"])

rows = client.get(
    f"/api/laddlo/datasets/{dataset_id}/rows",
    headers=headers,
    params={"page": 2, "pageSize": 10, "sortBy": "sales", "sortDir": "desc"},
)
assert rows.status_code == 200 and len(rows.json()["rows"]) == 10
print("rows", rows.json()["total"], rows.json()["pages"])

analysis = client.post(
    f"/api/laddlo/datasets/{dataset_id}/analysis",
    headers=headers,
    json={"groupBy": "region", "metric": "sales"},
)
assert analysis.status_code == 200, analysis.text
print("analysis", len(analysis.json()["analysis"]["statistics"]), analysis.json()["insights"]["count"])

visual = client.post(
    f"/api/laddlo/datasets/{dataset_id}/visualize",
    headers=headers,
    json={"type": "bar", "x": "region", "y": "sales", "aggregation": "mean"},
)
assert visual.status_code == 200, visual.text
print("visual", visual.json()["chart"]["type"], len(visual.json()["chart"]["data"]))

insights = client.post(
    f"/api/laddlo/datasets/{dataset_id}/insights",
    headers=headers,
    json={"explain": False},
)
assert insights.status_code == 200
print("insights", insights.json()["count"])

ask = client.post(
    f"/api/laddlo/datasets/{dataset_id}/ask",
    headers=headers,
    json={"question": "What is the total sales?"},
)
assert ask.status_code == 200, ask.text
print("ask", ask.json()["source"], ask.json()["answer"][:60])

prep = client.post(
    f"/api/laddlo/datasets/{dataset_id}/ml/prepare",
    headers=headers,
    json={"target": "profit", "problem": "regression"},
)
assert prep.status_code == 200, prep.text
print("prep", prep.json()["preparation"]["trainRows"], prep.json()["preparation"]["encodedFeatureCount"])

train = client.post(
    f"/api/laddlo/datasets/{dataset_id}/ml/train",
    headers=headers,
    json={"target": "profit", "confirm": True, "algorithm": "linear_regression"},
)
assert train.status_code == 200, train.text
print("train", train.json()["training"]["metrics"])

workflow = client.post(
    f"/api/laddlo/datasets/{dataset_id}/workflow",
    headers=headers,
    json={
        "instruction": "Fill missing sales with the median, trim region and drop duplicates",
        "operations": [
            {"op": "fill_missing", "columns": ["sales"], "method": "median"},
            {"op": "trim_text", "columns": ["region"]},
            {"op": "drop_duplicates"},
        ],
    },
)
assert workflow.status_code == 200, workflow.text
print("workflow", workflow.json()["before"], workflow.json()["after"], [s["status"] for s in workflow.json()["steps"]])

for fmt in ("csv", "json", "xlsx"):
    export = client.get(
        f"/api/laddlo/datasets/{dataset_id}/export",
        headers=headers,
        params={"format": fmt},
    )
    assert export.status_code == 200, (fmt, export.text)
    print("export", fmt, len(export.content))

for fmt in ("json", "html", "pdf", "xlsx"):
    report = client.get(
        f"/api/laddlo/datasets/{dataset_id}/report",
        headers=headers,
        params={"format": fmt, "explain": False},
    )
    assert report.status_code == 200, (fmt, report.text[:300])
    print("report", fmt, len(report.content))

second_buffer = io.StringIO()
frame[["order_id", "region"]].to_csv(second_buffer, index=False)
second = client.post(
    "/api/data/clean/upload",
    headers=headers,
    files={"file": ("lookup.csv", second_buffer.getvalue().encode(), "text/csv")},
)
assert second.status_code == 200, second.text
second_id = second.json()["dataset"]["id"]

merge = client.post(
    "/api/laddlo/datasets/merge",
    headers=headers,
    json={
        "datasetIds": [dataset_id, second_id],
        "mode": "join",
        "how": "left",
        "leftKey": "order_id",
        "rightKey": "order_id",
        "name": "merged-smoke",
    },
)
assert merge.status_code == 200, merge.text
print("merge", merge.json()["merge"]["rowsAfter"], merge.json()["merge"]["columnsAfter"])
merged_id = merge.json()["dataset"]["id"]

# Clean up only this smoke owner's records.
clean_dir = Path("uploads/clean")
for path in clean_dir.glob("*.json"):
    try:
        text = path.read_text(encoding="utf-8")
    except OSError:
        continue
    if owner in text:
        dataset_key = path.stem
        for suffix in (".json", ".csv", ".txt", ".xlsx", ".original.csv"):
            (clean_dir / f"{dataset_key}{suffix}").unlink(missing_ok=True)

print("SMOKE API OK", dataset_id, second_id, merged_id)
