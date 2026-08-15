from contextlib import asynccontextmanager
from fastapi import FastAPI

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

app.include_router(router=router)