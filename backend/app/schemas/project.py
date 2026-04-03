from pydantic import BaseModel
from datetime import datetime


class ProjectCreate(BaseModel):
    name: str
    github_owner: str
    github_repo: str
    description: str | None = None


class ProjectResponse(BaseModel):
    id: int
    name: str
    github_owner: str
    github_repo: str
    description: str | None
    health_score: float | None
    risk_score: float | None
    cached_data: dict | None
    last_synced: datetime | None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    message: str
    history: list[dict] = None  # type: ignore[assignment]

    def model_post_init(self, __context: object) -> None:
        if self.history is None:
            object.__setattr__(self, "history", [])


class ForecastRequest(BaseModel):
    target_date: str
    team_size: int
    open_issues: int
    velocity: float
    current_progress: float = 0.0


class ReportRequest(BaseModel):
    project_ids: list[int]
    report_type: str = "weekly"
