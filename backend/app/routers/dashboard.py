from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.project import Project
from app.models.meeting import Meeting
from app.models.report import Report

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/overview")
async def get_overview(db: AsyncSession = Depends(get_db)):
    projects_result = await db.execute(select(Project))
    projects = projects_result.scalars().all()

    meetings_count = await db.execute(select(func.count(Meeting.id)))
    reports_count = await db.execute(select(func.count(Report.id)))

    total_open_issues = 0
    total_bugs = 0
    avg_health = 0
    avg_deploy_rate = 0
    health_scores = []
    deploy_rates = []

    project_cards = []
    for p in projects:
        stats = p.cached_data.get("stats", {}) if p.cached_data else {}
        open_issues = stats.get("open_issues", 0)
        bugs = stats.get("bug_count", 0)
        deploy_rate = stats.get("deployment_success_rate", 0)

        total_open_issues += open_issues
        total_bugs += bugs
        if p.health_score is not None:
            health_scores.append(p.health_score)
        if deploy_rate:
            deploy_rates.append(deploy_rate)

        risk_level = "low"
        if p.risk_score:
            if p.risk_score >= 75:
                risk_level = "critical"
            elif p.risk_score >= 50:
                risk_level = "high"
            elif p.risk_score >= 25:
                risk_level = "medium"

        project_cards.append({
            "id": p.id,
            "name": p.name,
            "github_owner": p.github_owner,
            "github_repo": p.github_repo,
            "health_score": p.health_score,
            "risk_score": p.risk_score,
            "risk_level": risk_level,
            "open_issues": open_issues,
            "bug_count": bugs,
            "deployment_success_rate": deploy_rate,
            "open_prs": stats.get("open_prs", 0),
            "last_synced": p.last_synced,
        })

    avg_health = round(sum(health_scores) / len(health_scores), 1) if health_scores else 0
    avg_deploy_rate = round(sum(deploy_rates) / len(deploy_rates), 1) if deploy_rates else 0

    return {
        "kpis": {
            "total_projects": len(projects),
            "total_open_issues": total_open_issues,
            "total_bugs": total_bugs,
            "avg_health_score": avg_health,
            "avg_deployment_success_rate": avg_deploy_rate,
            "total_meetings_analyzed": meetings_count.scalar(),
            "total_reports_generated": reports_count.scalar(),
        },
        "projects": project_cards,
    }
