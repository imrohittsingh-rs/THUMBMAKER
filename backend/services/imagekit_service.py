from config import IMAGKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT
from imagekitio import ImageKit

imagekit = ImageKit(private_key=IMAGKIT_PRIVATE_KEY)

def upload_file(file_bytes: bytes, file_name: str, folder:str,  content_type: str = "image/png") -> str:
  """Upload a file to ImageKit and return the CDN URL."""
  response = imagekit.files.upload(
    file=(file_bytes, file_name, content_type),
    file_name=file_name,
    folder=folder,
    is_private_file=False,
    use_unique_file_name=True
  )
  
  return response.url
  

def get_variants(base_url: str) -> dict:
  """Return 3 sizes variant URLs using ImageKit transformations."""
  return {
    "youtube": f"{base_url}?tr=w-1280,h-720,c-maintain_ratio,fo-auto",
    "reels": f"{base_url}?tr=w-1080,h-1920,c-maintain_ratio,fo-auto",
    "square": f"{base_url}?tr=w-1080,h-1080,c-maintain_ratio,fo-auto"
  }

