import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  LogOut, FileText, CheckCircle, XCircle, AlertTriangle, 
  Target, TrendingUp, Shield, Lightbulb, ChevronRight,
  BarChart3, Building2, Globe, Calendar, Zap, BrainCircuit,
  ArrowRight, Sparkles, ChevronDown
} from "lucide-react";
import { BlueprintRadar } from "@/components/blueprint-radar";

type ClientInfo = { id: number; name: string; company: string };

type AuditSummary = {
  id: number;
  targetUrl: string;
  overallScore: number | null;
  grade: string | null;
  platform: string | null;
  featuresChecked: number | null;
  featuresPassed: number | null;
  issuesCritical: number | null;
  issuesWarning: number | null;
  createdAt: string;
  finishedAt: string | null;
};

type SectorSummary = {
  sector: string;
  total: number;
  passed: number;
  failed: number;
  score: number;
};

type Finding = {
  id: number;
  sector: string;
  featureId: string;
  featureName: string;
  passed: boolean;
  score: number | null;
  maxScore: number | null;
  impact: string | null;
  tier: string | null;
  details: any;
  evidence: any;
  screenshotPath: string | null;
  fixGuidance: {
    definition: string | null;
    whyItMatters: string | null;
    typicalBenchmark: any;
    expectedImpact: any;
    bestTools: string[] | null;
  } | null;
  recommendation: string | null;
  timeToImplement: string | null;
  cost: string | null;
  priorityScore: number | null;
  priorityCategory: string | null;
};

export default function ClientPortal() {
  const { toast } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [selectedAuditId, setSelectedAuditId] = useState<number | null>(null);
  const [selectedSector, setSelectedSector] = useState<string | null>(null);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/client/session");
      const data = await res.json();
      if (data.authenticated && data.client) {
        setIsAuthenticated(true);
        setClient(data.client);
      }
    } catch (e) {
      console.error("Session check failed:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const res = await apiRequest("POST", "/api/client/login", credentials);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        setIsAuthenticated(true);
        setClient(data.client);
        toast({ title: "Welcome!", description: `Logged in as ${data.client.name}` });
      } else {
        toast({ title: "Login failed", description: data.error, variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Login failed", description: "Invalid credentials", variant: "destructive" });
    }
  });

  const handleLogout = async () => {
    await fetch("/api/client/logout", { method: "POST" });
    setIsAuthenticated(false);
    setClient(null);
    setSelectedAuditId(null);
    queryClient.clear();
  };

  const { data: auditsData } = useQuery<{ success: boolean; audits: AuditSummary[] }>({
    queryKey: ["/api/client/audits"],
    queryFn: async () => {
      const res = await fetch("/api/client/audits");
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: auditSummaryData } = useQuery({
    queryKey: ["/api/client/audits", selectedAuditId, "summary"],
    queryFn: async () => {
      const res = await fetch(`/api/client/audits/${selectedAuditId}/summary`);
      return res.json();
    },
    enabled: !!selectedAuditId,
  });

  const { data: findingsData } = useQuery({
    queryKey: ["/api/client/audits", selectedAuditId, "findings", selectedSector],
    queryFn: async () => {
      let url = `/api/client/audits/${selectedAuditId}/findings`;
      if (selectedSector) url += `?sector=${encodeURIComponent(selectedSector)}`;
      const res = await fetch(url);
      return res.json();
    },
    enabled: !!selectedAuditId,
  });

  const { data: brainInsightsData } = useQuery({
    queryKey: ["/api/client/audits", selectedAuditId, "brain-insights"],
    queryFn: async () => {
      const res = await fetch(`/api/client/audits/${selectedAuditId}/brain-insights`);
      return res.json();
    },
    enabled: !!selectedAuditId,
  });

  const [expandedInsightSector, setExpandedInsightSector] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Card className="w-[400px] shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Client Portal</CardTitle>
            <CardDescription>Access your audit results and recommendations</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); loginMutation.mutate(loginForm); }} className="space-y-4">
              <div>
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  data-testid="input-username"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  placeholder="Enter your username"
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="input-password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter your password"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loginMutation.isPending} data-testid="button-login">
                {loginMutation.isPending ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const audits: AuditSummary[] = auditsData?.audits || [];
  const auditSummary = auditSummaryData;
  const findings: Finding[] = findingsData?.findings || [];
  const sectorSummaries: SectorSummary[] = auditSummary?.sectorSummaries || [];

  const getGradeColor = (grade: string | null) => {
    if (!grade) return "bg-gray-500";
    if (grade.startsWith("A")) return "bg-green-500";
    if (grade.startsWith("B")) return "bg-blue-500";
    if (grade.startsWith("C")) return "bg-yellow-500";
    if (grade.startsWith("D")) return "bg-orange-500";
    return "bg-red-500";
  };

  const getImpactColor = (impact: string | null) => {
    switch (impact) {
      case "critical": return "bg-red-100 text-red-800";
      case "major": return "bg-orange-100 text-orange-800";
      case "moderate": return "bg-yellow-100 text-yellow-800";
      case "minor": return "bg-blue-100 text-blue-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <Target className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg">eComBlueprint Audit Portal</h1>
              <p className="text-sm text-muted-foreground">{client?.company}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Welcome, {client?.name}</span>
            <Button variant="outline" size="sm" onClick={handleLogout} data-testid="button-logout">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {!selectedAuditId ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Your Audits</h2>
              <p className="text-muted-foreground">Select an audit to view detailed results and recommendations</p>
            </div>
            
            {audits.length === 0 ? (
              <Card className="p-12 text-center">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold text-lg mb-2">No Completed Audits</h3>
                <p className="text-muted-foreground">Your audit results will appear here once completed.</p>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {audits.map((audit) => (
                  <Card 
                    key={audit.id} 
                    className="cursor-pointer hover:border-primary transition-colors"
                    onClick={() => setSelectedAuditId(audit.id)}
                    data-testid={`card-audit-${audit.id}`}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Globe className="h-4 w-4" />
                            <span className="truncate">{new URL(audit.targetUrl).hostname}</span>
                          </CardTitle>
                          <CardDescription className="text-xs mt-1">
                            {audit.finishedAt ? new Date(audit.finishedAt).toLocaleDateString() : "In progress"}
                          </CardDescription>
                        </div>
                        <Badge className={`${getGradeColor(audit.grade)} text-white text-lg px-3`}>
                          {audit.grade || "N/A"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Overall Score</span>
                          <span className="font-semibold">{audit.overallScore || 0}%</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                            style={{ width: `${audit.overallScore || 0}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-2">
                          <div className="text-center p-2 bg-green-50 rounded">
                            <div className="text-lg font-bold text-green-600">{audit.featuresPassed || 0}</div>
                            <div className="text-xs text-green-600">Passed</div>
                          </div>
                          <div className="text-center p-2 bg-red-50 rounded">
                            <div className="text-lg font-bold text-red-600">{audit.issuesCritical || 0}</div>
                            <div className="text-xs text-red-600">Critical Issues</div>
                          </div>
                        </div>
                        <Button variant="ghost" className="w-full mt-2" size="sm">
                          View Details <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => { setSelectedAuditId(null); setSelectedSector(null); }} data-testid="button-back">
                Back to Audits
              </Button>
            </div>

            {auditSummary && (
              <>
                <div className="grid gap-4 md:grid-cols-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-4">
                        <div className={`h-16 w-16 rounded-2xl flex items-center justify-center ${getGradeColor(auditSummary.audit.grade)}`}>
                          <span className="text-2xl font-bold text-white">{auditSummary.audit.grade || "N/A"}</span>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Overall Grade</p>
                          <p className="text-3xl font-bold">{auditSummary.audit.overallScore || 0}%</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="pt-6 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Passed</p>
                        <p className="text-2xl font-bold text-green-600">{auditSummary.summary.passed}</p>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="pt-6 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-red-100 flex items-center justify-center">
                        <XCircle className="h-6 w-6 text-red-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Failed</p>
                        <p className="text-2xl font-bold text-red-600">{auditSummary.summary.failed}</p>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="pt-6 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-orange-100 flex items-center justify-center">
                        <AlertTriangle className="h-6 w-6 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Critical Issues</p>
                        <p className="text-2xl font-bold text-orange-600">{auditSummary.summary.criticalIssues}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Tabs defaultValue="quick-wins" className="space-y-4">
                  <TabsList>
                    <TabsTrigger value="quick-wins" data-testid="tab-quick-wins">Quick Wins</TabsTrigger>
                    <TabsTrigger value="action-plan" data-testid="tab-action-plan">Action Plan</TabsTrigger>
                    <TabsTrigger value="sectors" data-testid="tab-sectors">Sector Breakdown</TabsTrigger>
                    <TabsTrigger value="findings" data-testid="tab-findings">All Findings</TabsTrigger>
                    <TabsTrigger value="recommendations" data-testid="tab-recommendations">Top Recommendations</TabsTrigger>
                    {brainInsightsData?.hasInsights && (
                      <TabsTrigger value="ai-insights" data-testid="tab-ai-insights" className="gap-1.5">
                        <BrainCircuit className="h-4 w-4" />
                        AI Insights
                      </TabsTrigger>
                    )}
                  </TabsList>
                  
                  <TabsContent value="quick-wins">
                    <div className="space-y-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Zap className="h-5 w-5 text-yellow-500" />
                            Quick Wins - Maximum Impact, Minimum Effort
                          </CardTitle>
                          <CardDescription>
                            These high-impact improvements can be implemented quickly at low cost. Start here for the fastest ROI.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[500px]">
                            <div className="space-y-3">
                              {findings
                                .filter(f => !f.passed && f.priorityCategory === 'quick_win')
                                .sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0))
                                .map((finding) => (
                                  <div 
                                    key={finding.id}
                                    className="p-4 border rounded-lg cursor-pointer hover:bg-yellow-50/50 transition-colors border-yellow-200 bg-yellow-50/30"
                                    onClick={() => setSelectedFinding(finding)}
                                    data-testid={`quick-win-${finding.id}`}
                                  >
                                    <div className="flex items-start justify-between gap-4">
                                      <div className="flex items-start gap-3 flex-1">
                                        <Zap className="h-5 w-5 text-yellow-500 mt-0.5 shrink-0" />
                                        <div className="flex-1 min-w-0">
                                          <p className="font-medium">{finding.featureName}</p>
                                          <p className="text-sm text-muted-foreground">{finding.sector}</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Badge className="bg-green-100 text-green-700">{finding.timeToImplement || 'days'}</Badge>
                                        <Badge className="bg-blue-100 text-blue-700">{finding.cost || 'low'} cost</Badge>
                                        {finding.impact && (
                                          <Badge className={getImpactColor(finding.impact)} variant="secondary">
                                            {finding.impact}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                    {finding.fixGuidance?.whyItMatters && (
                                      <p className="text-sm text-muted-foreground mt-2 ml-8 line-clamp-2">
                                        {finding.fixGuidance.whyItMatters}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              {findings.filter(f => !f.passed && f.priorityCategory === 'quick_win').length === 0 && (
                                <div className="text-center py-8 text-muted-foreground">
                                  No quick wins identified - all high-impact items are already implemented!
                                </div>
                              )}
                            </div>
                          </ScrollArea>
                        </CardContent>
                      </Card>
                      
                      <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-green-500" />
                              Should Do
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{findings.filter(f => !f.passed && f.priorityCategory === 'should_do').length}</p>
                            <p className="text-xs text-muted-foreground">Medium priority items</p>
                          </CardContent>
                        </Card>
                        
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2">
                              <Target className="h-4 w-4 text-purple-500" />
                              Strategic
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{findings.filter(f => !f.passed && f.priorityCategory === 'strategic').length}</p>
                            <p className="text-xs text-muted-foreground">Long-term investments</p>
                          </CardContent>
                        </Card>
                        
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2">
                              <FileText className="h-4 w-4 text-gray-500" />
                              Backlog
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{findings.filter(f => !f.passed && f.priorityCategory === 'backlog').length}</p>
                            <p className="text-xs text-muted-foreground">Lower priority items</p>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="action-plan">
                    <div className="space-y-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5 text-blue-500" />
                            Implementation Roadmap
                          </CardTitle>
                          <CardDescription>
                            A prioritized action plan organized by implementation timeline and business impact
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-8">
                            <div>
                              <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                                <div className="h-6 w-6 rounded-full bg-yellow-500 flex items-center justify-center text-white text-sm font-bold">1</div>
                                Phase 1: Quick Wins (1-2 weeks)
                              </h3>
                              <p className="text-sm text-muted-foreground mb-3">High-impact changes that can be implemented quickly</p>
                              <div className="space-y-2">
                                {findings
                                  .filter(f => !f.passed && f.priorityCategory === 'quick_win')
                                  .slice(0, 10)
                                  .map((finding) => (
                                    <div key={finding.id} className="flex items-center gap-3 p-2 bg-yellow-50 rounded border border-yellow-200">
                                      <Zap className="h-4 w-4 text-yellow-500 shrink-0" />
                                      <span className="flex-1">{finding.featureName}</span>
                                      <Badge variant="outline" className="text-xs">{finding.sector}</Badge>
                                    </div>
                                  ))}
                              </div>
                            </div>
                            
                            <div>
                              <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                                <div className="h-6 w-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-bold">2</div>
                                Phase 2: Should Do (2-4 weeks)
                              </h3>
                              <p className="text-sm text-muted-foreground mb-3">Important improvements with moderate implementation effort</p>
                              <div className="space-y-2">
                                {findings
                                  .filter(f => !f.passed && f.priorityCategory === 'should_do')
                                  .slice(0, 10)
                                  .map((finding) => (
                                    <div key={finding.id} className="flex items-center gap-3 p-2 bg-blue-50 rounded border border-blue-200">
                                      <CheckCircle className="h-4 w-4 text-blue-500 shrink-0" />
                                      <span className="flex-1">{finding.featureName}</span>
                                      <Badge variant="outline" className="text-xs">{finding.sector}</Badge>
                                    </div>
                                  ))}
                              </div>
                            </div>
                            
                            <div>
                              <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                                <div className="h-6 w-6 rounded-full bg-purple-500 flex items-center justify-center text-white text-sm font-bold">3</div>
                                Phase 3: Strategic (1-3 months)
                              </h3>
                              <p className="text-sm text-muted-foreground mb-3">Long-term investments requiring planning and resources</p>
                              <div className="space-y-2">
                                {findings
                                  .filter(f => !f.passed && f.priorityCategory === 'strategic')
                                  .slice(0, 10)
                                  .map((finding) => (
                                    <div key={finding.id} className="flex items-center gap-3 p-2 bg-purple-50 rounded border border-purple-200">
                                      <Target className="h-4 w-4 text-purple-500 shrink-0" />
                                      <span className="flex-1">{finding.featureName}</span>
                                      <Badge variant="outline" className="text-xs">{finding.sector}</Badge>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle>Implementation Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid gap-4 md:grid-cols-4">
                            <div className="text-center p-4 bg-yellow-50 rounded-lg">
                              <Zap className="h-6 w-6 text-yellow-500 mx-auto mb-2" />
                              <p className="text-2xl font-bold text-yellow-700">{findings.filter(f => !f.passed && f.priorityCategory === 'quick_win').length}</p>
                              <p className="text-sm text-yellow-600">Quick Wins</p>
                              <p className="text-xs text-muted-foreground mt-1">1-2 weeks</p>
                            </div>
                            <div className="text-center p-4 bg-blue-50 rounded-lg">
                              <CheckCircle className="h-6 w-6 text-blue-500 mx-auto mb-2" />
                              <p className="text-2xl font-bold text-blue-700">{findings.filter(f => !f.passed && f.priorityCategory === 'should_do').length}</p>
                              <p className="text-sm text-blue-600">Should Do</p>
                              <p className="text-xs text-muted-foreground mt-1">2-4 weeks</p>
                            </div>
                            <div className="text-center p-4 bg-purple-50 rounded-lg">
                              <Target className="h-6 w-6 text-purple-500 mx-auto mb-2" />
                              <p className="text-2xl font-bold text-purple-700">{findings.filter(f => !f.passed && f.priorityCategory === 'strategic').length}</p>
                              <p className="text-sm text-purple-600">Strategic</p>
                              <p className="text-xs text-muted-foreground mt-1">1-3 months</p>
                            </div>
                            <div className="text-center p-4 bg-gray-50 rounded-lg">
                              <FileText className="h-6 w-6 text-gray-500 mx-auto mb-2" />
                              <p className="text-2xl font-bold text-gray-700">{findings.filter(f => !f.passed && f.priorityCategory === 'backlog').length}</p>
                              <p className="text-sm text-gray-600">Backlog</p>
                              <p className="text-xs text-muted-foreground mt-1">Future</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="sectors">
                    <div className="grid gap-6 lg:grid-cols-2 mb-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Target className="h-5 w-5 text-primary" />
                            Sector Performance Radar
                          </CardTitle>
                          <CardDescription>
                            Visual overview of performance across all audit sectors
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <BlueprintRadar 
                            data={sectorSummaries.map(s => ({
                              name: s.sector.length > 15 ? s.sector.substring(0, 12) + '...' : s.sector,
                              score: s.score,
                              fullMark: 100
                            }))}
                            growthPercent={auditSummary?.audit.overallScore || 0}
                            compact={true}
                          />
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-green-500" />
                            Top Performing Sectors
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {sectorSummaries
                              .sort((a, b) => b.score - a.score)
                              .slice(0, 5)
                              .map((sector, index) => (
                                <div key={sector.sector} className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <span className="text-lg font-bold text-muted-foreground">{index + 1}</span>
                                    <span className="font-medium">{sector.sector}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-gradient-to-r from-green-500 to-emerald-400"
                                        style={{ width: `${sector.score}%` }}
                                      />
                                    </div>
                                    <span className="font-semibold text-sm w-10">{sector.score}%</span>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                    
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {sectorSummaries.map((sector) => (
                        <Card 
                          key={sector.sector} 
                          className="cursor-pointer hover:border-primary transition-colors"
                          onClick={() => setSelectedSector(sector.sector)}
                          data-testid={`card-sector-${sector.sector}`}
                        >
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base">{sector.sector}</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-2xl font-bold">{sector.score}%</span>
                                <Badge variant="outline">{sector.total} items</Badge>
                              </div>
                              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                                  style={{ width: `${sector.score}%` }}
                                />
                              </div>
                              <div className="flex gap-4 text-sm">
                                <span className="text-green-600">{sector.passed} passed</span>
                                <span className="text-red-600">{sector.failed} failed</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="findings">
                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle>
                            {selectedSector ? `${selectedSector} Findings` : "All Findings"}
                          </CardTitle>
                          {selectedSector && (
                            <Button variant="outline" size="sm" onClick={() => setSelectedSector(null)}>
                              Clear Filter
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <ScrollArea className="h-[600px]">
                          <div className="space-y-2">
                            {findings.map((finding) => (
                              <div 
                                key={finding.id}
                                className={`p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${
                                  finding.passed ? "border-green-200 bg-green-50/50" : "border-red-200 bg-red-50/50"
                                }`}
                                onClick={() => setSelectedFinding(finding)}
                                data-testid={`finding-${finding.id}`}
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex items-start gap-3 flex-1">
                                    {finding.passed ? (
                                      <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                                    ) : (
                                      <XCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium">{finding.featureName}</p>
                                      <p className="text-sm text-muted-foreground">{finding.sector}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {finding.impact && (
                                      <Badge className={getImpactColor(finding.impact)} variant="secondary">
                                        {finding.impact}
                                      </Badge>
                                    )}
                                    <Badge variant="outline">{finding.score || 0}/{finding.maxScore || 0}</Badge>
                                  </div>
                                </div>
                                {!finding.passed && finding.fixGuidance?.whyItMatters && (
                                  <p className="text-sm text-muted-foreground mt-2 ml-8 line-clamp-2">
                                    {finding.fixGuidance.whyItMatters}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="recommendations">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Lightbulb className="h-5 w-5 text-yellow-500" />
                          Top Recommendations
                        </CardTitle>
                        <CardDescription>Priority fixes that will have the biggest impact on your score</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {(auditSummary.topRecommendations || []).map((rec: any, idx: number) => (
                            <div key={idx} className="p-4 border rounded-lg">
                              <div className="flex items-start gap-3">
                                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                                  <span className="text-sm font-bold text-blue-600">{idx + 1}</span>
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-semibold">{rec.title}</h4>
                                  <p className="text-sm text-muted-foreground mt-1">{rec.description}</p>
                                  <div className="flex gap-2 mt-2">
                                    <Badge variant="outline">{rec.sector}</Badge>
                                    <Badge className={getImpactColor(rec.impact)} variant="secondary">{rec.impact}</Badge>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                          {(!auditSummary.topRecommendations || auditSummary.topRecommendations.length === 0) && (
                            <p className="text-center text-muted-foreground py-8">No recommendations available</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {brainInsightsData?.hasInsights && (
                    <TabsContent value="ai-insights">
                      {(() => {
                        const insights = brainInsightsData.data;
                        const priorityColors: Record<string, string> = {
                          high: "bg-red-100 text-red-800 border-red-200",
                          medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
                          low: "bg-green-100 text-green-800 border-green-200",
                        };
                        const priorityIcons: Record<string, typeof AlertTriangle> = {
                          high: AlertTriangle,
                          medium: Lightbulb,
                          low: CheckCircle,
                        };

                        return (
                          <div className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-4">
                              <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-white">
                                <CardContent className="pt-6">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-xl bg-purple-100 flex items-center justify-center">
                                      <BrainCircuit className="h-6 w-6 text-purple-600" />
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Features Reviewed</p>
                                      <p className="text-2xl font-bold text-purple-700" data-testid="text-client-reviewed">{insights.totalReviewed}</p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                              <Card className="border-red-200 bg-gradient-to-br from-red-50 to-white">
                                <CardContent className="pt-6">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-xl bg-red-100 flex items-center justify-center">
                                      <AlertTriangle className="h-6 w-6 text-red-600" />
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">High Priority</p>
                                      <p className="text-2xl font-bold text-red-700" data-testid="text-client-high">{insights.priorityBreakdown?.high || 0}</p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                              <Card className="border-yellow-200 bg-gradient-to-br from-yellow-50 to-white">
                                <CardContent className="pt-6">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-xl bg-yellow-100 flex items-center justify-center">
                                      <Lightbulb className="h-6 w-6 text-yellow-600" />
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Medium Priority</p>
                                      <p className="text-2xl font-bold text-yellow-700" data-testid="text-client-medium">{insights.priorityBreakdown?.medium || 0}</p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                              <Card className="border-green-200 bg-gradient-to-br from-green-50 to-white">
                                <CardContent className="pt-6">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center">
                                      <CheckCircle className="h-6 w-6 text-green-600" />
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Low Priority</p>
                                      <p className="text-2xl font-bold text-green-700" data-testid="text-client-low">{insights.priorityBreakdown?.low || 0}</p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            </div>

                            {insights.executiveSummary && (
                              <Card className="border-purple-200">
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2">
                                    <Sparkles className="h-5 w-5 text-purple-500" />
                                    Executive Summary
                                  </CardTitle>
                                  <CardDescription>AI-powered analysis of your audit findings</CardDescription>
                                </CardHeader>
                                <CardContent>
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="text-executive-summary">
                                    {insights.executiveSummary}
                                  </p>
                                </CardContent>
                              </Card>
                            )}

                            {insights.recommendations.high.length > 0 && (
                              <Card className="border-red-200">
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2">
                                    <AlertTriangle className="h-5 w-5 text-red-500" />
                                    High Priority — Immediate Action Required
                                  </CardTitle>
                                  <CardDescription>These issues directly impact revenue and should be addressed first</CardDescription>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-4">
                                    {insights.recommendations.high.map((rec: any, idx: number) => (
                                      <div key={idx} className="p-4 border border-red-200 rounded-lg bg-red-50/50" data-testid={`insight-high-${idx}`}>
                                        <div className="flex items-start gap-3">
                                          <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                                            <span className="text-sm font-bold text-red-600">{idx + 1}</span>
                                          </div>
                                          <div className="flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <h4 className="font-semibold">{rec.featureName}</h4>
                                              <Badge variant="outline" className="text-xs">{rec.sector}</Badge>
                                              <Badge className="bg-red-100 text-red-700 text-xs">High Priority</Badge>
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-2">{rec.recommendation}</p>
                                            {rec.implementation && (
                                              <div className="mt-3 p-3 bg-white rounded border border-red-100">
                                                <p className="text-xs font-semibold text-red-700 mb-1">How to implement:</p>
                                                <p className="text-sm">{rec.implementation}</p>
                                              </div>
                                            )}
                                            <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                              {rec.estimatedImpact && (
                                                <span className="flex items-center gap-1">
                                                  <TrendingUp className="h-3 w-3 text-green-500" /> {rec.estimatedImpact}
                                                </span>
                                              )}
                                              {rec.bestDataSource && (
                                                <span>Source: {rec.bestDataSource}</span>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {insights.recommendations.medium.length > 0 && (
                              <Card className="border-yellow-200">
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2">
                                    <Lightbulb className="h-5 w-5 text-yellow-500" />
                                    Medium Priority — Planned Improvements
                                  </CardTitle>
                                  <CardDescription>Important improvements with moderate implementation effort</CardDescription>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-3">
                                    {insights.recommendations.medium.map((rec: any, idx: number) => (
                                      <div key={idx} className="p-3 border border-yellow-200 rounded-lg bg-yellow-50/50" data-testid={`insight-medium-${idx}`}>
                                        <div className="flex items-start gap-3">
                                          <Lightbulb className="h-5 w-5 text-yellow-500 mt-0.5 shrink-0" />
                                          <div className="flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <h4 className="font-medium">{rec.featureName}</h4>
                                              <Badge variant="outline" className="text-xs">{rec.sector}</Badge>
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-1">{rec.recommendation}</p>
                                            {rec.implementation && (
                                              <p className="text-xs text-muted-foreground mt-1">
                                                <span className="font-medium">Implementation:</span> {rec.implementation}
                                              </p>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {insights.recommendations.low.length > 0 && (
                              <Card className="border-green-200">
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2">
                                    <CheckCircle className="h-5 w-5 text-green-500" />
                                    Low Priority — Future Enhancements
                                  </CardTitle>
                                  <CardDescription>Nice-to-have improvements for long-term optimization</CardDescription>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-2">
                                    {insights.recommendations.low.map((rec: any, idx: number) => (
                                      <div key={idx} className="p-2 border border-green-200 rounded bg-green-50/50 flex items-start gap-2" data-testid={`insight-low-${idx}`}>
                                        <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                                        <div className="flex-1">
                                          <span className="text-sm font-medium">{rec.featureName}</span>
                                          <span className="text-xs text-muted-foreground ml-2">{rec.sector}</span>
                                          <p className="text-xs text-muted-foreground mt-0.5">{rec.recommendation}</p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {insights.sectorAnalytics && insights.sectorAnalytics.length > 0 && (
                              <Card>
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2">
                                    <BarChart3 className="h-5 w-5 text-blue-500" />
                                    Sector-by-Sector Analytics
                                  </CardTitle>
                                  <CardDescription>Priority breakdown by business area — click to expand</CardDescription>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-2">
                                    {insights.sectorAnalytics.map((sector: any) => (
                                      <div key={sector.sector} className="border rounded-lg overflow-hidden">
                                        <div
                                          className="p-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                                          onClick={() => setExpandedInsightSector(
                                            expandedInsightSector === sector.sector ? null : sector.sector
                                          )}
                                          data-testid={`sector-analytics-${sector.sector}`}
                                        >
                                          <div className="flex items-center gap-3">
                                            <span className="font-medium">{sector.sector}</span>
                                            <div className="flex gap-1">
                                              {sector.highCount > 0 && (
                                                <Badge className="bg-red-100 text-red-700 text-xs">{sector.highCount} high</Badge>
                                              )}
                                              {sector.mediumCount > 0 && (
                                                <Badge className="bg-yellow-100 text-yellow-700 text-xs">{sector.mediumCount} med</Badge>
                                              )}
                                              {sector.lowCount > 0 && (
                                                <Badge className="bg-green-100 text-green-700 text-xs">{sector.lowCount} low</Badge>
                                              )}
                                            </div>
                                          </div>
                                          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expandedInsightSector === sector.sector ? "rotate-180" : ""}`} />
                                        </div>
                                        {expandedInsightSector === sector.sector && sector.topRecommendation && (
                                          <div className="p-3 border-t bg-gray-50 text-sm text-muted-foreground">
                                            <p className="font-medium text-foreground text-xs mb-1">Top recommendation:</p>
                                            {sector.topRecommendation}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            <div className="text-center text-xs text-muted-foreground py-2">
                              AI analysis powered by eComBlueprint Intelligence Engine
                              {insights.reviewedAt && (
                                <span> — Last reviewed: {new Date(insights.reviewedAt).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </TabsContent>
                  )}
                </Tabs>
              </>
            )}
          </div>
        )}
      </main>

      <Dialog open={!!selectedFinding} onOpenChange={(open) => !open && setSelectedFinding(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedFinding && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selectedFinding.passed ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  {selectedFinding.featureName}
                </DialogTitle>
                <DialogDescription>{selectedFinding.sector}</DialogDescription>
              </DialogHeader>
              
              <div className="space-y-6">
                <div className="flex gap-2">
                  <Badge variant={selectedFinding.passed ? "default" : "destructive"}>
                    {selectedFinding.passed ? "Passed" : "Failed"}
                  </Badge>
                  {selectedFinding.impact && (
                    <Badge className={getImpactColor(selectedFinding.impact)} variant="secondary">
                      {selectedFinding.impact} impact
                    </Badge>
                  )}
                  <Badge variant="outline">Score: {selectedFinding.score || 0}/{selectedFinding.maxScore || 0}</Badge>
                </div>

                {selectedFinding.fixGuidance && (
                  <div className="space-y-4">
                    {selectedFinding.fixGuidance.definition && (
                      <div>
                        <h4 className="font-semibold text-sm text-muted-foreground mb-1">What is this?</h4>
                        <p className="text-sm">{selectedFinding.fixGuidance.definition}</p>
                      </div>
                    )}
                    
                    {selectedFinding.fixGuidance.whyItMatters && (
                      <div>
                        <h4 className="font-semibold text-sm text-muted-foreground mb-1">Why it matters</h4>
                        <p className="text-sm">{selectedFinding.fixGuidance.whyItMatters}</p>
                      </div>
                    )}
                    
                    {selectedFinding.fixGuidance.expectedImpact && (
                      <div>
                        <h4 className="font-semibold text-sm text-muted-foreground mb-1">Expected Impact</h4>
                        <div className="text-sm space-y-1">
                          {Object.entries(selectedFinding.fixGuidance.expectedImpact).map(([key, value]) => (
                            <div key={key} className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4 text-green-500" />
                              <span className="capitalize">{key.replace(/_/g, " ")}:</span>
                              <span className="font-medium">{String(value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {selectedFinding.fixGuidance.bestTools && selectedFinding.fixGuidance.bestTools.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-sm text-muted-foreground mb-1">Recommended Tools</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedFinding.fixGuidance.bestTools.map((tool, i) => (
                            <Badge key={i} variant="outline">{tool}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedFinding.recommendation && (
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-800 mb-1">How to Fix</h4>
                    <p className="text-sm text-blue-700">{selectedFinding.recommendation}</p>
                  </div>
                )}

                {selectedFinding.evidence && (
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-2">Evidence</h4>
                    <pre className="text-xs bg-gray-100 p-3 rounded overflow-x-auto">
                      {typeof selectedFinding.evidence === "string" 
                        ? selectedFinding.evidence 
                        : JSON.stringify(selectedFinding.evidence, null, 2)}
                    </pre>
                  </div>
                )}

                {selectedFinding.screenshotPath && (
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-2">Screenshot</h4>
                    <img 
                      src={`/api/client/screenshots/${encodeURIComponent(selectedFinding.screenshotPath)}`}
                      alt="Finding screenshot"
                      className="rounded-lg border max-h-96 w-auto"
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
