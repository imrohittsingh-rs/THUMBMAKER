# ThumbMaker

ThumbMaker is a MERN application: React and Vite in `frontend`, with an Express API, MongoDB, and Mongoose in `backend`.

## Requirements

- Node.js 20 or newer
- MongoDB running locally or a MongoDB connection string
- Cloudflare account ID and Workers AI API token
- ImageKit private key and URL endpoint

## Backend setup

The backend reads `backend/.env`. Copy `backend/.env.example` to that path if you do not already have an environment file, then set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `IMAGEKIT_PRIVATE_KEY`, and `IMAGEKIT_URL_ENDPOINT`. The MongoDB default is `mongodb://127.0.0.1:27017/thumbmaker` and the API default port is `8000`.

From the project root, install and start the API:

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

The API health endpoint is `http://localhost:8000/api/`.

## Frontend setup

In a second terminal, from the project root:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to the backend on port `8000`.

## API flow

- `POST /api/upload-headshot` uploads a headshot to ImageKit.
- `POST /api/jobs` creates a job and returns its `job_id`.
- `GET /api/jobs/:jobId` returns job and thumbnail status from MongoDB.
- `GET /api/jobs/:jobId/stream` streams thumbnail completion events using SSE.

Image generation uses Cloudflare Workers AI and `@cf/black-forest-labs/flux-1-schnell`; completed images and uploaded headshots are stored in ImageKit.
