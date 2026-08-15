from io import BytesIO

from huggingface_hub import InferenceClient
from config import HF_TOKEN

client = InferenceClient(
  api_key=HF_TOKEN
)

def generate_thumbnail(prompt: str) -> bytes:
  
  # output is a PIL.Image object 
  image = client.text_to_image(
    prompt=prompt,
    model="black-forest-labs/FLUX.1-schnell",
    width=1024,
    height=720,
  )
  
  # Conver PIL.Image object to PNG bytes
  buffer = BytesIO()
  image.save(buffer, format="PNG")
  
  image_bytes = buffer.getvalue()
  
  if not image_bytes:
    raise RuntimeError("Failed to generate thumbnail")
  
  return image_bytes