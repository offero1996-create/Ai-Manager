from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.project import Project
from app.models.report import Report
from app.schemas.project import ReportRequest
from app.ai import engine

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("/generate")
async def generate_report(body: ReportRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id.in_(body.project_ids)))
    projects = result.scalars().all()

    if not projects:
        raise HTTPException(status_code=404, detail="No projects found")

    projects_data = []
    for p in projects:
        entry = {"name": p.name, "health_score": p.health_score, "risk_score": p.risk_score}
        if p.cached_data:
            entry["stats"] = p.cached_data.get("stats", {})
        else:
            entry["stats"] = {}
        projects_data.append(entry)

    content = engine.generate_executive_report(projects_data, body.report_type)

    report = Report(
        title=f"{body.report_type.title()} Executive Report",
        report_type=body.report_type,
        content=content,
        project_ids=body.project_ids,
    )
    db.add(report)
    await db.flush()
    await db.refresh(report)
    await db.commit()

    return {"id": report.id, "title": report.title, "content": content, "created_at": report.created_at}


@router.get("/")
async def list_reports(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report).order_by(Report.created_at.desc()).limit(50))
    reports = result.scalars().all()
    return [
        {
            "id": r.id,
            "title": r.title,
            "report_type": r.report_type,
            "created_at": r.created_at,
            "project_ids": r.project_ids,
        }
        for r in reports
    ]


@router.get("/{report_id}")
async def get_report(report_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"id": report.id, "title": report.title, "report_type": report.report_type, "content": report.content, "created_at": report.created_at}
