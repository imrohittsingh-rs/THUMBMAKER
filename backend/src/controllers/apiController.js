import { randomUUID } from 'node:crypto';
import Job from '../models/Job.js';
import { styleOrder } from '../data/styles.js';
import { processJob } from '../services/generator.js';
import { getVariants, uploadFile } from '../services/imagekit.js';
import ApiError from '../utils/apiError.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { formatJob } from '../utils/formatters.js';

// Validates an uploaded headshot image and stores it in ImageKit.
export const uploadHeadshot = asyncHandler(async (request, response) => {
  if (!request.file) {
    throw new ApiError(400, 'Select an image to upload.');
  }
  if (!request.file.mimetype.startsWith('image/')) {
    throw new ApiError(400, 'The uploaded file must be an image.');
  }

  const url = await uploadFile(
    request.file.buffer,
    request.file.originalname || `headshot-${randomUUID()}.png`,
    '/headshots',
    request.file.mimetype,
  );
  return response
    .status(200)
    .json(new ApiResponse(200, { url }, 'Headshot uploaded successfully.'));
});

// Creates a new thumbnail generation job and starts processing it in the background.
export const createJob = asyncHandler(async (request, response) => {
  const prompt = typeof request.body.prompt === 'string' ? request.body.prompt.trim() : '';
  const numThumbnails = Number(request.body.num_thumbnails ?? request.body.numThumbnails);
  const headshotUrl = request.body.headshot_url ?? request.body.headshotUrl;

  if (!prompt) throw new ApiError(400, 'Enter a thumbnail prompt.');
  if (prompt.length > 4000) {
    throw new ApiError(400, 'Prompt must be 4,000 characters or fewer.');
  }
  if (!Number.isInteger(numThumbnails) || numThumbnails < 1 || numThumbnails > 3) {
    throw new ApiError(400, 'num_thumbnails must be between 1 and 3.');
  }
  if (typeof headshotUrl !== 'string' || !headshotUrl.trim()) {
    throw new ApiError(400, 'Upload a headshot before generating thumbnails.');
  }

  const job = await Job.create({
    _id: randomUUID(),
    prompt,
    num_thumbnails: numThumbnails,
    headshot_url: headshotUrl.trim(),
    status: 'pending',
    thumbnails: styleOrder.slice(0, numThumbnails).map((styleName) => ({
      _id: randomUUID(),
      style_name: styleName,
      status: 'pending',
    })),
  });

  setImmediate(() => {
    processJob(job._id).catch((error) => console.error(`Background job ${job._id} failed:`, error));
  });
  return response
    .status(202)
    .json(new ApiResponse(202, { job_id: job._id }, 'Job created successfully.'));
});

// Fetches and returns the current status and thumbnails for a specific job.
export const getJob = asyncHandler(async (request, response) => {
  const job = await Job.findById(request.params.jobId).lean();
  if (!job) throw new ApiError(404, 'Job not found.');
  return response
    .status(200)
    .json(new ApiResponse(200, formatJob(job), 'Job fetched successfully.'));
});

// Streams real-time thumbnail progress and completion events over SSE.
export const streamJob = asyncHandler(async (request, response, next) => {
  let isClosed = false;
  response.on('close', () => {
    isClosed = true;
  });

  response.status(200);
  response.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  response.flushHeaders();

  // Writes a named Server-Sent Event payload to the response stream.
  const sendEvent = (eventName, data) => {
    response.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const sentThumbnailIds = new Set();
    while (!isClosed) {
      const job = await Job.findById(request.params.jobId).lean();
      if (!job) {
        sendEvent('error', { error: 'Job not found' });
        return response.end();
      }

      for (const thumbnail of job.thumbnails) {
        if (sentThumbnailIds.has(thumbnail._id)) continue;
        if (thumbnail.status === 'uploaded') {
          sendEvent('thumbnail_ready', {
            thumbnail_id: thumbnail._id,
            style_name: thumbnail.style_name,
            status: thumbnail.status,
            imagekit_url: thumbnail.imagekit_url,
            variants: getVariants(thumbnail.imagekit_url),
          });
          sentThumbnailIds.add(thumbnail._id);
        } else if (thumbnail.status === 'failed') {
          sendEvent('thumbnail_failed', {
            thumbnail_id: thumbnail._id,
            style_name: thumbnail.style_name,
            status: thumbnail.status,
            error_message: thumbnail.error_message || 'Generation failed',
          });
          sentThumbnailIds.add(thumbnail._id);
        }
      }

      const allFinished = job.thumbnails.every(
        (thumbnail) => ['uploaded', 'failed'].includes(thumbnail.status),
      );
      if (allFinished && sentThumbnailIds.size === job.thumbnails.length) {
        sendEvent('job_completed', { job_id: job._id, status: job.status });
        return response.end();
      }

      response.write(': keep-alive\n\n');
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
  } catch (error) {
    if (!isClosed) next(error);
  }
});
