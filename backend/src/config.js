import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../.env') });

export const config = {
  port: Number(process.env.PORT || 8000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/thumbmaker',
  hfToken: process.env.HF_TOKEN || '',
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
