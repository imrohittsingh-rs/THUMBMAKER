import { randomUUID } from 'node:crypto';
import Job from '../models/Job.js';
import { processJob, styleOrder } from '../services/generator.js';
import { getVariants, uploadFile } from '../services/imagekit.js';

function serializeThumbnail(thumbnail) {
  return {
    id: thumbnail._id,
    style_name: thumbnail.style_name,
    status: thumbnail.status,
    imagekit_url: thumbnail.imagekit_url,
    error_message: thumbnail.error_message,
    variants: thumbnail.imagekit_url ? getVariants(thumbnail.imagekit_url) : null,
  };
}

function serializeJob(job) {
  return {
    job_id: job._id,
    prompt: job.prompt,
    num_thumbnails: job.num_thumbnails,
    headshot_url: job.headshot_url,
    status: job.status,
    thumbnails: job.thumbnails.map(serializeThumbnail),
  };
}

export function getApiStatus(_request, response) {
  response.json({ message: 'ThumbMaker API is running' });
}

export async function uploadHeadshot(request, response, next) {
  try {
    if (!request.file) {
      return response.status(400).json({ detail: 'Select an image to upload.' });
    }
    if (!request.file.mimetype.startsWith('image/')) {
      return response.status(400).json({ detail: 'The uploaded file must be an image.' });
    }

    const url = await uploadFile(
      request.file.buffer,
      request.file.originalname || `headshot-${randomUUID()}.png`,
      '/headshots',
      request.file.mimetype,
    );
    return response.json({ url });
  } catch (error) {
    return next(error);
  }
}

export async function createJob(request, response, next) {
  try {
    const prompt = typeof request.body.prompt === 'string' ? request.body.prompt.trim() : '';
    const numThumbnails = Number(request.body.num_thumbnails ?? request.body.numThumbnails);
    const headshotUrl = request.body.headshot_url ?? request.body.headshotUrl;

    if (!prompt) return response.status(400).json({ detail: 'Enter a thumbnail prompt.' });
    if (prompt.length > 4000) {
      return response.status(400).json({ detail: 'Prompt must be 4,000 characters or fewer.' });
    }
    if (!Number.isInteger(numThumbnails) || numThumbnails < 1 || numThumbnails > 3) {
      return response.status(400).json({ detail: 'num_thumbnails must be between 1 and 3.' });
    }
    if (typeof headshotUrl !== 'string' || !headshotUrl.trim()) {
      return response.status(400).json({ detail: 'Upload a headshot before generating thumbnails.' });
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
    return response.status(202).json({ job_id: job._id });
  } catch (error) {
    return next(error);
  }
}

export async function getJob(request, response, next) {
  try {
    const job = await Job.findById(request.params.jobId).lean();
    if (!job) return response.status(404).json({ detail: 'Job not found.' });
    return response.json(serializeJob(job));
  } catch (error) {
    return next(error);
  }
}

export async function streamJob(request, response, next) {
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
}
