import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft, Brain, TrendingUp, ShoppingCart, DollarSign, Users,
  Target, Zap, ChevronDown, ChevronUp, RefreshCw, Loader2,
  ArrowUpRight, Link2, Lightbulb, BarChart3, Globe
} from "lucide-react";

interface SectorInsight {
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  estimatedLift: string;
  relatedFeatures: string[];
  implementation: string;
}

interface CrossSectorLink {
  targetSector: string;
  relationship: string;
  combinedOpportunity: string;
  impactArea: "aov" | "cro" | "revenue" | "traffic";
  estimatedCombinedLift: string;
}

interface PriorityAction {
  rank: number;
  action: string;
  sector: string;
  impactAreas: ("aov" | "cro" | "revenue" | "traffic")[];
  effort: "low" | "medium" | "high";
  expectedOutcome: string;
}

interface SectorAgentInsight {
  id: number;
  auditId: number;
  sectorName: string;
  sectorScore: number | null;
  totalFeatures: number | null;
  passedFeatures: number | null;
  failedFeatures: number | null;
  strengths: string[];
  weaknesses: string[];
  aovInsights: SectorInsight[];
  croInsights: SectorInsight[];
  revenueInsights: SectorInsight[];
  trafficInsights: SectorInsight[];
  crossSectorLinks: CrossSectorLink[];
  executiveSummary: string | null;
  priorityActions: PriorityAction[];
  aiProvider: string | null;
  tokensUsed: number | null;
  costUsd: number;
}

interface InsightReport {
  id: number;
  auditId: number;
  overallHealthScore: number | null;
  topAovOpportunities: PriorityAction[];
  topCroOpportunities: PriorityAction[];
  topRevenueOpportunities: PriorityAction[];
  topTrafficOpportunities: PriorityAction[];
  crossSectorSynergies: CrossSectorLink[];
  executiveBrief: string | null;
  sectorsAnalyzed: number | null;
  totalTokensUsed: number | null;
  totalCostUsd: number;
  status: string | null;
  completedAt: string | null;
}

interface InsightsData {
  sectorInsights: SectorAgentInsight[];
  report: InsightReport | null;
}

const IMPACT_COLORS = {
  high: "bg-red-100 text-red-800 border-red-200",
  medium: "bg-amber-100 text-amber-800 border-amber-200",
  low: "bg-green-100 text-green-800 border-green-200",
};

const EFFORT_COLORS = {
  low: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

const AREA_ICONS: Record<string, typeof TrendingUp> = {
  aov: ShoppingCart,
  cro: Target,
  revenue: DollarSign,
  traffic: Globe,
};

const AREA_LABELS: Record<string, string> = {
  aov: "Average Order Value",
  cro: "Conversion Rate",
  revenue: "Revenue",
  traffic: "Traffic",
};

const AREA_COLORS: Record<string, string> = {
  aov: "text-purple-600 bg-purple-50",
  cro: "text-blue-600 bg-blue-50",
  revenue: "text-green-600 bg-green-50",
  traffic: "text-orange-600 bg-orange-50",
};

function ImpactBadge({ impact }: { impact: string }) {
  const color = IMPACT_COLORS[impact as keyof typeof IMPACT_COLORS] || IMPACT_COLORS.medium;
  return <Badge variant="outline" className={color} data-testid={`badge-impact-${impact}`}>{impact}</Badge>;
}

function EffortBadge({ effort }: { effort: string }) {
  const color = EFFORT_COLORS[effort as keyof typeof EFFORT_COLORS] || EFFORT_COLORS.medium;
  return <Badge variant="outline" className={color} data-testid={`badge-effort-${effort}`}>{effort} effort</Badge>;
}

function AreaBadge({ area }: { area: string }) {
  const Icon = AREA_ICONS[area] || TrendingUp;
  const label = AREA_LABELS[area] || area;
  const color = AREA_COLORS[area] || "text-gray-600 bg-gray-50";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${color}`} data-testid={`badge-area-${area}`}>
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}

function HealthScoreRing({ score }: { score: number }) {
  const getColor = (s: number) => {
    if (s >= 80) return "text-green-500";
    if (s >= 60) return "text-amber-500";
    if (s >= 40) return "text-orange-500";
    return "text-red-500";
  };

  return (
    <div className="relative w-32 h-32 mx-auto" data-testid="health-score-ring">
      <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="8" fill="none" className="text-gray-200" />
        <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="8" fill="none"
          className={getColor(score)}
          strokeDasharray={`${(score / 100) * 339.3} 339.3`}
          strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold ${getColor(score)}`}>{score}</span>
        <span className="text-xs text-muted-foreground">/ 100</span>
      </div>
    </div>
  );
}

function InsightCard({ insight, area }: { insight: SectorInsight; area: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border rounded-lg p-4 hover:shadow-sm transition-shadow" data-testid={`insight-card-${area}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <ImpactBadge impact={insight.impact} />
            <span className="text-sm font-medium text-muted-foreground">{insight.estimatedLift}</span>
          </div>
          <h4 className="font-semibold text-sm">{insight.title}</h4>
          <p className="text-sm text-muted-foreground mt-1">{insight.description}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)} data-testid="button-toggle-insight">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>
      {expanded && (
        <div className="mt-3 pt-3 border-t space-y-2">
          <div>
            <span className="text-xs font-medium text-muted-foreground">Implementation:</span>
            <p className="text-sm">{insight.implementation}</p>
          </div>
          {insight.relatedFeatures.length > 0 && (
            <div>
              <span className="text-xs font-medium text-muted-foreground">Related Features:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {insight.relatedFeatures.map((f, i) => (
                  <Badge key={i} variant="secondary" className="text-xs" data-testid={`badge-feature-${f}`}>{f}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CrossSectorLinkCard({ link }: { link: CrossSectorLink }) {
  return (
    <div className="border rounded-lg p-4 hover:shadow-sm transition-shadow" data-testid={`cross-sector-link-${link.targetSector}`}>
      <div className="flex items-center gap-2 mb-2">
        <Link2 className="h-4 w-4 text-blue-500" />
        <span className="font-semibold text-sm">{link.targetSector}</span>
        <AreaBadge area={link.impactArea} />
      </div>
      <p className="text-sm text-muted-foreground">{link.relationship}</p>
      <div className="mt-2 p-2 bg-muted/50 rounded text-sm">
        <span className="font-medium">Combined Opportunity:</span> {link.combinedOpportunity}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">
        Estimated Lift: <span className="font-medium text-foreground">{link.estimatedCombinedLift}</span>
      </div>
    </div>
  );
}

function PriorityActionRow({ action }: { action: PriorityAction }) {
  return (
    <div className="flex items-center gap-4 p-3 border rounded-lg" data-testid={`action-row-${action.rank}`}>
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
        {action.rank}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">{action.action}</p>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="outline" className="text-xs">{action.sector}</Badge>
          <EffortBadge effort={action.effort} />
          {action.impactAreas.map(a => <AreaBadge key={a} area={a} />)}
        </div>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground max-w-[200px]">{action.expectedOutcome}</p>
      </div>
    </div>
  );
}

function SectorCard({ insight, onRefresh }: { insight: SectorAgentInsight; onRefresh: (name: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState("aov");
  const score = insight.sectorScore || 0;

  const insightsByArea: Record<string, SectorInsight[]> = {
    aov: insight.aovInsights || [],
    cro: insight.croInsights || [],
    revenue: insight.revenueInsights || [],
    traffic: insight.trafficInsights || [],
  };

  const totalInsights = Object.values(insightsByArea).reduce((sum, arr) => sum + arr.length, 0);

  return (
    <Card data-testid={`sector-card-${insight.sectorName}`}>
      <CardHeader className="pb-2 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${score >= 70 ? "bg-green-500" : score >= 40 ? "bg-amber-500" : "bg-red-500"}`} />
            <CardTitle className="text-base">{insight.sectorName}</CardTitle>
            <Badge variant="outline" className="text-xs">{score}%</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{totalInsights} insights</span>
            <span className="text-xs text-muted-foreground">{(insight.crossSectorLinks || []).length} links</span>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </div>
        {insight.executiveSummary && (
          <p className="text-sm text-muted-foreground mt-1">{insight.executiveSummary}</p>
        )}
      </CardHeader>

      {expanded && (
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="text-center p-2 bg-muted/50 rounded">
              <div className="text-lg font-bold">{insight.totalFeatures || 0}</div>
              <div className="text-xs text-muted-foreground">Total Features</div>
            </div>
            <div className="text-center p-2 bg-green-50 rounded">
              <div className="text-lg font-bold text-green-600">{insight.passedFeatures || 0}</div>
              <div className="text-xs text-muted-foreground">Passed</div>
            </div>
            <div className="text-center p-2 bg-red-50 rounded">
              <div className="text-lg font-bold text-red-600">{insight.failedFeatures || 0}</div>
              <div className="text-xs text-muted-foreground">Failed</div>
            </div>
            <div className="text-center p-2 bg-blue-50 rounded">
              <div className="text-lg font-bold text-blue-600">{insight.aiProvider || "N/A"}</div>
              <div className="text-xs text-muted-foreground">AI Provider</div>
            </div>
          </div>

          {(insight.strengths || []).length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"><Zap className="h-3 w-3 text-green-500" />Strengths</h4>
              <ul className="space-y-1">
                {insight.strengths.map((s, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">+</span> {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(insight.weaknesses || []).length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"><Target className="h-3 w-3 text-red-500" />Weaknesses</h4>
              <ul className="space-y-1">
                {insight.weaknesses.map((w, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-red-500 mt-0.5">-</span> {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="aov" className="text-xs" data-testid="tab-aov">
                <ShoppingCart className="h-3 w-3 mr-1" />AOV ({insightsByArea.aov.length})
              </TabsTrigger>
              <TabsTrigger value="cro" className="text-xs" data-testid="tab-cro">
                <Target className="h-3 w-3 mr-1" />CRO ({insightsByArea.cro.length})
              </TabsTrigger>
              <TabsTrigger value="revenue" className="text-xs" data-testid="tab-revenue">
                <DollarSign className="h-3 w-3 mr-1" />Revenue ({insightsByArea.revenue.length})
              </TabsTrigger>
              <TabsTrigger value="traffic" className="text-xs" data-testid="tab-traffic">
                <Globe className="h-3 w-3 mr-1" />Traffic ({insightsByArea.traffic.length})
              </TabsTrigger>
            </TabsList>
            {Object.entries(insightsByArea).map(([area, insights]) => (
              <TabsContent key={area} value={area} className="space-y-3 mt-3">
                {insights.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No {AREA_LABELS[area]} insights for this sector</p>
                ) : (
                  insights.map((insight, i) => <InsightCard key={i} insight={insight} area={area} />)
                )}
              </TabsContent>
            ))}
          </Tabs>

          {(insight.crossSectorLinks || []).length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                <Link2 className="h-3 w-3 text-blue-500" />Cross-Sector Connections
              </h4>
              <div className="grid gap-3">
                {insight.crossSectorLinks.map((link, i) => (
                  <CrossSectorLinkCard key={i} link={link} />
                ))}
              </div>
            </div>
          )}

          {(insight.priorityActions || []).length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                <ArrowUpRight className="h-3 w-3 text-primary" />Priority Actions
              </h4>
              <div className="space-y-2">
                {insight.priorityActions.map((action, i) => (
                  <PriorityActionRow key={i} action={action} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <Button variant="outline" size="sm" onClick={() => onRefresh(insight.sectorName)} data-testid={`button-refresh-${insight.sectorName}`}>
              <RefreshCw className="h-3 w-3 mr-1" />Re-analyze
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function SectorInsightsPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [selectedAuditId, setSelectedAuditId] = useState<number | null>(null);

  const auditsQuery = useQuery({
    queryKey: ["/api/admin/audits"],
    queryFn: async () => {
      const res = await fetch("/api/admin/audits", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch audits");
      const data = await res.json();
      return data.audits || data || [];
    },
  });

  const insightsQuery = useQuery<InsightsData>({
    queryKey: ["/api/admin/audits", selectedAuditId, "sector-insights"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/audits/${selectedAuditId}/sector-insights`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch insights");
      const json = await res.json();
      return json.data;
    },
    enabled: !!selectedAuditId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.report?.status === "running") return 5000;
      return false;
    },
  });

  const triggerMutation = useMutation({
    mutationFn: async (auditId: number) => {
      const res = await fetch(`/api/admin/audits/${auditId}/sector-insights`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to start analysis");
      return res.json();
    },
    onSuccess: () => {
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", selectedAuditId, "sector-insights"] });
      }, 2000);
    },
  });

  const refreshSectorMutation = useMutation({
    mutationFn: async (sectorName: string) => {
      const res = await fetch(`/api/admin/audits/${selectedAuditId}/sector-insights/${encodeURIComponent(sectorName)}`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to refresh sector");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", selectedAuditId, "sector-insights"] });
    },
  });

  const data = insightsQuery.data;
  const report = data?.report;
  const sectorInsights = data?.sectorInsights || [];
  const completedAudits = (auditsQuery.data || []).filter((a: any) => a.status === "completed");

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => navigate("/admin")} data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-2" />Back to Admin
          </Button>
          <div className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Sector Agent Brain</h1>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-1 block">Select Audit</label>
                <select
                  className="w-full border rounded-md px-3 py-2 text-sm"
                  value={selectedAuditId || ""}
                  onChange={(e) => setSelectedAuditId(e.target.value ? parseInt(e.target.value) : null)}
                  data-testid="select-audit"
                >
                  <option value="">Choose an audit...</option>
                  {completedAudits.map((a: any) => (
                    <option key={a.id} value={a.id}>
                      #{a.id} - {a.targetUrl} ({a.grade || "N/A"})
                    </option>
                  ))}
                </select>
              </div>
              {selectedAuditId && (
                <Button
                  onClick={() => triggerMutation.mutate(selectedAuditId)}
                  disabled={triggerMutation.isPending || report?.status === "running"}
                  data-testid="button-run-analysis"
                >
                  {triggerMutation.isPending || report?.status === "running" ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Analyzing...</>
                  ) : (
                    <><Brain className="h-4 w-4 mr-2" />Run Full Analysis</>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {report?.status === "running" && (
          <Card className="mb-6 border-blue-200 bg-blue-50/50">
            <CardContent className="pt-6 flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <div>
                <p className="font-medium text-blue-800">AI agents are analyzing sectors...</p>
                <p className="text-sm text-blue-600">Each sector agent examines its findings and communicates with other sectors for cross-sector insights. This may take a few minutes.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {report && report.status === "completed" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
              <Card data-testid="card-health-score">
                <CardContent className="pt-6 flex flex-col items-center">
                  <HealthScoreRing score={report.overallHealthScore || 0} />
                  <p className="text-sm font-medium mt-2">Overall Health</p>
                </CardContent>
              </Card>

              <Card data-testid="card-aov-count">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">AOV Opportunities</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(report.topAovOpportunities || []).length}</div>
                  <p className="text-xs text-muted-foreground">Ways to increase order value</p>
                </CardContent>
              </Card>

              <Card data-testid="card-cro-count">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">CRO Opportunities</CardTitle>
                  <Target className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(report.topCroOpportunities || []).length}</div>
                  <p className="text-xs text-muted-foreground">Conversion improvements</p>
                </CardContent>
              </Card>

              <Card data-testid="card-revenue-count">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Revenue Opportunities</CardTitle>
                  <DollarSign className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(report.topRevenueOpportunities || []).length}</div>
                  <p className="text-xs text-muted-foreground">Revenue growth actions</p>
                </CardContent>
              </Card>

              <Card data-testid="card-traffic-count">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Traffic Opportunities</CardTitle>
                  <Globe className="h-4 w-4 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(report.topTrafficOpportunities || []).length}</div>
                  <p className="text-xs text-muted-foreground">Traffic growth strategies</p>
                </CardContent>
              </Card>
            </div>

            {report.executiveBrief && (
              <Card className="mb-6" data-testid="card-executive-brief">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-amber-500" />
                    Executive Brief
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{report.executiveBrief}</p>
                </CardContent>
              </Card>
            )}

            <Tabs defaultValue="top-actions" className="mb-6">
              <TabsList>
                <TabsTrigger value="top-actions" data-testid="tab-top-actions">
                  <BarChart3 className="h-3 w-3 mr-1" />Top Actions
                </TabsTrigger>
                <TabsTrigger value="synergies" data-testid="tab-synergies">
                  <Link2 className="h-3 w-3 mr-1" />Cross-Sector Synergies
                </TabsTrigger>
              </TabsList>

              <TabsContent value="top-actions" className="mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    { key: "aov", title: "Top AOV Actions", data: report.topAovOpportunities || [], icon: ShoppingCart, color: "text-purple-600" },
                    { key: "cro", title: "Top CRO Actions", data: report.topCroOpportunities || [], icon: Target, color: "text-blue-600" },
                    { key: "revenue", title: "Top Revenue Actions", data: report.topRevenueOpportunities || [], icon: DollarSign, color: "text-green-600" },
                    { key: "traffic", title: "Top Traffic Actions", data: report.topTrafficOpportunities || [], icon: Globe, color: "text-orange-600" },
                  ].map(({ key, title, data: actions, icon: Icon, color }) => (
                    <Card key={key} data-testid={`card-top-${key}`}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Icon className={`h-4 w-4 ${color}`} />{title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {actions.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No actions identified</p>
                        ) : (
                          actions.map((a, i) => <PriorityActionRow key={i} action={a} />)
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="synergies" className="mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(report.crossSectorSynergies || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground col-span-2 text-center py-8">No cross-sector synergies identified yet</p>
                  ) : (
                    (report.crossSectorSynergies || []).map((link, i) => (
                      <CrossSectorLinkCard key={i} link={link} />
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {report.sectorsAnalyzed} sectors analyzed | Cost: ${report.totalCostUsd?.toFixed(4) || "0.00"}
                </p>
              </div>
            </div>
          </>
        )}

        {sectorInsights.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Brain className="h-5 w-5" />
              Individual Sector Agents ({sectorInsights.length})
            </h2>
            {sectorInsights
              .sort((a, b) => (a.sectorScore || 0) - (b.sectorScore || 0))
              .map(insight => (
                <SectorCard
                  key={insight.id}
                  insight={insight}
                  onRefresh={(name) => refreshSectorMutation.mutate(name)}
                />
              ))}
          </div>
        )}

        {selectedAuditId && !insightsQuery.isLoading && sectorInsights.length === 0 && !report && (
          <Card className="border-dashed">
            <CardContent className="pt-6 text-center py-12">
              <Brain className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Sector Insights Yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Click "Run Full Analysis" to activate the AI agent brain for each sector.
                Each agent will analyze its sector data and communicate with other sectors to find cross-sector opportunities.
              </p>
              <Button onClick={() => triggerMutation.mutate(selectedAuditId)} disabled={triggerMutation.isPending} data-testid="button-start-analysis">
                <Brain className="h-4 w-4 mr-2" />Start Sector Analysis
              </Button>
            </CardContent>
          </Card>
        )}

        {!selectedAuditId && (
          <Card className="border-dashed">
            <CardContent className="pt-6 text-center py-12">
              <Brain className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Select an Audit</h3>
              <p className="text-sm text-muted-foreground">
                Choose a completed audit above to view or generate AI-powered sector insights.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
