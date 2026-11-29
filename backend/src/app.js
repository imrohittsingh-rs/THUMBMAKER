import cors from 'cors';
import express from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { config } from './config.js';
import apiRouter from './routes/api.js';
import ApiError from './utils/apiError.js';

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: config.corsOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRouter);

app.use((error, _request, response, _next) => {
  console.error('API request failed:', error);
  if (response.headersSent) return response.end();

  const status = error instanceof ApiError
    ? error.statusCode
    : error instanceof multer.MulterError
    ? (error.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
    : error instanceof mongoose.Error.ValidationError
      ? 400
      : 500;
  const detail = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
    ? 'Image must be 12 MB or smaller.'
    : error.message || 'Internal server error.';

  return response.status(status).json({ detail });
});

export default app;
