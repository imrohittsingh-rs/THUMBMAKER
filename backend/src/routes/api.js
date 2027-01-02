import { Router } from "express";
import multer from "multer";
import {
  createJob,
  getJob,
  streamJob,
  uploadHeadshot,
} from "../controllers/apiController.js";
import { getApiStatus } from "../controllers/healthController.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

router.get("/", getApiStatus);
router.post("/upload-headshot", upload.single("file"), uploadHeadshot);
router.post("/jobs", createJob);
router.get("/jobs/:jobId", getJob);
router.get("/jobs/:jobId/stream", streamJob);

export default router;
