from datetime import datetime, timezone
from typing import Optional
from sqlmodel import SQLModel, Field, Relationship #type: ignore
from uuid import uuid4

def _uuid() -> str:
  return str(uuid4())

def _now() -> datetime:
  return datetime.now(timezone.utc)


class Thumbnail(SQLModel, table=True):
  
  id: str = Field(default_factory=_uuid, primary_key=True)
  
  job_id: str = Field(foreign_key="job.id")
  
  created_at: datetime = Field(default_factory=_now)
  
  style_name: str = Field(default="")
  
  imagekit_url: Optional[str] = Field(default=None)
  
  status: str = Field(default="pending")
  
  error_message: Optional[str] = Field(default=None)
  
  # here quotes in "Job" are necessary because Job is defined after Thumbnail (forward reference)
  job: Optional["Job"] = Relationship(back_populates="thumbnails")


class Job(SQLModel, table=True):
  
  id: str = Field(default_factory=_uuid, primary_key=True)
  
  created_at: datetime = Field(default_factory=_now)
  
  prompt: str = Field(default="")
  
  num_thumbnails: int = Field(default=1, ge=1, le=3)
  
  headshot_url: str = Field(default="")
  
  status: str = Field(default="pending")
  
  error_message: Optional[str] = Field(default=None)
  
  # here quotes are not necessary because Thumbnail is defined before Job
  thumbnails: list[Thumbnail] = Relationship(back_populates="job")