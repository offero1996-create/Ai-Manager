import anthropic
import json
from app.config import get_settings

settings = get_settings()
client = anthropic.Anthropic(api_key=settings.anthropic_api_key)


def _call(system: str, user: str, max_tokens: int = 2048) -> str:
    message = client.messages.create(
        model=settings.anthropic_model,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return message.content[0].text


def analyze_project_health(project_name: str, project_data: dict) -> dict:
    system = """You are an expert engineering intelligence analyst.
Analyze project data and return a JSON response with exactly this structure:
{
  "health_score": <0-100 integer>,
  "risk_score": <0-100 integer>,
  "risk_level": "<low|medium|high|critical>",
  "summary": "<2-3 sentence executive summary>",
  "key_insights": ["<insight 1>", "<insight 2>", "<insight 3>"],
  "risks": [{"title": "<risk>", "severity": "<low|medium|high>", "description": "<detail>"}],
  "recommendations": ["<action 1>", "<action 2>", "<action 3>"]
}
Return only valid JSON, no markdown."""

    stats = project_data.get("stats", {})
    user = f"""Project: {project_name}

Stats:
- Open issues: {stats.get('open_issues', 0)}
- Closed issues: {stats.get('closed_issues', 0)}
- Bug count: {stats.get('bug_count', 0)}
- Open PRs: {stats.get('open_prs', 0)}
- Deployment success rate: {stats.get('deployment_success_rate', 0)}%
- Total workflow runs: {stats.get('total_workflow_runs', 0)}
- Failed runs: {stats.get('failed_runs', 0)}
- Contributors: {stats.get('contributors_count', 0)}
- Open milestones: {stats.get('open_milestones', 0)}

Recent issues (titles): {[i.get('title') for i in project_data.get('open_issues_list', [])[:5]]}
Bug issues (titles): {[i.get('title') for i in project_data.get('bug_issues', [])[:5]]}"""

    raw = _call(system, user)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"summary": raw, "health_score": 50, "risk_score": 50, "risk_level": "medium", "key_insights": [], "risks": [], "recommendations": []}


def analyze_risks(project_name: str, project_data: dict) -> dict:
    system = """You are a project risk analyst. Analyze the data and return JSON:
{
  "overall_risk": "<low|medium|high|critical>",
  "risk_areas": [
    {
      "module": "<area name>",
      "risk_level": "<low|medium|high|critical>",
      "score": <0-100>,
      "issues": ["<issue 1>"],
      "trend": "<improving|stable|worsening>"
    }
  ],
  "top_risk": "<single most critical risk in one sentence>"
}
Return only valid JSON."""

    stats = project_data.get("stats", {})
    user = f"""Project: {project_name}
Open issues: {stats.get('open_issues')}
Bugs: {stats.get('bug_count')}
Failed deployments: {stats.get('failed_runs')}
Deployment success rate: {stats.get('deployment_success_rate')}%
Bug issues: {[i.get('title') for i in project_data.get('bug_issues', [])[:10]]}
Recent failed runs: {[r.get('name') for r in project_data.get('recent_runs', []) if r.get('conclusion') == 'failure'][:5]}"""

    raw = _call(system, user)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"overall_risk": "medium", "risk_areas": [], "top_risk": raw}


def analyze_meeting_transcript(title: str, transcript: str) -> dict:
    system = """You are an expert meeting analyst. Analyze the transcript and return JSON:
{
  "summary": "<3-4 sentence summary>",
  "key_points": ["<point 1>", "<point 2>", "<point 3>"],
  "action_items": [
    {
      "task": "<task description>",
      "owner": "<person or team>",
      "deadline": "<date or timeframe>",
      "priority": "<low|medium|high>"
    }
  ],
  "decisions": ["<decision 1>"],
  "blockers": ["<blocker 1>"]
}
Return only valid JSON."""

    user = f"Meeting: {title}\n\nTranscript:\n{transcript[:8000]}"
    raw = _call(system, user, max_tokens=3000)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"summary": raw, "key_points": [], "action_items": [], "decisions": [], "blockers": []}


def forecast_delivery(
    project_name: str,
    target_date: str,
    team_size: int,
    open_issues: int,
    velocity: float,
    current_progress: float,
) -> dict:
    system = """You are a software delivery forecasting expert. Return JSON:
{
  "delivery_probability": <0-100 integer>,
  "forecast_verdict": "<on-track|at-risk|delayed>",
  "estimated_completion": "<date estimate>",
  "confidence": "<low|medium|high>",
  "analysis": "<2-3 sentence analysis>",
  "suggestions": ["<suggestion 1>", "<suggestion 2>", "<suggestion 3>"],
  "risks": ["<risk 1>", "<risk 2>"]
}
Return only valid JSON."""

    user = f"""Project: {project_name}
Target delivery date: {target_date}
Team size: {team_size} engineers
Open issues/tasks: {open_issues}
Current sprint velocity: {velocity} issues/sprint
Current progress: {current_progress}%

Analyze whether this project can meet the target date."""

    raw = _call(system, user)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"delivery_probability": 50, "forecast_verdict": "at-risk", "analysis": raw, "suggestions": [], "risks": [], "confidence": "low", "estimated_completion": "Unknown"}


def generate_executive_report(projects_data: list[dict], report_type: str = "weekly") -> str:
    system = f"""You are a CTO-level engineering intelligence system.
Generate a professional {report_type} executive report in markdown format.
Structure:
# Executive Engineering Report — {report_type.title()}

## Overall Platform Health
## Project Summaries (one section per project)
## Critical Risks & Issues
## Deployment & Stability
## Team Productivity Highlights
## Recommended Actions for Leadership

Use clear, concise language. Include specific metrics. Flag red items clearly."""

    summaries = []
    for p in projects_data:
        stats = p.get("stats", {})
        summaries.append(
            f"- **{p['name']}**: {stats.get('open_issues')} open issues, "
            f"{stats.get('bug_count')} bugs, "
            f"{stats.get('deployment_success_rate')}% deploy success, "
            f"health score: {p.get('health_score', 'N/A')}"
        )

    user = f"Generate a {report_type} report for these projects:\n\n" + "\n".join(summaries)
    return _call(system, user, max_tokens=4096)


async def chat_with_project(project_name: str, project_data: dict, question: str, history: list[dict]) -> str:
    system = f"""You are an AI assistant specialized in project intelligence for {project_name}.
You have access to real project data. Answer questions concisely and accurately.
Always reference specific numbers when available. Be direct and actionable."""

    stats = project_data.get("stats", {})
    context = f"""Current project data for {project_name}:
- Open issues: {stats.get('open_issues', 'N/A')}
- Bug count: {stats.get('bug_count', 'N/A')}
- Deployment success rate: {stats.get('deployment_success_rate', 'N/A')}%
- Open PRs: {stats.get('open_prs', 'N/A')}
- Contributors: {stats.get('contributors_count', 'N/A')}
- Health score: {project_data.get('health_score', 'N/A')}
- Risk level: {project_data.get('risk_level', 'N/A')}"""

    messages = []
    for h in history[-6:]:  # last 3 exchanges
        messages.append({"role": h["role"], "content": h["content"]})
    messages.append({"role": "user", "content": f"{context}\n\nQuestion: {question}"})

    response = client.messages.create(
        model=settings.anthropic_model,
        max_tokens=1024,
        system=system,
        messages=messages,
    )
    return response.content[0].text
