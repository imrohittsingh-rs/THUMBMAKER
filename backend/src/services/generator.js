import { config } from '../config.js';
import { styles } from '../data/styles.js';
import Job from '../models/Job.js';
import { uploadFile } from './imagekit.js';

let activeGenerations = 0;
const generationQueue = [];

// Pauses execution for the given number of milliseconds.
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Limits concurrent image generation calls to at most two at a time.
async function withGenerationSlot(task) {
  if (activeGenerations >= 2) {
    await new Promise((resolve) => generationQueue.push(resolve));
  } else {
    activeGenerations += 1;
  }
  try {
    return await task();
  } finally {
    const next = generationQueue.shift();
    if (next) next();
    else activeGenerations -= 1;
  }
}

// Checks whether a failed request should be retried (network, 429, or 5xx).
function isRetryable(error) {
  const status = error?.status || error?.statusCode || error?.response?.status;
  return !status || status === 429 || status >= 500;
}

// Detects JPEG vs PNG image format from the buffer's magic bytes.
function detectImageFormat(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: 'jpg', contentType: 'image/jpeg' };
  }
  return { extension: 'png', contentType: 'image/png' };
}

// Calls Cloudflare Workers AI with retries and returns the generated image buffer.
async function generateImage(prompt) {
  if (!config.cloudflareAccountId || !config.cloudflareApiToken) {
    throw new Error(
      'Cloudflare Workers AI is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in backend/.env.',
    );
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    config.cloudflareAccountId,
  )}/ai/run/${config.cloudflareModel}`;

  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.cloudflareApiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          steps: 4,
        }),
      });

      if (!response.ok) {
        let message = `Cloudflare Workers AI returned HTTP ${response.status}`;
        try {
          const errorBody = await response.json();
          const detail = errorBody?.errors?.map((e) => e.message).filter(Boolean).join('; ');
          if (detail) message = `${message}: ${detail}`;
        } catch {
          // Ignore JSON parse errors on non-JSON error responses.
        }
        const err = new Error(message);
        err.status = response.status;
        throw err;
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        const base64Image = data?.result?.image;
        if (!data?.success || !base64Image) {
          const detail = data?.errors?.map((e) => e.message).filter(Boolean).join('; ');
          throw new Error(detail || 'Cloudflare Workers AI did not return an image.');
        }
        return Buffer.from(base64Image, 'base64');
      }

      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt === 2) break;
      await wait(1500 * (2 ** attempt) + Math.random() * 500);
    }
  }
  throw lastError;
}

// Builds the final thumbnail prompt by combining user concept with style direction.
function makePrompt(userPrompt, styleName) {
  return [
    'Create a polished 16:9 YouTube thumbnail.',
    `Follow this concept closely: ${userPrompt.trim()}`,
    `Visual direction: ${styles[styleName]}`,
    'Use one clear focal point, strong visual hierarchy, a readable composition, and professional thumbnail quality. Avoid watermarks, signatures, borders, and unrelated text.',
  ].join('\n\n');
}

// Generates, uploads, and updates status for a single thumbnail inside a job.
async function generateOne(jobId, thumbnailId, prompt, styleName) {
  try {
    await Job.updateOne(
      { _id: jobId, 'thumbnails._id': thumbnailId },
      { $set: { 'thumbnails.$.status': 'generating', 'thumbnails.$.error_message': null } },
    );

    const imageBytes = await withGenerationSlot(() => generateImage(makePrompt(prompt, styleName)));
    const { extension, contentType } = detectImageFormat(imageBytes);
    const imageUrl = await uploadFile(
      imageBytes,
      `${thumbnailId}.${extension}`,
      `thumbnails/${jobId}/`,
      contentType,
    );

    await Job.updateOne(
      { _id: jobId, 'thumbnails._id': thumbnailId },
      {
        $set: {
          'thumbnails.$.imagekit_url': imageUrl,
          'thumbnails.$.status': 'uploaded',
          'thumbnails.$.error_message': null,
        },
      },
    );
  } catch (error) {
    console.error(`Thumbnail ${thumbnailId} failed:`, error);
    await Job.updateOne(
      { _id: jobId, 'thumbnails._id': thumbnailId },
      {
        $set: {
          'thumbnails.$.status': 'failed',
          'thumbnails.$.error_message': String(error?.message || error).slice(0, 500),
        },
      },
    );
  }
}

// Runs thumbnail generation for every item in a job and updates its final status.
export async function processJob(jobId) {
  try {
    const job = await Job.findById(jobId);
    if (!job) return;

    job.status = 'processing';
    await job.save();

    await Promise.all(
      job.thumbnails.map((thumbnail) =>
        generateOne(jobId, thumbnail._id, job.prompt, thumbnail.style_name),
      ),
    );

    const finishedJob = await Job.findById(jobId);
    if (!finishedJob) return;
    finishedJob.status = finishedJob.thumbnails.every((thumbnail) => thumbnail.status === 'failed')
      ? 'failed'
      : 'completed';
    await finishedJob.save();
  } catch (error) {
    console.error(`Job ${jobId} failed:`, error);
    await Job.updateOne(
      { _id: jobId },
      { $set: { status: 'failed', error_message: String(error?.message || error).slice(0, 500) } },
    );
  }
}
