import { Router } from "express";
import multer from "multer";
import {
  createJob,
  getApiStatus,
  getJob,
  streamJob,
  uploadHeadshot,
} from "../controllers/apiController.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

router.get("/", asyncHandler(getApiStatus));
router.post(
  "/upload-headshot",
  upload.single("file"),
  asyncHandler(uploadHeadshot),
);
router.post("/jobs", asyncHandler(createJob));
router.get("/jobs/:jobId", asyncHandler(getJob));
router.get("/jobs/:jobId/stream", asyncHandler(streamJob));

export default router;
