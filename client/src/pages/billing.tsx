import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, DollarSign, Activity, Zap, TrendingUp, AlertCircle, CheckCircle2, XCircle } from "lucide-react";

interface UsageSummary {
  integration: string;
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  totalTokens: number;
  totalCostUsd: number;
  avgCostPerCall: number;
}

interface UsageDashboardData {
  daily: UsageSummary[];
  weekly: UsageSummary[];
  monthly: UsageSummary[];
  byAudit: Array<{
    auditId: number;
    integration: string;
    totalCalls: number;
    totalCostUsd: number;
  }>;
  totals: {
    totalCostUsd: number;
    totalCalls: number;
    totalTokens: number;
  };
  recentLogs: Array<{
    id: number;
    integration: string;
    endpoint: string;
    model: string | null;
    totalTokens: number;
    costUsd: number;
    auditId: number | null;
    success: boolean;
    createdAt: string;
  }>;
}

const INTEGRATION_COLORS: Record<string, string> = {
  claude: "bg-purple-500",
  minimax: "bg-blue-500",
  lighthouse: "bg-orange-500",
  builtwith: "bg-green-500",
  shopify: "bg-emerald-500",
  ga4: "bg-yellow-500",
  frontend_crawler: "bg-cyan-500",
};

const INTEGRATION_LABELS: Record<string, string> = {
  claude: "Claude AI",
  minimax: "MiniMax AI",
  lighthouse: "Lighthouse / PageSpeed",
  builtwith: "BuiltWith API",
  shopify: "Shopify Admin API",
  ga4: "Google Analytics 4",
  frontend_crawler: "Frontend Crawler",
};

function formatCost(usd: number): string {
  if (usd === 0) return "$0.00";
  if (usd < 0.01) return `$${usd.toFixed(6)}`;
  return `$${usd.toFixed(4)}`;
}

function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`;
  return tokens.toString();
}

function IntegrationBadge({ name }: { name: string }) {
  const color = INTEGRATION_COLORS[name] || "bg-gray-500";
  const label = INTEGRATION_LABELS[name] || name;
  return (
    <Badge variant="outline" className="flex items-center gap-1.5" data-testid={`badge-integration-${name}`}>
      <span className={`w-2 h-2 rounded-full ${color}`} />
      {label}
    </Badge>
  );
}

function SummaryCards({ data }: { data: UsageDashboardData }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card data-testid="card-total-cost">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Cost (All Time)</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold" data-testid="text-total-cost">{formatCost(data.totals.totalCostUsd)}</div>
          <p className="text-xs text-muted-foreground">{data.totals.totalCalls} API calls</p>
        </CardContent>
      </Card>
      <Card data-testid="card-total-tokens">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Tokens</CardTitle>
          <Zap className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold" data-testid="text-total-tokens">{formatTokens(data.totals.totalTokens)}</div>
          <p className="text-xs text-muted-foreground">Across all AI integrations</p>
        </CardContent>
      </Card>
      <Card data-testid="card-total-calls">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">API Calls</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold" data-testid="text-total-calls">{data.totals.totalCalls}</div>
          <p className="text-xs text-muted-foreground">Total requests made</p>
        </CardContent>
      </Card>
    </div>
  );
}

function UsageTable({ summaries, period }: { summaries: UsageSummary[]; period: string }) {
  if (summaries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-8 w-8 mb-2" />
        <p>No usage data for {period}</p>
      </div>
    );
  }

  const totalCost = summaries.reduce((sum, s) => sum + s.totalCostUsd, 0);

  return (
    <div className="space-y-4">
      <Table data-testid={`table-usage-${period}`}>
        <TableHeader>
          <TableRow>
            <TableHead>Integration</TableHead>
            <TableHead className="text-right">Calls</TableHead>
            <TableHead className="text-right">Success</TableHead>
            <TableHead className="text-right">Failed</TableHead>
            <TableHead className="text-right">Tokens</TableHead>
            <TableHead className="text-right">Cost</TableHead>
            <TableHead className="text-right">Avg Cost/Call</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {summaries.map((s) => (
            <TableRow key={s.integration} data-testid={`row-usage-${s.integration}`}>
              <TableCell><IntegrationBadge name={s.integration} /></TableCell>
              <TableCell className="text-right font-mono">{s.totalCalls}</TableCell>
              <TableCell className="text-right">
                <span className="text-green-600 font-mono">{s.successfulCalls}</span>
              </TableCell>
              <TableCell className="text-right">
                {s.failedCalls > 0 ? (
                  <span className="text-red-600 font-mono">{s.failedCalls}</span>
                ) : (
                  <span className="text-muted-foreground font-mono">0</span>
                )}
              </TableCell>
              <TableCell className="text-right font-mono">{formatTokens(s.totalTokens)}</TableCell>
              <TableCell className="text-right font-mono font-medium">{formatCost(s.totalCostUsd)}</TableCell>
              <TableCell className="text-right font-mono text-muted-foreground">{formatCost(s.avgCostPerCall)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex justify-end px-4">
        <span className="text-sm font-medium">Period Total: <span className="font-mono" data-testid={`text-period-total-${period}`}>{formatCost(totalCost)}</span></span>
      </div>
    </div>
  );
}

function AuditCostTable({ byAudit }: { byAudit: UsageDashboardData["byAudit"] }) {
  if (byAudit.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-8 w-8 mb-2" />
        <p>No per-audit cost data available</p>
      </div>
    );
  }

  const auditIds = Array.from(new Set(byAudit.map(r => r.auditId)));
  const auditTotals = auditIds.map(id => {
    const entries = byAudit.filter(r => r.auditId === id);
    return {
      auditId: id,
      totalCost: entries.reduce((s, e) => s + e.totalCostUsd, 0),
      totalCalls: entries.reduce((s, e) => s + e.totalCalls, 0),
      integrations: entries,
    };
  }).sort((a, b) => b.totalCost - a.totalCost);

  return (
    <Table data-testid="table-audit-costs">
      <TableHeader>
        <TableRow>
          <TableHead>Audit ID</TableHead>
          <TableHead>Integrations Used</TableHead>
          <TableHead className="text-right">Total Calls</TableHead>
          <TableHead className="text-right">Total Cost</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {auditTotals.map((audit) => (
          <TableRow key={audit.auditId} data-testid={`row-audit-cost-${audit.auditId}`}>
            <TableCell className="font-mono">#{audit.auditId}</TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                {audit.integrations.map(i => (
                  <IntegrationBadge key={i.integration} name={i.integration} />
                ))}
              </div>
            </TableCell>
            <TableCell className="text-right font-mono">{audit.totalCalls}</TableCell>
            <TableCell className="text-right font-mono font-medium">{formatCost(audit.totalCost)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RecentLogsTable({ logs }: { logs: UsageDashboardData["recentLogs"] }) {
  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-8 w-8 mb-2" />
        <p>No recent API calls logged</p>
      </div>
    );
  }

  return (
    <Table data-testid="table-recent-logs">
      <TableHeader>
        <TableRow>
          <TableHead>Time</TableHead>
          <TableHead>Integration</TableHead>
          <TableHead>Endpoint</TableHead>
          <TableHead>Model</TableHead>
          <TableHead className="text-right">Tokens</TableHead>
          <TableHead className="text-right">Cost</TableHead>
          <TableHead>Audit</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {logs.map((log) => (
          <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
              {new Date(log.createdAt).toLocaleString()}
            </TableCell>
            <TableCell><IntegrationBadge name={log.integration} /></TableCell>
            <TableCell className="font-mono text-xs max-w-[200px] truncate">{log.endpoint}</TableCell>
            <TableCell className="text-xs">{log.model || "-"}</TableCell>
            <TableCell className="text-right font-mono text-xs">{formatTokens(log.totalTokens)}</TableCell>
            <TableCell className="text-right font-mono text-xs">{formatCost(log.costUsd)}</TableCell>
            <TableCell className="font-mono text-xs">{log.auditId ? `#${log.auditId}` : "-"}</TableCell>
            <TableCell>
              {log.success ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600" />
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function BillingDashboard() {
  const [, navigate] = useLocation();

  const { data, isLoading, error, refetch } = useQuery<UsageDashboardData>({
    queryKey: ["/api/admin/billing/usage"],
    queryFn: async () => {
      const res = await fetch("/api/admin/billing/usage", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch billing data");
      const json = await res.json();
      return json.data;
    },
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-lg">Failed to load billing data</p>
        <Button onClick={() => refetch()} data-testid="button-retry">Retry</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")} data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-page-title">Billing & Usage Dashboard</h1>
              <p className="text-sm text-muted-foreground">Track API costs across all integrations</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Auto-refreshes every 30s</span>
          </div>
        </div>

        <SummaryCards data={data} />

        <Tabs defaultValue="daily" className="space-y-4">
          <TabsList data-testid="tabs-period">
            <TabsTrigger value="daily" data-testid="tab-daily">Today</TabsTrigger>
            <TabsTrigger value="weekly" data-testid="tab-weekly">Last 7 Days</TabsTrigger>
            <TabsTrigger value="monthly" data-testid="tab-monthly">Last 30 Days</TabsTrigger>
            <TabsTrigger value="by-audit" data-testid="tab-by-audit">Per Audit</TabsTrigger>
            <TabsTrigger value="recent" data-testid="tab-recent">Recent Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="daily">
            <Card>
              <CardHeader>
                <CardTitle>Today's Usage</CardTitle>
              </CardHeader>
              <CardContent>
                <UsageTable summaries={data.daily} period="today" />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="weekly">
            <Card>
              <CardHeader>
                <CardTitle>Last 7 Days Usage</CardTitle>
              </CardHeader>
              <CardContent>
                <UsageTable summaries={data.weekly} period="weekly" />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="monthly">
            <Card>
              <CardHeader>
                <CardTitle>Last 30 Days Usage</CardTitle>
              </CardHeader>
              <CardContent>
                <UsageTable summaries={data.monthly} period="monthly" />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="by-audit">
            <Card>
              <CardHeader>
                <CardTitle>Cost Per Audit (Last 30 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <AuditCostTable byAudit={data.byAudit} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="recent">
            <Card>
              <CardHeader>
                <CardTitle>Recent API Calls</CardTitle>
              </CardHeader>
              <CardContent>
                <RecentLogsTable logs={data.recentLogs} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
