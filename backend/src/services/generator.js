import { InferenceClient } from '@huggingface/inference';
import { config } from '../config.js';
import Job from '../models/Job.js';
import { uploadFile } from './imagekit.js';

const styles = {
  bold_dramatic:
    'Bold dramatic YouTube thumbnail, high contrast, cinematic lighting, dark moody background, powerful composition, prominent expressive face.',
  clean_minimal:
    'Clean minimal YouTube thumbnail, bright lighting, light background, modern professional aesthetic, generous negative space, sharp composition.',
  vibrant_energetic:
    'Vibrant energetic YouTube thumbnail, bright saturated colors, bold graphic elements, dynamic composition, upbeat mood, excited expression.',
};

export const styleOrder = Object.keys(styles);

const inferenceClient = config.hfToken
  ? new InferenceClient(config.hfToken)
  : null;
let activeGenerations = 0;
const generationQueue = [];

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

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

function isRetryable(error) {
  const status = error?.status || error?.statusCode || error?.response?.status;
  return !status || status === 429 || status >= 500;
}

async function generateImage(prompt) {
  if (!inferenceClient) {
    throw new Error('HF_TOKEN is missing. Add a Hugging Face token with Inference Providers access to backend/.env.');
  }

  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const image = await inferenceClient.textToImage({
        provider: 'auto',
        model: 'black-forest-labs/FLUX.1-schnell',
        inputs: prompt,
        parameters: {
          width: 1024,
          height: 576,
          num_inference_steps: 4,
        },
      });
      return Buffer.from(await image.arrayBuffer());
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt === 2) break;
      await wait(1500 * (2 ** attempt) + Math.random() * 500);
    }
  }
  throw lastError;
}

function makePrompt(userPrompt, styleName) {
  return [
    'Create a polished 16:9 YouTube thumbnail.',
    `Follow this concept closely: ${userPrompt.trim()}`,
    `Visual direction: ${styles[styleName]}`,
    'Use one clear focal point, strong visual hierarchy, a readable composition, and professional thumbnail quality. Avoid watermarks, signatures, borders, and unrelated text.',
  ].join('\n\n');
}

async function generateOne(jobId, thumbnailId, prompt, styleName) {
  try {
    await Job.updateOne(
      { _id: jobId, 'thumbnails._id': thumbnailId },
      { $set: { 'thumbnails.$.status': 'generating', 'thumbnails.$.error_message': null } },
    );

    const imageBytes = await withGenerationSlot(() => generateImage(makePrompt(prompt, styleName)));
    const imageUrl = await uploadFile(imageBytes, `${thumbnailId}.png`, `thumbnails/${jobId}/`);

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
