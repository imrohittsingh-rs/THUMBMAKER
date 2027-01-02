import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../.env') });

export const config = {
  port: Number(process.env.PORT || 8000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/thumbmaker',
  cloudflareAccountId:
    process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CLOUDFARE_ACCOUNT_ID || '',
  cloudflareApiToken:
    process.env.CLOUDFLARE_API_TOKEN || process.env.CLOUDFARE_API_TOKEN || '',
  cloudflareModel:
    process.env.CLOUDFLARE_AI_MODEL || '@cf/black-forest-labs/flux-1-schnell',
  imagekitPrivateKey:
    process.env.IMAGEKIT_PRIVATE_KEY || process.env.IMAGKIT_PRIVATE_KEY || '',
  imagekitPublicKey:
    process.env.IMAGEKIT_PUBLIC_KEY || process.env.IMAGKIT_PUBLIC_KEY || '',
  imagekitUrlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || '',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
