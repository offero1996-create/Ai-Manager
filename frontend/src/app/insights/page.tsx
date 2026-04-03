"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Topbar from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getDashboardOverview, getProjectInsights } from "@/lib/api";
import { Brain, RefreshCw, Lightbulb, AlertTriangle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { getHealthColor, getRiskBg } from "@/lib/utils";

export default function InsightsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [insights, setInsights] = useState<Record<number, any>>({});
  const [loading, setLoading] = useState(true);
  const [loadingAll, setLoadingAll] = useState(false);
  const router = useRouter();

  useEffect(() => {
    getDashboardOverview()
      .then((d) => setProjects(d.projects || []))
      .catch(() => toast.error("Failed to load projects"))
      .finally(() => setLoading(false));
  }, []);

  const loadAllInsights = async () => {
    setLoadingAll(true);
    const settled = await Promise.allSettled(
      projects.map((p) => getProjectInsights(p.id).then((data) => ({ id: p.id, data })))
    );
    const results: Record<number, any> = {};
    for (const outcome of settled) {
      if (outcome.status === "fulfilled") {
        results[outcome.value.id] = outcome.value.data;
      }
    }
    setInsights(results);
    setLoadingAll(false);
  };

  return (
    <div>
      <Topbar
        title="AI Insights"
        subtitle="Cross-project intelligence overview"
        actions={
          <button
            onClick={loadAllInsights}
            disabled={loadingAll || projects.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAll ? "animate-spin" : ""}`} />
            Analyze All Projects
          </button>
        }
      />

      <div className="p-6 space-y-6">
        {loading ? (
          <LoadingSpinner />
        ) : projects.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Brain className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Add and sync projects to get AI insights</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {loadingAll && (
              <div className="flex items-center gap-2 p-3 bg-primary/10 border border-primary/20 rounded-lg">
                <RefreshCw className="w-4 h-4 text-primary animate-spin" />
                <p className="text-xs text-primary">Analyzing all projects with AI…</p>
              </div>
            )}

            {Object.keys(insights).length === 0 && !loadingAll && (
              <Card>
                <CardContent className="py-10 text-center">
                  <Brain className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium text-foreground mb-1">No insights generated yet</p>
                  <p className="text-xs text-muted-foreground mb-4">Click "Analyze All Projects" to generate AI-powered insights across all your projects</p>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 gap-5">
              {projects.map((p) => {
                const insight = insights[p.id];
                return (
                  <Card key={p.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Brain className="w-4 h-4 text-primary" />
                          <CardTitle>{p.name}</CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                          {insight && <Badge variant={(insight.risk_level || "muted") as any}>{insight.risk_level}</Badge>}
                          <button
                            onClick={() => router.push(`/projects/${p.id}?tab=chat`)}
                            className="text-xs text-primary hover:text-primary/80 transition-colors"
                          >
                            Ask AI →
                          </button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {!insight ? (
                        <div className="flex items-center gap-2 py-2">
                          <p className="text-xs text-muted-foreground">
                            {p.last_synced ? "Click Analyze All to get insights" : "Sync project first, then analyze"}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Summary + scores */}
                          <div className="flex items-start gap-4">
                            <div className="flex-1">
                              <p className="text-xs text-foreground leading-relaxed">{insight.summary}</p>
                            </div>
                            <div className="flex gap-3 shrink-0">
                              <div className="text-center">
                                <p className={`text-xl font-bold ${getHealthColor(insight.health_score)}`}>{insight.health_score}</p>
                                <p className="text-xs text-muted-foreground">Health</p>
                              </div>
                              <div className="text-center">
                                <p className="text-xl font-bold text-foreground">{insight.risk_score}</p>
                                <p className="text-xs text-muted-foreground">Risk</p>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {/* Key insights */}
                            <div className="bg-muted/30 rounded-lg p-3 border border-border">
                              <div className="flex items-center gap-1.5 mb-2">
                                <Lightbulb className="w-3.5 h-3.5 text-yellow-400" />
                                <p className="text-xs font-medium text-foreground">Key Insights</p>
                              </div>
                              <div className="space-y-1.5">
                                {insight.key_insights?.map((ki: string, i: number) => (
                                  <p key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                    <span className="w-1 h-1 rounded-full bg-yellow-400 mt-1.5 shrink-0" />{ki}
                                  </p>
                                ))}
                              </div>
                            </div>

                            {/* Risks */}
                            <div className="bg-muted/30 rounded-lg p-3 border border-border">
                              <div className="flex items-center gap-1.5 mb-2">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                                <p className="text-xs font-medium text-foreground">Risks</p>
                              </div>
                              <div className="space-y-1.5">
                                {insight.risks?.slice(0, 3).map((r: any, i: number) => (
                                  <div key={i} className="flex items-start gap-1.5">
                                    <Badge variant={r.severity as any} className="shrink-0">{r.severity}</Badge>
                                    <p className="text-xs text-muted-foreground">{r.title}</p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Recommendations */}
                            <div className="bg-muted/30 rounded-lg p-3 border border-border">
                              <div className="flex items-center gap-1.5 mb-2">
                                <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                                <p className="text-xs font-medium text-foreground">Actions</p>
                              </div>
                              <div className="space-y-1.5">
                                {insight.recommendations?.slice(0, 3).map((rec: string, i: number) => (
                                  <p key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                    <span className="w-1 h-1 rounded-full bg-green-400 mt-1.5 shrink-0" />{rec}
                                  </p>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
