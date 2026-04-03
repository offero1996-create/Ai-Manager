from pydantic import BaseModel
from datetime import datetime


class MeetingCreate(BaseModel):
    title: str
    transcript: str
    project_id: int | None = None
    meeting_date: datetime | None = None


class MeetingResponse(BaseModel):
    id: int
    title: str
    summary: str | None
    action_items: list | None
    key_points: list | None
    project_id: int | None
    meeting_date: datetime | None
    created_at: datetime

    class Config:
        from_attributes = True
