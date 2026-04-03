// Shared API response types — mirrors backend Pydantic schemas

export interface ProjectStats {
  open_issues: number;
  closed_issues: number;
  open_prs: number;
  total_commits: number;
  deployment_success_rate: number;
  total_workflow_runs: number;
  successful_runs: number;
  failed_runs: number;
  contributors_count: number;
  bug_count: number;
  open_milestones: number;
}

export interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  state: string;
  labels: { name: string }[];
}

export interface WorkflowRun {
  id: number;
  name: string;
  display_title?: string;
  status: string;
  conclusion: string | null;
}

export interface Contributor {
  login: string;
  contributions: number;
}

export interface ProjectCachedData {
  stats: ProjectStats;
  repo: Record<string, unknown>;
  recent_commits: unknown[];
  recent_runs: WorkflowRun[];
  contributors: Contributor[];
  open_issues_list: GitHubIssue[];
  bug_issues: GitHubIssue[];
  milestones: unknown[];
}

export interface Project {
  id: number;
  name: string;
  github_owner: string;
  github_repo: string;
  description: string | null;
  health_score: number | null;
  risk_score: number | null;
  cached_data: ProjectCachedData | null;
  last_synced: string | null;
  created_at: string;
}

export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface ProjectCard {
  id: number;
  name: string;
  github_owner: string;
  github_repo: string;
  health_score: number | null;
  risk_score: number | null;
  risk_level: RiskLevel | null;
  open_issues: number;
  bug_count: number;
  open_prs: number;
  deployment_success_rate: number;
  last_synced: string | null;
}

export interface DashboardKpis {
  total_projects: number;
  total_open_issues: number;
  total_bugs: number;
  avg_health_score: number;
  avg_deployment_success_rate: number;
  total_meetings_analyzed: number;
  total_reports_generated: number;
}

export interface DashboardOverview {
  kpis: DashboardKpis;
  projects: ProjectCard[];
}

export interface InsightRisk {
  title: string;
  severity: RiskLevel;
  description: string;
}

export interface ProjectInsights {
  health_score: number;
  risk_score: number;
  risk_level: RiskLevel;
  summary: string;
  key_insights: string[];
  risks: InsightRisk[];
  recommendations: string[];
}

export interface RiskArea {
  module: string;
  risk_level: RiskLevel;
  score: number;
  issues: string[];
  trend: "improving" | "stable" | "worsening";
}

export interface ProjectRisks {
  overall_risk: RiskLevel;
  risk_areas: RiskArea[];
  top_risk: string;
}

export interface ActionItem {
  task: string;
  owner: string;
  deadline: string;
  priority: "low" | "medium" | "high";
}

export interface Meeting {
  id: number;
  title: string;
  summary: string | null;
  action_items: ActionItem[] | null;
  key_points: string[] | null;
  project_id: number | null;
  meeting_date: string | null;
  created_at: string;
}

export interface ForecastResult {
  delivery_probability: number;
  forecast_verdict: "on-track" | "at-risk" | "delayed";
  estimated_completion: string;
  confidence: "low" | "medium" | "high";
  analysis: string;
  suggestions: string[];
  risks: string[];
}

export interface Report {
  id: number;
  title: string;
  report_type: string;
  content: string;
  created_at: string;
  project_ids: number[];
}
