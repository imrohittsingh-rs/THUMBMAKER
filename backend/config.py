import os
from dotenv import load_dotenv #type: ignore

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

HF_TOKEN = os.getenv("HF_TOKEN", "")

IMAGKIT_PRIVATE_KEY = os.getenv("IMAGKIT_PRIVATE_KEY", "")
IMAGKIT_PUBLIC_KEY = os.getenv("IMAGKIT_PUBLIC_KEY", "")
IMAGEKIT_URL_ENDPOINT = os.getenv("IMAGEKIT_URL_ENDPOINT", "")

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./thumbnailbuilder.db")

