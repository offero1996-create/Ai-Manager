"use client";

import { useEffect, useState } from "react";
import Topbar from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getMeetings, analyzeMeeting } from "@/lib/api";
import { Mic, Plus, X, CheckSquare, User, Clock, ChevronDown, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [form, setForm] = useState({ title: "", transcript: "" });

  const load = async () => {
    try {
      const data = await getMeetings();
      setMeetings(data);
    } catch {
      toast.error("Failed to load meetings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.transcript.trim()) {
      toast.error("Title and transcript are required");
      return;
    }
    setAnalyzing(true);
    try {
      await analyzeMeeting({ title: form.title, transcript: form.transcript });
      toast.success("Meeting analyzed!");
      setShowForm(false);
      setForm({ title: "", transcript: "" });
      await load();
    } catch {
      toast.error("Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const priorityColor = (priority: string) => {
    if (priority === "high") return "critical";
    if (priority === "medium") return "medium";
    return "low";
  };

  return (
    <div>
      <Topbar
        title="Meeting Intelligence"
        subtitle="AI-powered transcript analysis"
        actions={
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Analyze Meeting
          </button>
        }
      />

      <div className="p-6 space-y-4">
        {/* Form modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-card border border-border rounded-lg w-full max-w-2xl">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <h2 className="text-sm font-semibold">Analyze Meeting Transcript</h2>
                <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
              </div>
              <form onSubmit={handleAnalyze} className="p-6 space-y-4">
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">Meeting Title</label>
                  <input
                    className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Sprint Planning — Week 15"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">
                    Transcript <span className="text-muted-foreground/60">(paste meeting notes, transcript, or summary)</span>
                  </label>
                  <textarea
                    className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                    rows={10}
                    placeholder="Paste your meeting transcript or notes here…"
                    value={form.transcript}
                    onChange={(e) => setForm({ ...form, transcript: e.target.value })}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 py-2 rounded-md border border-border text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={analyzing}
                    className="flex-1 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    {analyzing ? "Analyzing with AI…" : "Analyze"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : meetings.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Mic className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">No meetings analyzed yet</p>
              <p className="text-xs text-muted-foreground mb-5">Paste a transcript and AI will extract action items, key points, and decisions</p>
              <button
                onClick={() => setShowForm(true)}
                className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
              >
                Analyze First Meeting
              </button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {meetings.map((meeting) => (
              <Card key={meeting.id}>
                <CardHeader className="cursor-pointer" onClick={() => setExpanded(expanded === meeting.id ? null : meeting.id)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                        <Mic className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{meeting.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {meeting.action_items?.length ?? 0} action items · {meeting.key_points?.length ?? 0} key points ·{" "}
                          {new Date(meeting.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    {expanded === meeting.id ? (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </CardHeader>

                {expanded === meeting.id && (
                  <CardContent className="pt-0 space-y-5">
                    {/* Summary */}
                    {meeting.summary && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Summary</p>
                        <p className="text-sm text-foreground leading-relaxed">{meeting.summary}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {/* Key Points */}
                      {meeting.key_points?.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">Key Points</p>
                          <div className="space-y-2">
                            {meeting.key_points.map((point: string, i: number) => (
                              <div key={i} className="flex items-start gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                                <p className="text-xs text-foreground">{point}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action Items */}
                      {meeting.action_items?.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">Action Items</p>
                          <div className="space-y-2">
                            {meeting.action_items.map((item: any, i: number) => (
                              <div key={i} className="bg-muted/50 rounded-lg p-3 border border-border">
                                <div className="flex items-start justify-between gap-2 mb-1.5">
                                  <div className="flex items-start gap-2">
                                    <CheckSquare className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                                    <p className="text-xs text-foreground">{item.task}</p>
                                  </div>
                                  <Badge variant={priorityColor(item.priority) as any}>{item.priority}</Badge>
                                </div>
                                <div className="flex items-center gap-3 ml-5">
                                  {item.owner && (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <User className="w-3 h-3" />{item.owner}
                                    </div>
                                  )}
                                  {item.deadline && (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <Clock className="w-3 h-3" />{item.deadline}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
