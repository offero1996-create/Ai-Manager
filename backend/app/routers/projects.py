from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from app.database import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectResponse, ChatMessage, ForecastRequest
from app.connectors.github import GitHubConnector
from app.ai import engine

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("/", response_model=list[ProjectResponse])
async def list_projects(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).order_by(Project.created_at.desc()))
    return result.scalars().all()


@router.post("/", response_model=ProjectResponse)
async def create_project(data: ProjectCreate, db: AsyncSession = Depends(get_db)):
    project = Project(**data.model_dump())
    db.add(project)
    await db.flush()
    await db.refresh(project)
    await db.commit()
    return project


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/{project_id}/sync")
async def sync_project(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    connector = GitHubConnector()
    try:
        data = await connector.get_full_project_data(project.github_owner, project.github_repo)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"GitHub API error: {str(e)}")

    analysis = engine.analyze_project_health(project.name, data)
    project.cached_data = {**data, **analysis}
    project.health_score = analysis.get("health_score")
    project.risk_score = analysis.get("risk_score")
    project.last_synced = datetime.utcnow()
    await db.commit()

    return {
        "message": "Synced successfully",
        "stats": data["stats"],
        "analysis": analysis,
    }


@router.get("/{project_id}/insights")
async def get_insights(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not project.cached_data:
        raise HTTPException(status_code=400, detail="Project not synced yet. Run /sync first.")

    analysis = engine.analyze_project_health(project.name, project.cached_data)
    return analysis


@router.get("/{project_id}/risks")
async def get_risks(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not project.cached_data:
        raise HTTPException(status_code=400, detail="Project not synced yet.")

    risks = engine.analyze_risks(project.name, project.cached_data)
    return risks


@router.post("/{project_id}/chat")
async def chat(project_id: int, body: ChatMessage, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    cached = project.cached_data or {}
    response = await engine.chat_with_project(project.name, cached, body.message, body.history)
    return {"response": response}


@router.post("/{project_id}/forecast")
async def forecast(project_id: int, body: ForecastRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    result_data = engine.forecast_delivery(
        project_name=project.name,
        target_date=body.target_date,
        team_size=body.team_size,
        open_issues=body.open_issues,
        velocity=body.velocity,
        current_progress=body.current_progress,
    )
    return result_data


@router.delete("/{project_id}")
async def delete_project(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    await db.delete(project)
    await db.commit()
    return {"message": "Deleted"}
