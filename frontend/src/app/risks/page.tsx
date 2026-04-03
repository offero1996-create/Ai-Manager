"use client";

import { useEffect, useState } from "react";
import Topbar from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getDashboardOverview, getProjectRisks } from "@/lib/api";
import { AlertTriangle, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

export default function RisksPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [riskData, setRiskData] = useState<Record<number, any>>({});
  const [loading, setLoading] = useState(true);
  const [loadingRisks, setLoadingRisks] = useState(false);

  useEffect(() => {
    getDashboardOverview()
      .then((d) => setProjects(d.projects || []))
      .catch(() => toast.error("Failed to load projects"))
      .finally(() => setLoading(false));
  }, []);

  const loadAllRisks = async () => {
    setLoadingRisks(true);
    const settled = await Promise.allSettled(
      projects.map((p) => getProjectRisks(p.id).then((data) => ({ id: p.id, data })))
    );
    const results: Record<number, any> = {};
    for (const outcome of settled) {
      if (outcome.status === "fulfilled") {
        results[outcome.value.id] = outcome.value.data;
      }
    }
    setRiskData(results);
    setLoadingRisks(false);
  };

  const getRiskCellColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case "critical": return "bg-red-500/30 border-red-500/40 text-red-300";
      case "high": return "bg-orange-500/20 border-orange-500/30 text-orange-300";
      case "medium": return "bg-yellow-500/15 border-yellow-500/25 text-yellow-300";
      case "low": return "bg-green-500/10 border-green-500/20 text-green-300";
      default: return "bg-muted border-border text-muted-foreground";
    }
  };

  return (
    <div>
      <Topbar
        title="Risk Heatmap"
        subtitle="Cross-project risk analysis"
        actions={
          <button
            onClick={loadAllRisks}
            disabled={loadingRisks || projects.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRisks ? "animate-spin" : ""}`} />
            Analyze All Risks
          </button>
        }
      />

      <div className="p-6 space-y-6">
        {loading ? (
          <LoadingSpinner />
        ) : projects.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <AlertTriangle className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No projects to analyze. Add a project first.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Overall project risk summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((p) => (
                <Card key={p.id}>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-medium text-foreground">{p.name}</p>
                      <Badge variant={(p.risk_level || "muted") as any}>{p.risk_level || "unknown"}</Badge>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 mb-2">
                      <div
                        className={cn(
                          "h-2 rounded-full transition-all",
                          (p.risk_score ?? 0) >= 75 ? "bg-red-400" :
                          (p.risk_score ?? 0) >= 50 ? "bg-orange-400" :
                          (p.risk_score ?? 0) >= 25 ? "bg-yellow-400" : "bg-green-400"
                        )}
                        style={{ width: `${p.risk_score ?? 0}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Risk Score</span>
                      <span className="font-medium text-foreground">{p.risk_score ?? "—"}/100</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Heatmap grid */}
            {Object.keys(riskData).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Risk Heatmap — Modules vs Projects</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr>
                          <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Module / Area</th>
                          {projects.map((p) => (
                            <th key={p.id} className="text-center py-2 px-3 text-muted-foreground font-medium min-w-[100px]">
                              {p.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          // Collect all unique module names
                          const allModules = new Set<string>();
                          Object.values(riskData).forEach((rd: any) => {
                            rd?.risk_areas?.forEach((a: any) => allModules.add(a.module));
                          });

                          return Array.from(allModules).map((module) => (
                            <tr key={module} className="border-t border-border">
                              <td className="py-2 pr-4 text-foreground font-medium">{module}</td>
                              {projects.map((p) => {
                                const rd = riskData[p.id];
                                const area = rd?.risk_areas?.find((a: any) => a.module === module);
                                return (
                                  <td key={p.id} className="py-1.5 px-3 text-center">
                                    {area ? (
                                      <div className={cn("px-2 py-1 rounded border text-center", getRiskCellColor(area.risk_level))}>
                                        {area.risk_level}
                                      </div>
                                    ) : (
                                      <div className="px-2 py-1 rounded border bg-muted/30 border-border text-muted-foreground">—</div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground">Legend:</p>
                    {["critical", "high", "medium", "low"].map((level) => (
                      <div key={level} className={cn("px-2 py-0.5 rounded border text-xs", getRiskCellColor(level))}>
                        {level}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Per-project risk breakdown */}
            {Object.entries(riskData).map(([projectId, rd]) => {
              const project = projects.find((p) => p.id === Number(projectId));
              if (!rd || !project) return null;
              return (
                <Card key={projectId}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>{project.name} — Risk Breakdown</CardTitle>
                      <Badge variant={(rd.overall_risk || "muted") as any}>{rd.overall_risk}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground mb-4">{rd.top_risk}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {rd.risk_areas?.map((area: any, i: number) => (
                        <div key={i} className={cn("p-3 rounded-lg border", getRiskCellColor(area.risk_level))}>
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="font-medium">{area.module}</p>
                            <span className="text-xs opacity-80">{area.score}/100</span>
                          </div>
                          <div className="text-xs opacity-70">Trend: {area.trend}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
