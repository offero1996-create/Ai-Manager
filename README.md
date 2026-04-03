# AI Manager — Intelligent Project Oversight Platform

AI-powered engineering intelligence platform. Monitor GitHub projects, detect risks, analyze meetings, forecast delivery, and generate executive reports — all powered by Claude AI.

## Quick Start

### 1. Prerequisites
- Docker + Docker Compose
- GitHub Personal Access Token
- Anthropic API Key

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and add:
# ANTHROPIC_API_KEY=your_key
# GITHUB_TOKEN=your_token
```

### 3. Start everything

```bash
docker-compose up -d
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### 4. Local development (without Docker)

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # fill in your keys

# Run database migrations (required before first start)
alembic upgrade head

uvicorn app.main:app --reload --port 8000
```

**Generating a new migration after model changes:**
```bash
cd backend
alembic revision --autogenerate -m "describe your change"
alembic upgrade head
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Database (required for backend):**
```bash
docker-compose up postgres redis -d
```

## Usage

1. Go to **Projects** → Add Project → enter GitHub owner + repo name
2. Click **Sync Now** to fetch data from GitHub
3. **Dashboard** shows health scores, risk levels, KPIs
4. **AI Insights** → analyze all projects for summaries, risks, recommendations
5. **Risk Heatmap** → visual risk grid across projects
6. **Meetings** → paste a transcript → AI extracts action items and key points
7. **Forecast** → input deadline + team size → get delivery probability
8. **Reports** → generate weekly/monthly executive reports in markdown

## Architecture

```
frontend/          Next.js + TypeScript + Tailwind + shadcn/ui
backend/
  app/
    main.py        FastAPI entrypoint
    config.py      Settings (env vars)
    database.py    SQLAlchemy async setup
    models/        SQLAlchemy ORM models
    schemas/       Pydantic request/response schemas
    routers/       API route handlers
    connectors/    GitHub API connector (Jira/Azure coming)
    ai/            Claude API integration (analysis engine)
docker-compose.yml PostgreSQL + Redis + Backend + Frontend
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/dashboard/overview | KPIs + all project cards |
| GET | /api/projects/ | List projects |
| POST | /api/projects/ | Create project |
| POST | /api/projects/{id}/sync | Sync from GitHub + AI analysis |
| GET | /api/projects/{id}/insights | AI health analysis |
| GET | /api/projects/{id}/risks | AI risk breakdown |
| POST | /api/projects/{id}/chat | Chat with AI about project |
| POST | /api/projects/{id}/forecast | Delivery forecast |
| POST | /api/meetings/ | Analyze meeting transcript |
| POST | /api/reports/generate | Generate executive report |
