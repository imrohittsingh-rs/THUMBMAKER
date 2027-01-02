import ImageKit, { toFile } from '@imagekit/nodejs';
import { config } from '../config.js';

let imagekitClient;

function getImageKit() {
  if (!config.imagekitPrivateKey) {
    throw new Error(
      'ImageKit is not configured. Set IMAGEKIT_PRIVATE_KEY in backend/.env.',
    );
  }

  imagekitClient ??= new ImageKit({
    privateKey: config.imagekitPrivateKey,
  });
  return imagekitClient;
}

export async function uploadFile(fileBuffer, fileName, folder, contentType = 'image/png') {
  const response = await getImageKit().files.upload({
    file: await toFile(fileBuffer, fileName), // converts a Node Buffer into an uploadable file
    fileName,
    folder,
    useUniqueFileName: true,
  });
  return response.url;
}

export function getVariants(baseUrl) {
  return {
    youtube: `${baseUrl}?tr=w-1280,h-720,c-maintain_ratio,fo-auto`,
    reels: `${baseUrl}?tr=w-1080,h-1920,c-maintain_ratio,fo-auto`,
    square: `${baseUrl}?tr=w-1080,h-1080,c-maintain_ratio,fo-auto`,
  };
}
