import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import create_tables
from routes import router

# lifespan is a context manager in FastAPI that handles application startup and shutdown events. It's the modern replacement for the deprecated @app.on_event() decorator.
@asynccontextmanager
async def lifespan(app: FastAPI):
  create_tables()
  yield

app = FastAPI(
  title="YouTube Thumbnail Generator API",
  lifespan=lifespan
)

app.add_middleware(
  CORSMiddleware,
  allow_origins=["http://localhost:5173"],
  allow_credentials=True,
  allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
  allow_headers=["Content-Type", "Authorization"]
)

app.include_router(router=router)