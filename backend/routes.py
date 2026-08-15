from fastapi import APIRouter, Depends
from database import get_session
from models import Job
from schemas import JobCreate
from sqlmodel import Session

router = APIRouter(
  prefix="/api"
)

@router.get("/")
def root():
  return {
    "message": "ThumbMaker API is running"
  }
  
@router.post("/jobs")
def create_job(
  job_data: JobCreate,
  session: Session = Depends(get_session)
) :
  job = Job(
    prompt=job_data.prompt,
    num_thumbnails=job_data.num_thumbnails
  )
  
  session.add(job)
  session.commit()
  session.refresh(job)
  
  return job