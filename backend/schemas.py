from pydantic import BaseModel, Field

class JobCreate(BaseModel):
    prompt: str
    style_name: str = "Modern Tech"
    num_thumbnails: int = Field(default=1, ge=1, le=3)