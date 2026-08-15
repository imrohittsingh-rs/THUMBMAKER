import asyncio
import logging

from sqlmodel import Session, select
from database import engine
from models import Job, Thumbnail
from services.gemini_service import generate_optimized_prompt
from services.huggingface_service import generate_thumbnail
from services.imagekit_service import upload_file

logger = logging.getLogger(__name__)

STYLES = {
  "bold_dramatic": (
      "Create a bold, dramatic YouTube thumbnail with high contrast, "
      "cinematic lighting, dark moody background, and powerful composition. "
      "The person's face should be prominent with a dramatic expression."
    ),
  
  "bold_dramatic": (
      "Create a clean, minimal YouTube thumbnail with bright lighting, "
      "white/light background, modern professional aesthetic, plenty of white spaces, and sharp clean composition. "
      "The person should look appropriate and professional."
    ),
  
  "vibrant_energetic": (
      "Create a vibrant, energetic YouTube thumbnail with bright neon colors, "
      "bold typography, eye-catching elements, dynamic composition, and upbeat mood. "
      "The person should have an excited, energetic expression."
    )
}

STYLE_ORDER = ["bold_dramatic", "bold_dramatic", "vibrant_energetic"]

async def generate_single_thumnail(thumbnail_id: str, prompt: str, headshot_url: str):
  # DB mark -> generating
  with Session(engine) as session:
    thumb = session.get(Thumbnail, thumbnail_id)
    thumb.status = "generating"
    style_name = thumb.style_name
    session.add(thumb)
    session.commit()
    
  style_prompt = STYLES[style_name]
  
  # AI call
  try:
    optimized_prompt = await generate_optimized_prompt(prompt, style_prompt, headshot_url)
    image_bytes = await generate_thumbnail(optimized_prompt)
    
    with Session(engine) as session:
      thumb = session.get(Thumbnail, thumbnail_id)
      job_id = thumb.job_id
    
    # upload this image
    url = upload_file(
      file_bytes=image_bytes,
      file_name=f"{thumbnail_id}.png",
      folder=f"thumbnails/{job_id}/"
    )
    
    # DB call save the url + mark uplaoded
    with Session(engine) as session:
      thumb = session.get(Thumbnail, thumbnail_id)
      thumb.imagekit_url = url
      thumb.status = "uploaded"
      session.add(thumb)
      session.commit()

    logger.info(f"Thumbnail {thumbnail_id} generated and uploaded successfully.")
  except Exception as e:
    logger.error(f"Error occurred while generating thumbnail {thumbnail_id}: {e}")
    with Session(engine) as session:
      thumb = session.get(Thumbnail, thumbnail_id)
      thumb.status = "error"
      thumb.error_message = str(e)[:500] # Truncate error message to 500 characters
      session.add(thumb)
      session.commit()


async def process_job(job_id: str):
  # mark job as processing
  with Session(engine) as session:
    job = session.get(Job, job_id)
    job.status = "processing"
    prompt = job.prompt
    headshot_url = job.headshot_url
    session.add(job)
    session.commit()
    
    # find all thumnails for this job
    thumbnails = session.exec(
      select(Thumbnail).where(Thumbnail.job_id == job_id)
    ).all()
    thumbnails_ids = [t.id for t in thumbnails]
    
    # start one worker for each thumbnail
    tasks = [
      # generate_single_thumnail() is an async def function, then calling it does not immediately execute its body. It creates a coroutine object.
      generate_single_thumnail(tid, prompt, headshot_url)
      for tid in thumbnails_ids
    ]
    
    # wait for all workers to finish
    await asyncio.gather(*tasks, return_exceptions=True)
    
    # mark job as completed/failed
    with Session(engine) as session:
      thumbnails = session.exec(select(Thumbnail).where(Thumbnail.job_id == job_id)).all()
      
      all_failed = all(t.status == "error" for t in thumbnails)
      job = session.get(Job, job_id)
      job.status = "failed" if all_failed else "completed"
      session.add(Job)
      session.commit()