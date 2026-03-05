import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Upload,
  FileSearch,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  Trash2,
  RefreshCw,
  BarChart3,
  Shield,
  Eye,
  Target,
  Globe,
  Link2,
} from "lucide-react";

interface ClientOption {
  id: number;
  name: string;
  company: string;
}

interface CompetitiveAudit {
  id: number;
  clientId: number | null;
  clientName: string;
  targetUrl: string;
  sourceCompany: string;
  originalFileName: string;
  status: string;
  statusMessage: string;
  extractedClaims: any[];
  ourFindings: any[];
  comparisonResults: any[];
  summary: any;
  totalClaims: number;
  claimsVerified: number;
  claimsDisputed: number;
  claimsMissed: number;
  costUsd: string;
  createdAt: string;
  completedAt: string;
}

const verdictColors: Record<string, string> = {
  verified: "bg-green-500/20 text-green-400 border-green-500/30",
  disputed: "bg-red-500/20 text-red-400 border-red-500/30",
  partially_true: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  not_assessed: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

const verdictLabels: Record<string, string> = {
  verified: "Verified",
  disputed: "Disputed",
  partially_true: "Partially True",
  not_assessed: "Not Assessed",
};

const actionColors: Record<string, string> = {
  implement: "bg-green-500/20 text-green-400",
  skip: "bg-red-500/20 text-red-400",
  modify: "bg-blue-500/20 text-blue-400",
};

const severityColors: Record<string, string> = {
  critical: "bg-red-500/20 text-red-400",
  warning: "bg-orange-500/20 text-orange-400",
  info: "bg-blue-500/20 text-blue-400",
  positive: "bg-green-500/20 text-green-400",
};

const statusColors: Record<string, string> = {
  pending: "bg-gray-500/20 text-gray-400",
  extracting: "bg-blue-500/20 text-blue-400",
  scanning: "bg-purple-500/20 text-purple-400",
  analyzing: "bg-amber-500/20 text-amber-400",
  completed: "bg-green-500/20 text-green-400",
  failed: "bg-red-500/20 text-red-400",
};

function UploadForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [clientName, setClientName] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [sourceCompany, setSourceCompany] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);

  const { data: clientsData } = useQuery<{ clients?: ClientOption[] }>({
    queryKey: ["/api/admin/clients"],
    queryFn: async () => {
      const res = await fetch("/api/admin/clients", { credentials: "include" });
      if (!res.ok) return { clients: [] };
      return res.json();
    },
  });
  const clients = clientsData?.clients || (Array.isArray(clientsData) ? clientsData as unknown as ClientOption[] : []);

  const handleClientSelect = (value: string) => {
    setSelectedClientId(value);
    if (value && value !== "none") {
      const client = clients.find((c: ClientOption) => c.id === parseInt(value));
      if (client) {
        setClientName(client.name || client.company);
      }
    }
  };

  const submit = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("clientName", clientName);
      formData.append("targetUrl", targetUrl);
      formData.append("sourceCompany", sourceCompany);
      if (selectedClientId && selectedClientId !== "none") {
        formData.append("clientId", selectedClientId);
      }
      if (file) formData.append("file", file);

      const res = await fetch("/api/admin/competitive-audits", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Upload failed" }));
        throw new Error(err.error || "Upload failed");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/competitive-audits"] });
      onClose();
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5" />
          Upload External Audit for Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Link to Existing Client (Optional)</Label>
            <Select value={selectedClientId} onValueChange={handleClientSelect}>
              <SelectTrigger data-testid="select-ca-client">
                <SelectValue placeholder="Select a client for Shopify/GA4 data..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No client — external scan only</SelectItem>
                {clients.map((c: ClientOption) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    <span className="flex items-center gap-2">
                      <Link2 className="w-3 h-3" />
                      {c.name} — {c.company}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              {selectedClientId && selectedClientId !== "none"
                ? "Shopify API + GA4 data will be included in the cross-check"
                : "Only Lighthouse, BuiltWith & Crawler will be used"}
            </p>
          </div>
          <div>
            <Label>Website URL to Verify</Label>
            <Input
              placeholder="e.g., https://www.levi.co.za"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              data-testid="input-ca-target-url"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Client Name</Label>
            <Input
              placeholder="e.g., Levi's South Africa"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              data-testid="input-ca-client-name"
            />
          </div>
          <div>
            <Label>Audit Source Company</Label>
            <Input
              placeholder="e.g., CompetitorAudit Co."
              value={sourceCompany}
              onChange={(e) => setSourceCompany(e.target.value)}
              data-testid="input-ca-source-company"
            />
          </div>
        </div>
        <div>
          <Label>Upload Audit PDF</Label>
          <Input
            type="file"
            accept=".pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="cursor-pointer"
            data-testid="input-ca-file"
          />
          {file && <p className="text-xs text-muted-foreground mt-1">{file.name} ({(file.size / 1024).toFixed(0)} KB)</p>}
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => submit.mutate()}
            disabled={!clientName || !targetUrl || !sourceCompany || !file || submit.isPending}
            data-testid="btn-ca-submit"
          >
            {submit.isPending ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading & Analyzing...</>
            ) : (
              <><FileSearch className="w-4 h-4 mr-2" /> Analyze Audit</>
            )}
          </Button>
          <Button variant="outline" onClick={onClose} data-testid="btn-ca-cancel">Cancel</Button>
        </div>
        {submit.isError && (
          <p className="text-sm text-red-400">Error: {(submit.error as Error)?.message}</p>
        )}
      </CardContent>
    </Card>
  );
}

function AuditDetail({ audit, onBack }: { audit: CompetitiveAudit; onBack: () => void }) {
  const queryClient = useQueryClient();

  const { data: detail, isLoading } = useQuery({
    queryKey: [`/api/admin/competitive-audits/${audit.id}`],
    queryFn: async () => {
      const res = await fetch(`/api/admin/competitive-audits/${audit.id}`, { credentials: "include" });
      const data = await res.json();
      return data.audit as CompetitiveAudit;
    },
    refetchInterval: audit.status !== "completed" && audit.status !== "failed" ? 3000 : false,
  });

  const reanalyze = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/competitive-audits/${audit.id}/reanalyze`, {
        method: "POST",
        credentials: "include",
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/admin/competitive-audits/${audit.id}`] });
    },
  });

  const a = detail || audit;
  const summary = a.summary;
  const comparisons = a.comparisonResults || [];
  const claims = a.extractedClaims || [];

  if (isLoading && !detail) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} data-testid="btn-ca-back">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to List
        </Button>
        <div className="flex items-center gap-2">
          <Badge className={statusColors[a.status] || statusColors.pending}>{a.status}</Badge>
          {a.status === "completed" && (
            <Button variant="outline" size="sm" onClick={() => reanalyze.mutate()} disabled={reanalyze.isPending} data-testid="btn-ca-reanalyze">
              <RefreshCw className="w-4 h-4 mr-1" /> Re-analyze
            </Button>
          )}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold">{a.clientName}</h2>
        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
          <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> {a.targetUrl}</span>
          <span>Audit by: {a.sourceCompany}</span>
          {a.clientId && <span className="flex items-center gap-1"><Link2 className="w-3 h-3 text-primary" /> Linked client (Shopify + GA4 enabled)</span>}
          {a.originalFileName && <span>File: {a.originalFileName}</span>}
          {a.costUsd && <span>Cost: ${parseFloat(a.costUsd).toFixed(4)}</span>}
        </div>
      </div>

      {a.status !== "completed" && a.status !== "failed" && (
        <Card className="border-blue-500/20 bg-blue-500/5">
          <CardContent className="p-4 flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
            <div>
              <p className="text-sm font-medium">{a.statusMessage || "Processing..."}</p>
              <p className="text-xs text-muted-foreground">This may take a few minutes depending on the PDF size and website complexity.</p>
            </div>
          </CardContent>
        </Card>
      )}

      {a.status === "failed" && (
        <Card className="border-red-500/20 bg-red-500/5">
          <CardContent className="p-4">
            <p className="text-sm text-red-400">{a.statusMessage || "Analysis failed"}</p>
          </CardContent>
        </Card>
      )}

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Total Claims</p>
              <p className="text-2xl font-bold" data-testid="text-ca-total">{summary.totalClaims}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Verified</p>
              <p className="text-2xl font-bold text-green-400" data-testid="text-ca-verified">{summary.verified}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-500/20">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Disputed</p>
              <p className="text-2xl font-bold text-red-400" data-testid="text-ca-disputed">{summary.disputed}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-yellow-500/10 to-amber-500/10 border-yellow-500/20">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Partially True</p>
              <p className="text-2xl font-bold text-yellow-400" data-testid="text-ca-partial">{summary.partiallyTrue}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-500/20">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Accuracy</p>
              <p className="text-2xl font-bold" data-testid="text-ca-accuracy">{summary.overallAccuracy}%</p>
            </CardContent>
          </Card>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-green-500/5 border-green-500/20">
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">Implement</p>
              <p className="text-lg font-bold text-green-400">{summary.implementRecommended}</p>
            </CardContent>
          </Card>
          <Card className="bg-red-500/5 border-red-500/20">
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">Skip</p>
              <p className="text-lg font-bold text-red-400">{summary.skipRecommended}</p>
            </CardContent>
          </Card>
          <Card className="bg-blue-500/5 border-blue-500/20">
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">Modify</p>
              <p className="text-lg font-bold text-blue-400">{summary.modifyRecommended}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {a.ourFindings && a.ourFindings.length > 0 && (
        <Card className="bg-card/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-2 font-medium">Data Sources Used</p>
            <div className="flex flex-wrap gap-2">
              {(() => {
                const sources = new Set((a.ourFindings as any[]).map(f => f.source));
                const sourceLabels: Record<string, { label: string; color: string }> = {
                  shopify: { label: "Shopify Admin API", color: "bg-green-500/20 text-green-400 border-green-500/30" },
                  ga4: { label: "Google Analytics 4", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
                  lighthouse: { label: "Lighthouse", color: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
                  builtwith: { label: "BuiltWith", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
                  crawler: { label: "Frontend Crawler", color: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
                };
                return Array.from(sources).map(s => {
                  const info = sourceLabels[s] || { label: s, color: "bg-gray-500/20 text-gray-400" };
                  const count = (a.ourFindings as any[]).filter(f => f.source === s).length;
                  return <Badge key={s} className={info.color}>{info.label} ({count} findings)</Badge>;
                });
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      {a.status === "completed" && (
        <Tabs defaultValue="comparison" className="w-full">
          <TabsList className="bg-card/50">
            <TabsTrigger value="comparison" data-testid="tab-ca-comparison">Comparison</TabsTrigger>
            <TabsTrigger value="claims" data-testid="tab-ca-claims">Extracted Claims ({claims.length})</TabsTrigger>
            <TabsTrigger value="findings" data-testid="tab-ca-findings">Our Findings ({(a.ourFindings || []).length})</TabsTrigger>
            <TabsTrigger value="summary" data-testid="tab-ca-summary">Executive Summary</TabsTrigger>
          </TabsList>

          <TabsContent value="comparison" className="space-y-3">
            {comparisons.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No comparison results available.</p>
            ) : (
              comparisons.map((c: any, idx: number) => (
                <Card key={idx} className={`border-l-4 ${
                  c.verdict === "verified" ? "border-l-green-500" :
                  c.verdict === "disputed" ? "border-l-red-500" :
                  c.verdict === "partially_true" ? "border-l-yellow-500" :
                  "border-l-gray-500"
                }`} data-testid={`comparison-${idx}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <Badge className={verdictColors[c.verdict] || verdictColors.not_assessed}>
                            {c.verdict === "verified" && <CheckCircle className="w-3 h-3 mr-1" />}
                            {c.verdict === "disputed" && <XCircle className="w-3 h-3 mr-1" />}
                            {c.verdict === "partially_true" && <AlertTriangle className="w-3 h-3 mr-1" />}
                            {verdictLabels[c.verdict] || c.verdict}
                          </Badge>
                          <Badge className={actionColors[c.action] || actionColors.implement}>
                            {c.action === "implement" && <Target className="w-3 h-3 mr-1" />}
                            {c.action === "skip" && <XCircle className="w-3 h-3 mr-1" />}
                            {c.action === "modify" && <RefreshCw className="w-3 h-3 mr-1" />}
                            {c.action}
                          </Badge>
                          <Badge variant="outline" className="text-xs">{c.category}</Badge>
                          <Badge variant="outline" className="text-xs">{c.priority} priority</Badge>
                          <span className="text-xs text-muted-foreground">{c.confidence}% confident</span>
                        </div>
                        <p className="text-sm font-medium mb-2">{c.claim}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="p-2 rounded bg-card/50 text-xs">
                            <p className="font-medium text-purple-400 mb-1 flex items-center gap-1">
                              <Eye className="w-3 h-3" /> Our Evidence
                            </p>
                            <p className="text-muted-foreground">{c.ourEvidence}</p>
                          </div>
                          <div className="p-2 rounded bg-card/50 text-xs">
                            <p className="font-medium text-blue-400 mb-1 flex items-center gap-1">
                              <Shield className="w-3 h-3" /> Reasoning
                            </p>
                            <p className="text-muted-foreground">{c.reasoning}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="claims" className="space-y-2">
            {claims.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No claims extracted.</p>
            ) : (
              claims.map((c: any, idx: number) => (
                <div key={idx} className="p-3 rounded-lg border border-white/10 bg-card/30 text-sm" data-testid={`claim-${idx}`}>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <Badge className={severityColors[c.severity] || severityColors.info}>{c.severity}</Badge>
                    <Badge variant="outline" className="text-xs">{c.category}</Badge>
                    <span className="text-xs text-muted-foreground">Page {c.pageNumber}</span>
                  </div>
                  <p className="mb-1">{c.claim}</p>
                  {c.recommendation && (
                    <p className="text-xs text-muted-foreground">
                      <span className="text-blue-400">Rec:</span> {c.recommendation}
                    </p>
                  )}
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="findings" className="space-y-2">
            {(!a.ourFindings || a.ourFindings.length === 0) ? (
              <p className="text-center text-muted-foreground py-8">No findings from our scan.</p>
            ) : (
              (() => {
                const grouped: Record<string, any[]> = {};
                for (const f of a.ourFindings as any[]) {
                  const src = f.source || "unknown";
                  if (!grouped[src]) grouped[src] = [];
                  grouped[src].push(f);
                }
                const sourceOrder = ["shopify", "ga4", "lighthouse", "builtwith", "crawler"];
                const sortedKeys = Object.keys(grouped).sort((a, b) => {
                  const ai = sourceOrder.indexOf(a);
                  const bi = sourceOrder.indexOf(b);
                  return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
                });
                return sortedKeys.map(src => (
                  <div key={src} className="space-y-2">
                    <h4 className="text-sm font-semibold capitalize flex items-center gap-2 mt-3">
                      <Badge variant="outline" className="text-xs">{src === "ga4" ? "GA4" : src.charAt(0).toUpperCase() + src.slice(1)}</Badge>
                      <span className="text-muted-foreground text-xs">{grouped[src].length} findings</span>
                    </h4>
                    {grouped[src].map((f: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-lg border border-white/10 bg-card/30 text-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">{f.category}</Badge>
                          <span className="font-medium">{f.metric}</span>
                        </div>
                        <p className="text-muted-foreground text-xs">{f.details}</p>
                      </div>
                    ))}
                  </div>
                ));
              })()
            )}
          </TabsContent>

          <TabsContent value="summary">
            {summary?.executiveSummary ? (
              <Card>
                <CardContent className="p-6">
                  <div className="prose prose-invert max-w-none">
                    {summary.executiveSummary.split("\n").map((p: string, i: number) => (
                      <p key={i} className="text-sm text-muted-foreground mb-3">{p}</p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <p className="text-center text-muted-foreground py-8">No executive summary available.</p>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

export default function CompetitiveAuditPanel() {
  const queryClient = useQueryClient();
  const [showUpload, setShowUpload] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<CompetitiveAudit | null>(null);

  const { data: auditsData, isLoading } = useQuery({
    queryKey: ["/api/admin/competitive-audits"],
    queryFn: async () => {
      const res = await fetch("/api/admin/competitive-audits", { credentials: "include" });
      const data = await res.json();
      return data.audits as CompetitiveAudit[];
    },
    refetchInterval: 5000,
  });

  const deleteAudit = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/competitive-audits/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/competitive-audits"] });
      setSelectedAudit(null);
    },
  });

  const audits = auditsData || [];

  if (selectedAudit) {
    return <AuditDetail audit={selectedAudit} onBack={() => setSelectedAudit(null)} />;
  }

  return (
    <div className="space-y-6" data-testid="competitive-audit-panel">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Competitive Audit Analyzer</h3>
          <p className="text-sm text-muted-foreground">
            Upload a third-party audit report, and we'll verify each claim against the actual website using our technology.
          </p>
        </div>
        <Button onClick={() => setShowUpload(!showUpload)} data-testid="btn-ca-new">
          <Upload className="w-4 h-4 mr-2" /> New Analysis
        </Button>
      </div>

      {showUpload && <UploadForm onClose={() => setShowUpload(false)} />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Analysis History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : audits.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileSearch className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No competitive audits yet.</p>
              <p className="text-xs">Upload an external audit PDF to get started.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {audits.map((audit) => (
                <div
                  key={audit.id}
                  className="p-4 rounded-lg border border-white/10 bg-card/30 hover:bg-card/50 transition-colors cursor-pointer flex items-center justify-between"
                  onClick={() => setSelectedAudit(audit)}
                  data-testid={`ca-row-${audit.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-medium">{audit.clientName}</span>
                      <Badge className={statusColors[audit.status] || statusColors.pending}>{audit.status}</Badge>
                      <span className="text-xs text-muted-foreground">{audit.sourceCompany}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{audit.targetUrl}</span>
                      {audit.totalClaims > 0 && <span>{audit.totalClaims} claims</span>}
                      {audit.claimsVerified > 0 && <span className="text-green-400">{audit.claimsVerified} verified</span>}
                      {audit.claimsDisputed > 0 && <span className="text-red-400">{audit.claimsDisputed} disputed</span>}
                      <span>{new Date(audit.createdAt).toLocaleDateString()}</span>
                    </div>
                    {audit.status !== "completed" && audit.status !== "failed" && audit.statusMessage && (
                      <p className="text-xs text-blue-400 mt-1 flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" /> {audit.statusMessage}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:text-red-300 shrink-0"
                    onClick={(e) => { e.stopPropagation(); deleteAudit.mutate(audit.id); }}
                    data-testid={`btn-ca-delete-${audit.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
