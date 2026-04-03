"use client";

import { useEffect, useState } from "react";
import Topbar from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getProjects, forecastProject } from "@/lib/api";
import { TrendingUp, Calendar, Users, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

export default function ForecastPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [forecasting, setForecasting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [form, setForm] = useState({
    project_id: "",
    target_date: "",
    team_size: 3,
    open_issues: 20,
    velocity: 5,
    current_progress: 0,
  });

  useEffect(() => {
    getProjects()
      .then((data) => {
        setProjects(data);
        if (data.length > 0) {
          setForm((f) => ({ ...f, project_id: data[0].id.toString() }));
        }
      })
      .catch(() => toast.error("Failed to load projects"))
      .finally(() => setLoading(false));
  }, []);

  const handleForecast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.project_id || !form.target_date) {
      toast.error("Select a project and target date");
      return;
    }
    setForecasting(true);
    setResult(null);
    try {
      const data = await forecastProject(Number(form.project_id), {
        target_date: form.target_date,
        team_size: form.team_size,
        open_issues: form.open_issues,
        velocity: form.velocity,
        current_progress: form.current_progress,
      });
      setResult(data);
    } catch {
      toast.error("Forecast failed — ensure project is synced");
    } finally {
      setForecasting(false);
    }
  };

  const getProbabilityColor = (prob: number) => {
    if (prob >= 75) return "text-green-400";
    if (prob >= 50) return "text-yellow-400";
    if (prob >= 25) return "text-orange-400";
    return "text-red-400";
  };

  const getVerdictVariant = (verdict: string) => {
    if (verdict === "on-track") return "low";
    if (verdict === "at-risk") return "medium";
    return "critical";
  };

  return (
    <div>
      <Topbar title="Delivery Forecast" subtitle="AI-powered delivery timeline analysis" />

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form */}
          <Card>
            <CardHeader><CardTitle>Forecast Inputs</CardTitle></CardHeader>
            <CardContent>
              {loading ? (
                <LoadingSpinner />
              ) : (
                <form onSubmit={handleForecast} className="space-y-4">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Project</label>
                    <select
                      className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      value={form.project_id}
                      onChange={(e) => setForm({ ...form, project_id: e.target.value })}
                    >
                      <option value="">Select a project…</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Target Delivery Date
                    </label>
                    <input
                      type="date"
                      className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      value={form.target_date}
                      onChange={(e) => setForm({ ...form, target_date: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block flex items-center gap-1">
                        <Users className="w-3 h-3" /> Team Size
                      </label>
                      <input
                        type="number"
                        min={1}
                        className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        value={form.team_size}
                        onChange={(e) => setForm({ ...form, team_size: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Open Issues
                      </label>
                      <input
                        type="number"
                        min={0}
                        className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        value={form.open_issues}
                        onChange={(e) => setForm({ ...form, open_issues: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Sprint Velocity</label>
                      <input
                        type="number"
                        min={0.1}
                        step={0.5}
                        className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        value={form.velocity}
                        onChange={(e) => setForm({ ...form, velocity: Number(e.target.value) })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">issues/sprint</p>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Current Progress</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        value={form.current_progress}
                        onChange={(e) => setForm({ ...form, current_progress: Number(e.target.value) })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">% complete</p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={forecasting}
                    className="w-full py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    {forecasting ? "Running AI Analysis…" : "Generate Forecast"}
                  </button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Result */}
          <div className="space-y-4">
            {forecasting && (
              <Card>
                <CardContent className="py-12">
                  <LoadingSpinner />
                  <p className="text-xs text-muted-foreground text-center mt-2">AI is analyzing delivery probability…</p>
                </CardContent>
              </Card>
            )}

            {result && (
              <>
                {/* Main verdict */}
                <Card>
                  <CardContent className="py-6 text-center">
                    <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">Delivery Probability</p>
                    <p className={cn("text-6xl font-bold mb-2", getProbabilityColor(result.delivery_probability))}>
                      {result.delivery_probability}%
                    </p>
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <Badge variant={getVerdictVariant(result.forecast_verdict) as any}>
                        {result.forecast_verdict?.replace("-", " ")}
                      </Badge>
                      <Badge variant="muted">Confidence: {result.confidence}</Badge>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div
                        className={cn(
                          "h-3 rounded-full transition-all",
                          result.delivery_probability >= 75 ? "bg-green-400" :
                          result.delivery_probability >= 50 ? "bg-yellow-400" :
                          result.delivery_probability >= 25 ? "bg-orange-400" : "bg-red-400"
                        )}
                        style={{ width: `${result.delivery_probability}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle>Analysis</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">{result.analysis}</p>
                    {result.estimated_completion && (
                      <div className="flex items-center gap-2 text-xs">
                        <Calendar className="w-3.5 h-3.5 text-primary" />
                        <span className="text-muted-foreground">Estimated completion:</span>
                        <span className="text-foreground font-medium">{result.estimated_completion}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {result.suggestions?.length > 0 && (
                  <Card>
                    <CardHeader><CardTitle>Suggestions to Improve Delivery</CardTitle></CardHeader>
                    <CardContent className="space-y-2">
                      {result.suggestions.map((s: string, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
                          <p className="text-xs text-foreground">{s}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {result.risks?.length > 0 && (
                  <Card>
                    <CardHeader><CardTitle>Delivery Risks</CardTitle></CardHeader>
                    <CardContent className="space-y-2">
                      {result.risks.map((r: string, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 mt-0.5 shrink-0" />
                          <p className="text-xs text-foreground">{r}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            {!result && !forecasting && (
              <Card>
                <CardContent className="py-12 text-center">
                  <TrendingUp className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Fill in the inputs and generate a forecast</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
