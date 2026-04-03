"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Topbar from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getProject, syncProject, getProjectInsights, getProjectRisks } from "@/lib/api";
import { getRiskBg, getHealthColor } from "@/lib/utils";
import { RefreshCw, ArrowLeft, Bug, GitPullRequest, Activity, Rocket, Users, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const TABS = ["Overview", "AI Insights", "Risks", "Chat"];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [project, setProject] = useState<any>(null);
  const [insights, setInsights] = useState<any>(null);
  const [risks, setRisks] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState("Overview");

  const load = async () => {
    try {
      const p = await getProject(Number(id));
      setProject(p);
    } catch {
      toast.error("Project not found");
      router.push("/projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await syncProject(Number(id));
      toast.success("Synced successfully");
      setProject((prev: any) => ({ ...prev, ...result, last_synced: new Date().toISOString() }));
      await load();
    } catch {
      toast.error("Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const loadInsights = async () => {
    try {
      const data = await getProjectInsights(Number(id));
      setInsights(data);
    } catch {
      toast.error("Sync project first to get insights");
    }
  };

  const loadRisks = async () => {
    try {
      const data = await getProjectRisks(Number(id));
      setRisks(data);
    } catch {
      toast.error("Sync project first to get risk data");
    }
  };

  useEffect(() => {
    if (activeTab === "AI Insights" && !insights) loadInsights();
    if (activeTab === "Risks" && !risks) loadRisks();
  }, [activeTab]);

  if (loading) return <div><Topbar title="Loading…" /><LoadingSpinner /></div>;
  if (!project) return null;

  const cached = project.cached_data || {};
  const stats = cached.stats || {};

  return (
    <div>
      <Topbar
        title={project.name}
        subtitle={`${project.github_owner}/${project.github_repo}`}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/projects" className="p-1.5 rounded-md hover:bg-accent transition-colors">
              <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            </Link>
            <button
              onClick={handleSync}
              disabled={syncing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing…" : "Sync Now"}
            </button>
          </div>
        }
      />

      <div className="p-6 space-y-5">
        {/* Header stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Open Issues", value: stats.open_issues ?? "—", icon: AlertTriangle, color: "text-yellow-400" },
            { label: "Bugs", value: stats.bug_count ?? "—", icon: Bug, color: "text-red-400" },
            { label: "Open PRs", value: stats.open_prs ?? "—", icon: GitPullRequest, color: "text-blue-400" },
            { label: "Deploy Rate", value: stats.deployment_success_rate ? `${stats.deployment_success_rate}%` : "—", icon: Rocket, color: "text-green-400" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`w-3.5 h-3.5 ${color}`} />
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
              <p className="text-2xl font-bold text-foreground">{value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="border-b border-border">
          <div className="flex gap-0">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2.5 text-sm border-b-2 transition-colors ${
                  activeTab === tab
                    ? "border-primary text-primary font-medium"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        {activeTab === "Overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>Recent Issues</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {cached.open_issues_list?.length ? (
                  cached.open_issues_list.slice(0, 8).map((issue: any) => (
                    <div key={issue.id} className="flex items-start gap-2 py-1.5 border-b border-border last:border-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-foreground truncate">{issue.title}</p>
                        <p className="text-xs text-muted-foreground">#{issue.number}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No issues data — sync first</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Recent CI/CD Runs</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {cached.recent_runs?.length ? (
                  cached.recent_runs.slice(0, 8).map((run: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                      <p className="text-xs text-foreground truncate max-w-[200px]">{run.name || run.display_title}</p>
                      <Badge variant={run.conclusion === "success" ? "success" : run.conclusion === "failure" ? "critical" : "muted"}>
                        {run.conclusion ?? run.status ?? "pending"}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No CI/CD data — sync first</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Top Contributors</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {cached.contributors?.length ? (
                  cached.contributors.slice(0, 6).map((c: any) => (
                    <div key={c.login} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-xs text-primary font-medium">{c.login?.[0]?.toUpperCase()}</span>
                        </div>
                        <p className="text-xs text-foreground">{c.login}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{c.contributions} commits</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No contributor data — sync first</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Bug Issues</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {cached.bug_issues?.length ? (
                  cached.bug_issues.slice(0, 6).map((bug: any) => (
                    <div key={bug.id} className="flex items-start gap-2 py-1.5 border-b border-border last:border-0">
                      <Bug className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />
                      <p className="text-xs text-foreground truncate">{bug.title}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No bugs labeled — or sync first</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "AI Insights" && (
          <div className="space-y-4">
            {!insights ? (
              <div className="text-center py-8">
                <button onClick={loadInsights} className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium">
                  Generate AI Insights
                </button>
              </div>
            ) : (
              <>
                <Card>
                  <CardHeader><CardTitle>Executive Summary</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">{insights.summary}</p>
                    <div className="flex gap-3 mt-3">
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <p className={`text-2xl font-bold ${getHealthColor(insights.health_score)}`}>{insights.health_score}</p>
                        <p className="text-xs text-muted-foreground">Health</p>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <p className="text-2xl font-bold text-foreground">{insights.risk_score}</p>
                        <p className="text-xs text-muted-foreground">Risk Score</p>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <Badge variant={insights.risk_level as any} className="text-sm">{insights.risk_level}</Badge>
                        <p className="text-xs text-muted-foreground mt-1">Risk Level</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader><CardTitle>Key Insights</CardTitle></CardHeader>
                    <CardContent className="space-y-2">
                      {insights.key_insights?.map((insight: string, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                          <p className="text-xs text-muted-foreground">{insight}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader><CardTitle>Recommendations</CardTitle></CardHeader>
                    <CardContent className="space-y-2">
                      {insights.recommendations?.map((rec: string, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
                          <p className="text-xs text-muted-foreground">{rec}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader><CardTitle>Detected Risks</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    {insights.risks?.map((risk: any, i: number) => (
                      <div key={i} className={`p-3 rounded-lg border ${getRiskBg(risk.severity)}`}>
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs font-medium">{risk.title}</p>
                          <Badge variant={risk.severity as any}>{risk.severity}</Badge>
                        </div>
                        <p className="text-xs opacity-80">{risk.description}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        )}

        {activeTab === "Risks" && (
          <div className="space-y-4">
            {!risks ? (
              <div className="text-center py-8">
                <button onClick={loadRisks} className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium">
                  Analyze Risks
                </button>
              </div>
            ) : (
              <>
                <Card>
                  <CardContent className="py-4">
                    <p className="text-xs text-muted-foreground mb-1">Top Risk</p>
                    <p className="text-sm text-foreground">{risks.top_risk}</p>
                  </CardContent>
                </Card>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {risks.risk_areas?.map((area: any, i: number) => (
                    <Card key={i}>
                      <CardContent className="py-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm font-medium text-foreground">{area.module}</p>
                          <Badge variant={area.risk_level as any}>{area.risk_level}</Badge>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5 mb-3">
                          <div
                            className={`h-1.5 rounded-full ${area.risk_level === "critical" ? "bg-red-400" : area.risk_level === "high" ? "bg-orange-400" : area.risk_level === "medium" ? "bg-yellow-400" : "bg-green-400"}`}
                            style={{ width: `${area.score}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Trend: {area.trend}</span>
                          <span className="text-foreground font-medium">{area.score}/100</span>
                        </div>
                        {area.issues?.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {area.issues.map((issue: string, j: number) => (
                              <p key={j} className="text-xs text-muted-foreground flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-muted-foreground shrink-0" />{issue}
                              </p>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "Chat" && <ChatTab projectId={Number(id)} projectName={project.name} />}
      </div>
    </div>
  );
}

function ChatTab({ projectId, projectName }: { projectId: number; projectName: string }) {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!input.trim() || sending) return;
    const question = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setSending(true);
    try {
      const { chatWithProject } = await import("@/lib/api");
      const res = await chatWithProject(projectId, question, messages);
      setMessages((prev) => [...prev, { role: "assistant", content: res.response }]);
    } catch {
      toast.error("Chat failed — ensure project is synced");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[500px] bg-card border border-border rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <p className="text-xs font-medium text-foreground">Ask AI about {projectName}</p>
        <p className="text-xs text-muted-foreground">Get instant answers about project health, risks, and trends</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <p className="text-xs text-muted-foreground">Ask anything about this project</p>
            <div className="flex flex-wrap gap-2 justify-center mt-3">
              {["Why are bugs increasing?", "What's the deployment trend?", "Which areas need attention?"].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="px-3 py-1.5 rounded-full bg-muted text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] px-3 py-2 rounded-lg text-xs leading-relaxed ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
              {msg.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-muted px-3 py-2 rounded-lg">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-3 border-t border-border flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask about this project…"
          className="flex-1 bg-muted border border-border rounded-md px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <button
          onClick={send}
          disabled={sending || !input.trim()}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          Send
        </button>
      </div>
    </div>
  );
}

