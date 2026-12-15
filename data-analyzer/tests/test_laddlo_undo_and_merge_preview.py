import io
import os
import uuid

import pandas as pd

os.environ["LADDLO_INTERNAL_SECRET"] = "undo-secret"

import app as application  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

client = TestClient(application.app)
owner = f"undo-{uuid.uuid4().hex[:8]}"
headers = {"X-Ladora-User": owner, "X-Ladora-Internal": "undo-secret"}

frame = pd.DataFrame(
    {
        "id": range(40),
        "group": ["A", "B", "C", "D"] * 10,
        "value": range(40),
        "dup": [1, 1, 2, 2] * 10,
    }
)
buffer = io.StringIO()
frame.to_csv(buffer, index=False)

upload = client.post(
    "/api/data/clean/upload",
    headers=headers,
    files={"file": ("undo.csv", buffer.getvalue().encode(), "text/csv")},
)
assert upload.status_code == 200, upload.text
dataset_id = upload.json()["dataset"]["id"]

# Workflow: filter rows (destructive) -> snapshot should exist
run = client.post(
    f"/api/laddlo/datasets/{dataset_id}/workflow",
    headers=headers,
    json={"operations": [{"op": "filter_rows", "column": "value", "operator": "gte", "value": 10}]},
)
assert run.status_code == 200, run.text
assert run.json()["after"]["rows"] == 30
print("filtered", run.json()["after"])

history = client.get(f"/api/laddlo/datasets/{dataset_id}", headers=headers).json()["dataset"]["history"]
assert history and history[-1].get("snapshotPath")
print("snapshot", bool(history[-1]["snapshotPath"]))

undo = client.post(f"/api/laddlo/datasets/{dataset_id}/undo", headers=headers)
assert undo.status_code == 200, undo.text
assert undo.json()["dataset"]["rows"] == 40
assert undo.json()["dataset"]["history"] == []
print("undo", undo.json()["undone"], undo.json()["dataset"]["rows"])

# Second dataset for merge preview
second = pd.DataFrame({"id": range(20), "label": [f"L{i}" for i in range(20)]})
buffer = io.StringIO()
second.to_csv(buffer, index=False)
upload2 = client.post(
    "/api/data/clean/upload",
    headers=headers,
    files={"file": ("lookup.csv", buffer.getvalue().encode(), "text/csv")},
)
assert upload2.status_code == 200, upload2.text
second_id = upload2.json()["dataset"]["id"]

preview = client.post(
    "/api/laddlo/datasets/merge",
    headers=headers,
    json={
        "datasetIds": [dataset_id, second_id],
        "mode": "join",
        "how": "left",
        "leftKey": "id",
        "rightKey": "id",
        "previewOnly": True,
    },
)
assert preview.status_code == 200, preview.text
assert preview.json()["dataset"] is None
assert preview.json()["preview"]["rowsAfter"] == 40
print("preview", preview.json()["preview"]["rowsAfter"], preview.json()["preview"]["columnCount"])

listing = client.get("/api/laddlo/datasets", headers=headers).json()["datasets"]
assert len(listing) == 2, listing
print("datasets after preview", len(listing))

print("UNDO/PREVIEW OK")
