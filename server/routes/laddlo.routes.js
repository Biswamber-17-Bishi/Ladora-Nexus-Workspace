import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";
import { rateLimit } from "../middleware/rateLimit.middleware.js";
import * as laddlo from "../controllers/laddlo.controller.js";

const router = express.Router();

// Every Laddlo route is authenticated. The controller forwards the Mongo user
// id to the Python service, which scopes datasets by owner.
router.use(authMiddleware);

router.get("/status", laddlo.status);

// Datasets
router.get("/datasets", laddlo.listDatasets);
router.post(
  "/datasets",
  rateLimit(12, 10 * 60 * 1000, "laddlo-upload"),
  laddlo.uploadDataset
);
router.post("/datasets/merge", laddlo.mergeDatasets);
router.get("/datasets/:id", laddlo.getDataset);
router.get("/datasets/:id/rows", laddlo.getRows);
router.post("/datasets/:id/reset", laddlo.resetDataset);
router.get("/datasets/:id/download", laddlo.downloadDataset);
router.get("/datasets/:id/export", laddlo.exportDataset);
router.get("/datasets/:id/report", laddlo.report);

// Cleaning
router.post("/datasets/:id/plan", rateLimit(30, 60 * 1000, "laddlo-plan"), laddlo.planCleaning);
router.post("/datasets/:id/apply", laddlo.applyCleaning);
router.post("/datasets/:id/workflow", laddlo.workflow);
router.post("/datasets/:id/undo", laddlo.undo);
router.post("/datasets/:id/chat", rateLimit(40, 60 * 1000, "laddlo-chat"), laddlo.chat);

// Analysis and visualisation
router.post("/datasets/:id/analysis", laddlo.analysis);
router.post("/datasets/:id/visualize", laddlo.visualize);
router.post("/datasets/:id/insights", rateLimit(20, 60 * 1000, "laddlo-insights"), laddlo.insights);
router.post("/datasets/:id/ask", rateLimit(30, 60 * 1000, "laddlo-ask"), laddlo.ask);

// Machine-learning preparation (training requires explicit confirmation)
router.post("/datasets/:id/ml/prepare", laddlo.prepareML);
router.post("/datasets/:id/ml/train", rateLimit(6, 5 * 60 * 1000, "laddlo-train"), laddlo.trainML);

export default router;
