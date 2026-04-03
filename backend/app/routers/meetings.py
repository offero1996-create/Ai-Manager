from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.meeting import Meeting
from app.schemas.meeting import MeetingCreate, MeetingResponse
from app.ai import engine

router = APIRouter(prefix="/meetings", tags=["meetings"])


@router.get("/", response_model=list[MeetingResponse])
async def list_meetings(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Meeting).order_by(Meeting.created_at.desc()))
    return result.scalars().all()


@router.post("/", response_model=MeetingResponse)
async def analyze_meeting(data: MeetingCreate, db: AsyncSession = Depends(get_db)):
    analysis = engine.analyze_meeting_transcript(data.title, data.transcript)

    meeting = Meeting(
        title=data.title,
        transcript=data.transcript,
        project_id=data.project_id,
        meeting_date=data.meeting_date,
        summary=analysis.get("summary"),
        action_items=analysis.get("action_items", []),
        key_points=analysis.get("key_points", []),
    )
    db.add(meeting)
    await db.flush()
    await db.refresh(meeting)
    await db.commit()
    return meeting


@router.get("/{meeting_id}", response_model=MeetingResponse)
async def get_meeting(meeting_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Meeting).where(Meeting.id == meeting_id))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


@router.delete("/{meeting_id}")
async def delete_meeting(meeting_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Meeting).where(Meeting.id == meeting_id))
    meeting = result.scalar_one_or_none()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    await db.delete(meeting)
    await db.commit()
    return {"message": "Deleted"}
