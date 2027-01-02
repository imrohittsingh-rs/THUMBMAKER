import { getVariants } from '../services/imagekit.js';

// Formats a thumbnail record with its resized ImageKit URL variants.
export function formatThumbnail(thumbnail) {
  return {
    id: thumbnail._id,
    style_name: thumbnail.style_name,
    status: thumbnail.status,
    imagekit_url: thumbnail.imagekit_url,
    error_message: thumbnail.error_message,
    variants: thumbnail.imagekit_url ? getVariants(thumbnail.imagekit_url) : null,
  };
}

// Formats a job document and its thumbnails for API responses.
export function formatJob(job) {
  return {
    job_id: job._id,
    prompt: job.prompt,
    num_thumbnails: job.num_thumbnails,
    headshot_url: job.headshot_url,
    status: job.status,
    thumbnails: job.thumbnails.map(formatThumbnail),
  };
}
