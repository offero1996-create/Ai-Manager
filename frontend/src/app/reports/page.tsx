"use client";

import { useEffect, useState } from "react";
import Topbar from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getProjects, getReports, generateReport, getReport } from "@/lib/api";
import { FileText, Plus, Download, ChevronDown, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import ReactMarkdown from "react-markdown";

export default function ReportsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [form, setForm] = useState({ project_ids: [] as number[], report_type: "weekly" });

  const load = async () => {
    try {
      const [p, r] = await Promise.all([getProjects(), getReports()]);
      setProjects(p);
      setReports(r);
      if (p.length > 0) setForm((f) => ({ ...f, project_ids: p.map((x: any) => x.id) }));
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleProject = (id: number) => {
    setForm((f) => ({
      ...f,
      project_ids: f.project_ids.includes(id)
        ? f.project_ids.filter((x) => x !== id)
        : [...f.project_ids, id],
    }));
  };

  const handleGenerate = async () => {
    if (form.project_ids.length === 0) {
      toast.error("Select at least one project");
      return;
    }
    setGenerating(true);
    try {
      const report = await generateReport(form);
      toast.success("Report generated!");
      setSelectedReport(report);
      await load();
    } catch {
      toast.error("Generation failed — ensure projects are synced");
    } finally {
      setGenerating(false);
    }
  };

  const viewReport = async (id: number) => {
    setLoadingReport(true);
    try {
      const r = await getReport(id);
      setSelectedReport(r);
    } catch {
      toast.error("Failed to load report");
    } finally {
      setLoadingReport(false);
    }
  };

  const downloadReport = () => {
    if (!selectedReport) return;
    const blob = new Blob([selectedReport.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedReport.title}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <Topbar title="Reports Center" subtitle="AI-generated executive reports" />

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: generator + list */}
          <div className="space-y-4">
            {/* Generate card */}
            <Card>
              <CardHeader><CardTitle>Generate Report</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {loading ? (
                  <LoadingSpinner />
                ) : (
                  <>
                    <div>
                      <label className="text-xs text-muted-foreground mb-2 block">Report Type</label>
                      <div className="flex gap-2">
                        {["daily", "weekly", "monthly"].map((type) => (
                          <button
                            key={type}
                            onClick={() => setForm((f) => ({ ...f, report_type: type }))}
                            className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                              form.report_type === type
                                ? "bg-primary text-primary-foreground border-primary"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-muted-foreground mb-2 block">Include Projects</label>
                      <div className="space-y-1.5">
                        {projects.map((p) => (
                          <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.project_ids.includes(p.id)}
                              onChange={() => toggleProject(p.id)}
                              className="rounded border-border"
                            />
                            <span className="text-xs text-foreground">{p.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={handleGenerate}
                      disabled={generating}
                      className="w-full py-2.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                    >
                      {generating ? "Generating with AI…" : "Generate Report"}
                    </button>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Reports list */}
            <Card>
              <CardHeader><CardTitle>Previous Reports</CardTitle></CardHeader>
              <CardContent className="space-y-1 p-3">
                {reports.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No reports yet</p>
                ) : (
                  reports.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => viewReport(r.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-md text-xs transition-colors flex items-center justify-between ${
                        selectedReport?.id === r.id ? "bg-primary/10 text-primary" : "hover:bg-accent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <div>
                        <p className="font-medium">{r.title}</p>
                        <p className="opacity-60">{new Date(r.created_at).toLocaleDateString()}</p>
                      </div>
                      <Badge variant="muted">{r.report_type}</Badge>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: report content */}
          <div className="lg:col-span-2">
            {loadingReport && <LoadingSpinner />}
            {generating && (
              <Card>
                <CardContent className="py-12 text-center">
                  <LoadingSpinner />
                  <p className="text-xs text-muted-foreground mt-2">Claude is writing your executive report…</p>
                </CardContent>
              </Card>
            )}
            {selectedReport && !generating && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{selectedReport.title}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(selectedReport.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={downloadReport}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-invert prose-sm max-w-none text-foreground
                    [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-foreground [&_h1]:mb-3
                    [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:mt-5 [&_h2]:mb-2
                    [&_h3]:text-sm [&_h3]:font-medium [&_h3]:text-foreground
                    [&_p]:text-xs [&_p]:text-muted-foreground [&_p]:leading-relaxed
                    [&_ul]:space-y-1 [&_li]:text-xs [&_li]:text-muted-foreground
                    [&_strong]:text-foreground [&_strong]:font-medium
                    [&_hr]:border-border">
                    <ReactMarkdown>{selectedReport.content}</ReactMarkdown>
                  </div>
                </CardContent>
              </Card>
            )}
            {!selectedReport && !generating && !loadingReport && (
              <Card>
                <CardContent className="py-16 text-center">
                  <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Generate a report or select one from the list</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
