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
    model="black-forest-labs/FLUX.1-schnell"
  )
  
  buffer = BytesIO()
  image.save(buffer, format="PNG")
  
  return buffer.getvalue()