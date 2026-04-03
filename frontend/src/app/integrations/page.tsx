"use client";

import Topbar from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { Github, CheckCircle, Clock, Plus } from "lucide-react";

const integrations = [
  {
    id: "github",
    name: "GitHub",
    description: "Connect repositories for issue tracking, PR monitoring, CI/CD pipeline status, and commit activity.",
    status: "connected",
    features: ["Issues & Bugs", "Pull Requests", "GitHub Actions", "Commits", "Contributors", "Milestones"],
    config: "Personal Access Token (PAT)",
    icon: "github",
    color: "text-white",
    bg: "bg-gray-800",
  },
  {
    id: "jira",
    name: "Jira",
    description: "Sync sprint data, backlog, velocity metrics, and issue tracking from Atlassian Jira.",
    status: "coming-soon",
    features: ["Sprint Boards", "Backlog", "Velocity", "Epic Tracking"],
    config: "API Token + Cloud URL",
    icon: "jira",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    id: "azuredevops",
    name: "Azure DevOps",
    description: "Integrate with Azure Boards, Pipelines, and Repos for enterprise project tracking.",
    status: "coming-soon",
    features: ["Azure Boards", "Pipelines", "Work Items", "Sprints"],
    config: "Personal Access Token + Organization",
    icon: "azure",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
  },
  {
    id: "slack",
    name: "Slack",
    description: "Send automated reports and risk alerts to Slack channels.",
    status: "coming-soon",
    features: ["Alerts", "Daily Digests", "Risk Notifications"],
    config: "Webhook URL",
    icon: "slack",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
  },
  {
    id: "email",
    name: "Email / SMTP",
    description: "Schedule and send executive reports via email to leadership.",
    status: "coming-soon",
    features: ["Scheduled Reports", "PDF Export", "CTO Digest"],
    config: "SMTP Credentials",
    icon: "email",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
  },
];

const IntegrationIcon = ({ id, className }: { id: string; className?: string }) => {
  if (id === "github") return <Github className={className} />;
  return <div className={`w-5 h-5 rounded-md bg-current opacity-60 ${className}`} />;
};

export default function IntegrationsPage() {
  return (
    <div>
      <Topbar title="Integrations" subtitle="Connect your tools to AI Manager" />

      <div className="p-6 space-y-6">
        {/* GitHub setup guide */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <CardTitle>GitHub — Active Integration</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground">
              GitHub is the primary integration. Add repositories from the Projects page and AI Manager will pull issues, PRs, GitHub Actions, and contributor data automatically.
            </p>
            <div>
              <p className="text-xs font-medium text-foreground mb-2">Setup Steps</p>
              <div className="space-y-2">
                {[
                  { step: "1", text: "Create a GitHub Personal Access Token (PAT)", detail: 'Go to GitHub → Settings → Developer Settings → Personal Access Tokens → Generate new token (classic). Required scopes: repo, read:org' },
                  { step: "2", text: "Add the token to .env", detail: "Set GITHUB_TOKEN=your_token_here in backend/.env" },
                  { step: "3", text: "Add a project", detail: "Go to Projects → Add Project → enter GitHub owner and repo name" },
                  { step: "4", text: "Sync the project", detail: "Click Sync Now on the project page to fetch all data and run AI analysis" },
                ].map(({ step, text, detail }) => (
                  <div key={step} className="flex gap-3 p-3 bg-muted/50 rounded-lg border border-border">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-xs text-primary font-medium">{step}</span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-foreground">{text}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* All integrations */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-4">All Integrations</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {integrations.map((integration) => (
              <Card key={integration.id}>
                <CardContent className="py-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg ${integration.bg} flex items-center justify-center`}>
                        <IntegrationIcon id={integration.id} className={`w-5 h-5 ${integration.color}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{integration.name}</p>
                        <p className="text-xs text-muted-foreground">{integration.config}</p>
                      </div>
                    </div>
                    {integration.status === "connected" ? (
                      <Badge variant="low">Connected</Badge>
                    ) : (
                      <Badge variant="muted">Coming Soon</Badge>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{integration.description}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {integration.features.map((f) => (
                      <span key={f} className="px-2 py-0.5 bg-muted rounded text-xs text-muted-foreground">{f}</span>
                    ))}
                  </div>

                  {integration.status === "coming-soon" && (
                    <button
                      disabled
                      className="w-full mt-4 py-2 rounded-md border border-border text-xs text-muted-foreground opacity-50 cursor-not-allowed"
                    >
                      Coming Soon
                    </button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Architecture note */}
        <Card>
          <CardHeader><CardTitle>Connector Architecture</CardTitle></CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              AI Manager uses a pluggable connector interface. Adding a new integration means implementing the connector class — the AI analysis layer works with any data source.
            </p>
            <div className="bg-muted/50 rounded-lg p-3 border border-border font-mono text-xs text-muted-foreground">
              <p className="text-foreground mb-1">backend/app/connectors/</p>
              <p className="pl-4">├── github.py    <span className="text-green-400">← active</span></p>
              <p className="pl-4">├── jira.py      <span className="text-yellow-400">← planned</span></p>
              <p className="pl-4">└── azuredevops.py <span className="text-yellow-400">← planned</span></p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
