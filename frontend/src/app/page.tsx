"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Topbar from "@/components/layout/Topbar";
import KpiCard from "@/components/ui/KpiCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getDashboardOverview, syncProject } from "@/lib/api";
import { getHealthColor, getRiskBg } from "@/lib/utils";
import type { DashboardOverview, ProjectCard } from "@/types/api";
import {
  FolderGit2, Bug, Rocket, Activity, RefreshCw, Plus,
  TrendingUp, AlertTriangle, CheckCircle, Clock,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function Dashboard() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<number | null>(null);
  const router = useRouter();

  const load = async () => {
    try {
      const overview = await getDashboardOverview();
      setData(overview);
    } catch {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSync = async (projectId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSyncing(projectId);
    try {
      await syncProject(projectId);
      toast.success("Project synced");
      await load();
    } catch {
      toast.error("Sync failed — check GitHub token");
    } finally {
      setSyncing(null);
    }
  };

  const kpis = data?.kpis;
  const projects = data?.projects ?? [];

  return (
    <div>
      <Topbar
        title="Executive Dashboard"
        subtitle="Real-time overview across all projects"
        actions={
          <Link
            href="/projects"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Project
          </Link>
        }
      />

      <div className="p-6 space-y-6">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                title="Total Projects"
                value={kpis?.total_projects ?? 0}
                icon={FolderGit2}
                subtitle="Being monitored"
                iconColor="text-primary"
              />
              <KpiCard
                title="Open Issues"
                value={kpis?.total_open_issues ?? 0}
                icon={AlertTriangle}
                subtitle="Across all projects"
                iconColor="text-yellow-400"
              />
              <KpiCard
                title="Active Bugs"
                value={kpis?.total_bugs ?? 0}
                icon={Bug}
                subtitle="Labeled as bugs"
                iconColor="text-red-400"
              />
              <KpiCard
                title="Avg Deploy Rate"
                value={`${kpis?.avg_deployment_success_rate ?? 0}%`}
                icon={Rocket}
                subtitle="CI/CD success rate"
                iconColor="text-green-400"
              />
            </div>

            {/* Secondary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                title="Avg Health Score"
                value={kpis?.avg_health_score ?? "—"}
                icon={Activity}
                subtitle="Platform average"
                iconColor="text-blue-400"
              />
              <KpiCard
                title="Meetings Analyzed"
                value={kpis?.total_meetings_analyzed ?? 0}
                icon={CheckCircle}
                subtitle="With AI summaries"
                iconColor="text-purple-400"
              />
              <KpiCard
                title="Reports Generated"
                value={kpis?.total_reports_generated ?? 0}
                icon={TrendingUp}
                subtitle="Executive reports"
                iconColor="text-orange-400"
              />
              <KpiCard
                title="Last Updated"
                value="Live"
                icon={Clock}
                subtitle="Real-time data"
                iconColor="text-cyan-400"
              />
            </div>

            {/* Project Cards */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-foreground">Project Health Overview</h2>
                <span className="text-xs text-muted-foreground">{projects.length} projects</span>
              </div>

              {projects.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <FolderGit2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground mb-4">No projects yet. Add your first GitHub repo.</p>
                    <Link
                      href="/projects"
                      className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
                    >
                      Add Project
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  {projects.map((p: ProjectCard) => (
                    <Card
                      key={p.id}
                      onClick={() => router.push(`/projects/${p.id}`)}
                      className="hover:shadow-lg hover:shadow-primary/5 transition-all"
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <FolderGit2 className="w-4 h-4 text-primary shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                              <p className="text-xs text-muted-foreground truncate">{p.github_owner}/{p.github_repo}</p>
                            </div>
                          </div>
                          <Badge variant={p.risk_level as any}>{p.risk_level ?? "unknown"}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-3 space-y-3">
                        {/* Health + Risk scores */}
                        <div className="flex items-center gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground">Health</p>
                            <p className={`text-lg font-bold ${getHealthColor(p.health_score ?? 0)}`}>
                              {p.health_score != null ? p.health_score : "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Risk</p>
                            <p className="text-lg font-bold text-foreground">
                              {p.risk_score != null ? p.risk_score : "—"}
                            </p>
                          </div>
                          <div className="ml-auto text-right">
                            <p className="text-xs text-muted-foreground">Deploy Rate</p>
                            <p className="text-lg font-bold text-foreground">
                              {p.deployment_success_rate ? `${p.deployment_success_rate}%` : "—"}
                            </p>
                          </div>
                        </div>

                        {/* Stats row */}
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          <div className="text-center p-2 bg-muted/50 rounded-md">
                            <p className="text-sm font-semibold text-foreground">{p.open_issues}</p>
                            <p className="text-xs text-muted-foreground">Issues</p>
                          </div>
                          <div className="text-center p-2 bg-muted/50 rounded-md">
                            <p className="text-sm font-semibold text-red-400">{p.bug_count}</p>
                            <p className="text-xs text-muted-foreground">Bugs</p>
                          </div>
                          <div className="text-center p-2 bg-muted/50 rounded-md">
                            <p className="text-sm font-semibold text-foreground">{p.open_prs}</p>
                            <p className="text-xs text-muted-foreground">PRs</p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-between pt-1">
                          <p className="text-xs text-muted-foreground">
                            {p.last_synced
                              ? `Synced ${new Date(p.last_synced).toLocaleDateString()}`
                              : "Never synced"}
                          </p>
                          <button
                            onClick={(e) => handleSync(p.id, e)}
                            disabled={syncing === p.id}
                            className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3 h-3 ${syncing === p.id ? "animate-spin" : ""}`} />
                            {syncing === p.id ? "Syncing…" : "Sync"}
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
