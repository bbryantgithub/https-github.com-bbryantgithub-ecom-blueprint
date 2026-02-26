import React, { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertTriangle, ArrowLeft, CheckCircle, Eye, Flag, FlaskConical, Globe, Play, Plus,
  RefreshCw, RotateCcw, XCircle, Zap, Loader2
} from "lucide-react";

function TestValidatorPanel() {
  const queryClient = useQueryClient();
  const [selectedRun, setSelectedRun] = useState<ValidationRun | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSitesOpen, setIsSitesOpen] = useState(false);
  const [selectedSiteIds, setSelectedSiteIds] = useState<number[]>([]);
  const [filterExecution, setFilterExecution] = useState<string>("all");
  const [filterAccuracy, setFilterAccuracy] = useState<string>("all");
  const [filterSector, setFilterSector] = useState<string>("all");
  const [detailResult, setDetailResult] = useState<ValidationRunResult | null>(null);
  const [newSiteName, setNewSiteName] = useState("");
  const [newSiteUrl, setNewSiteUrl] = useState("");
  const [newSitePlatform, setNewSitePlatform] = useState("unknown");

  const hasRunningRun = selectedRun?.status === "running";

  const { data: sitesData } = useQuery({
    queryKey: ["/api/admin/test-sites"],
    queryFn: async () => {
      const res = await fetch("/api/admin/test-sites");
      const data = await res.json();
      return data.sites as TestTargetSite[];
    },
  });

  const createSiteMutation = useMutation({
    mutationFn: async ({ name, url, platform }: { name: string; url: string; platform: string }) => {
      const res = await fetch("/api/admin/test-sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url, platform }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to create site");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/test-sites"] });
      setNewSiteName("");
      setNewSiteUrl("");
      setNewSitePlatform("unknown");
    },
  });

  const deleteSiteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/test-sites/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to delete site");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/test-sites"] });
    },
  });

  const deleteRunMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/validation-runs/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to delete run");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation-runs"] });
      if (selectedRun) setSelectedRun(null);
    },
  });
  
  const { data: runsData, isLoading: runsLoading } = useQuery({
    queryKey: ["/api/admin/validation-runs"],
    queryFn: async () => {
      const res = await fetch("/api/admin/validation-runs");
      const data = await res.json();
      return data.runs as ValidationRun[];
    },
    refetchInterval: hasRunningRun ? 2000 : false,
  });

  const { data: resultsData, isLoading: resultsLoading } = useQuery({
    queryKey: ["/api/admin/validation-runs", selectedRun?.id, "results"],
    queryFn: async () => {
      if (!selectedRun) return [];
      const res = await fetch(`/api/admin/validation-runs/${selectedRun.id}/results`);
      const data = await res.json();
      return data.results as ValidationRunResult[];
    },
    enabled: !!selectedRun,
    refetchInterval: hasRunningRun ? 2000 : false,
  });
  
  useEffect(() => {
    if (runsData && selectedRun) {
      const updatedRun = runsData.find(r => r.id === selectedRun.id);
      if (updatedRun && updatedRun.status !== selectedRun.status) {
        setSelectedRun(updatedRun);
      }
    }
  }, [runsData, selectedRun]);

  const createRunMutation = useMutation({
    mutationFn: async ({ siteIds, mode }: { siteIds: number[]; mode: string }) => {
      const res = await fetch("/api/admin/validation-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteIds, mode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to create run");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation-runs"] });
      setIsCreateOpen(false);
      setSelectedSiteIds([]);
      setSelectedRun(data.run);
    },
  });

  const executeRunMutation = useMutation({
    mutationFn: async (runId: number) => {
      const res = await fetch(`/api/admin/validation-runs/${runId}/execute`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to execute run");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation-runs"] });
    },
  });

  const retryRunMutation = useMutation({
    mutationFn: async (runId: number) => {
      const res = await fetch(`/api/admin/validation-runs/${runId}/retry`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to retry run");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation-runs"] });
      setSelectedRun(data.run);
    },
  });

  const updateResultMutation = useMutation({
    mutationFn: async ({ runId, resultId, accuracyFlag, refinementNotes }: { 
      runId: number; resultId: number; accuracyFlag?: string; refinementNotes?: string 
    }) => {
      const res = await fetch(`/api/admin/validation-runs/${runId}/results/${resultId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accuracyFlag, refinementNotes }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to update result");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation-runs", selectedRun?.id, "results"] });
    },
  });

  const retestMutation = useMutation({
    mutationFn: async ({ runId, resultId }: { runId: number; resultId: number }) => {
      const res = await fetch(`/api/admin/validation-runs/${runId}/results/${resultId}/retest`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to mark for retest");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation-runs", selectedRun?.id, "results"] });
    },
  });

  const flagIssueMutation = useMutation({
    mutationFn: async (result: ValidationRunResult) => {
      const issueType = result.testPassed === 0 ? "false_negative" : 
                        result.testPassed === 1 ? "false_positive" : "inaccurate";
      const res = await fetch("/api/admin/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          featureId: result.featureId,
          targetUrl: selectedRun?.targetUrl,
          issueType,
          description: `Validation run #${selectedRun?.id}: ${result.featureName || result.featureId} - Execution: ${result.executionStatus}, Result: ${result.resultStatus}`,
          expectedResult: "Accurate detection with evidence",
          actualResult: `Passed: ${result.testPassed}, Evidence: ${result.evidenceStatus}`,
          priority: "medium",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to flag issue");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/issues"] });
      updateResultMutation.mutate({ 
        runId: selectedRun!.id, 
        resultId: flagIssueMutation.variables?.id || 0, 
        accuracyFlag: "needs_fix" 
      });
    },
  });

  const executionStatusColors: Record<string, string> = {
    pending: "bg-zinc-500/20 text-zinc-400",
    running: "bg-blue-500/20 text-blue-400",
    success: "bg-green-500/20 text-green-400",
    error: "bg-red-500/20 text-red-400",
    timeout: "bg-orange-500/20 text-orange-400",
    skipped: "bg-zinc-500/20 text-zinc-400",
  };

  const accuracyColors: Record<string, string> = {
    unknown: "bg-zinc-500/20 text-zinc-400",
    validated: "bg-green-500/20 text-green-400",
    needs_fix: "bg-red-500/20 text-red-400",
    investigating: "bg-yellow-500/20 text-yellow-400",
  };

  const filteredResults = (resultsData || []).filter(r => {
    if (filterExecution !== "all" && r.executionStatus !== filterExecution) return false;
    if (filterAccuracy !== "all" && r.accuracyFlag !== filterAccuracy) return false;
    if (filterSector !== "all" && r.sectorName !== filterSector) return false;
    return true;
  });

  const sectors = Array.from(new Set((resultsData || []).map(r => r.sectorName).filter(Boolean)));

  const stats = {
    total: resultsData?.length || 0,
    executed: resultsData?.filter(r => r.executionStatus === "success" || r.executionStatus === "error").length || 0,
    successful: resultsData?.filter(r => r.executionStatus === "success").length || 0,
    withEvidence: resultsData?.filter(r => r.evidenceStatus === "captured" || r.evidenceStatus === "partial").length || 0,
    validated: resultsData?.filter(r => r.accuracyFlag === "validated").length || 0,
    needsFix: resultsData?.filter(r => r.accuracyFlag === "needs_fix").length || 0,
  };

  if (selectedRun) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setSelectedRun(null)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Runs
          </Button>
          <div className="flex gap-2">
            {selectedRun.status === "pending" && (
              <Button 
                onClick={() => executeRunMutation.mutate(selectedRun.id)}
                disabled={executeRunMutation.isPending}
                className="bg-primary"
              >
                {executeRunMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 mr-2" />
                )}
                Execute Validation Run
              </Button>
            )}
            {selectedRun.status === "failed" && (
              <Button 
                onClick={() => retryRunMutation.mutate(selectedRun.id)}
                disabled={retryRunMutation.isPending}
                className="bg-orange-600 hover:bg-orange-700"
              >
                {retryRunMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4 mr-2" />
                )}
                Retry Run
              </Button>
            )}
            <Button variant="outline" onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/admin/validation-runs", selectedRun.id, "results"] })}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Running Scan Progress Banner */}
        {selectedRun.status === "running" && (
          <Card className="border-blue-500/50 bg-gradient-to-r from-blue-500/10 to-primary/10 overflow-hidden">
            <CardContent className="py-4">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-4 border-blue-500/30 border-t-blue-500 animate-spin" />
                  <Zap className="w-5 h-5 text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg font-bold text-blue-400">Validation Scan Running</span>
                    <Badge className="bg-blue-500/20 text-blue-300 animate-pulse">Live</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Scanning {selectedRun.targetUrl} - Testing all 522 features with evidence capture
                  </p>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-blue-400">
                      {selectedRun.featuresCompleted || 0} / {selectedRun.totalFeatures} features tested
                    </span>
                    <span className="text-muted-foreground">|</span>
                    <span className="text-green-400">{selectedRun.featuresSuccessful || 0} successful</span>
                    <span className="text-muted-foreground">|</span>
                    <span className="text-yellow-400">{selectedRun.featuresWithEvidence || 0} with evidence</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-400">
                    {selectedRun.totalFeatures > 0 
                      ? Math.round(((selectedRun.featuresCompleted || 0) / selectedRun.totalFeatures) * 100) 
                      : 0}%
                  </div>
                  <div className="text-xs text-muted-foreground">Progress</div>
                </div>
              </div>
              {/* Animated progress bar */}
              <div className="mt-4 h-2 bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-primary transition-all duration-500 relative"
                  style={{ 
                    width: `${selectedRun.totalFeatures > 0 
                      ? ((selectedRun.featuresCompleted || 0) / selectedRun.totalFeatures) * 100 
                      : 0}%` 
                  }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-pulse" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-6 gap-4">
          <Card className="border-white/10 bg-card/50">
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-xs text-muted-foreground">Total Tests</div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-card/50">
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-blue-400">{stats.executed}</div>
              <div className="text-xs text-muted-foreground">Executed</div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-card/50">
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-green-400">{stats.successful}</div>
              <div className="text-xs text-muted-foreground">Successful</div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-card/50">
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-purple-400">{stats.withEvidence}</div>
              <div className="text-xs text-muted-foreground">With Evidence</div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-card/50">
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-emerald-400">{stats.validated}</div>
              <div className="text-xs text-muted-foreground">Validated</div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-card/50">
            <CardContent className="pt-4 text-center">
              <div className="text-2xl font-bold text-red-400">{stats.needsFix}</div>
              <div className="text-xs text-muted-foreground">Needs Fix</div>
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-4 items-center">
          <Select value={filterExecution} onValueChange={setFilterExecution}>
            <SelectTrigger className="w-[180px] bg-card/50 border-white/10">
              <SelectValue placeholder="Execution Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Execution</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="error">Error</SelectItem>
              <SelectItem value="timeout">Timeout</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterAccuracy} onValueChange={setFilterAccuracy}>
            <SelectTrigger className="w-[180px] bg-card/50 border-white/10">
              <SelectValue placeholder="Accuracy Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accuracy</SelectItem>
              <SelectItem value="unknown">Unknown</SelectItem>
              <SelectItem value="validated">Validated</SelectItem>
              <SelectItem value="needs_fix">Needs Fix</SelectItem>
              <SelectItem value="investigating">Investigating</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterSector} onValueChange={setFilterSector}>
            <SelectTrigger className="w-[200px] bg-card/50 border-white/10">
              <SelectValue placeholder="Sector" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sectors</SelectItem>
              {sectors.map(s => (
                <SelectItem key={s} value={s || "unknown"}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="text-sm text-muted-foreground ml-auto">
            Showing {filteredResults.length} of {resultsData?.length || 0} results
          </div>
        </div>

        <div className="rounded-lg border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-card/70">
              <tr>
                <th className="text-left py-3 px-4 font-medium">Feature</th>
                <th className="text-left py-3 px-4 font-medium">Sector</th>
                <th className="text-center py-3 px-4 font-medium">Execution</th>
                <th className="text-center py-3 px-4 font-medium">Result</th>
                <th className="text-center py-3 px-4 font-medium">Evidence</th>
                <th className="text-center py-3 px-4 font-medium">Score</th>
                <th className="text-center py-3 px-4 font-medium">Accuracy</th>
                <th className="text-center py-3 px-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {resultsLoading ? (
                <tr><td colSpan={8} className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
              ) : filteredResults.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">No results match filters</td></tr>
              ) : filteredResults.slice(0, 100).map(result => (
                <tr key={result.id} className="hover:bg-white/5 cursor-pointer" onClick={() => setDetailResult(result)}>
                  <td className="py-3 px-4">
                    <div className="font-medium text-sm">{result.featureName || result.featureId}</div>
                    <div className="text-xs text-muted-foreground">{result.featureId}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">{result.sectorName || "-"}</td>
                  <td className="py-3 px-4 text-center">
                    <Badge className={`${executionStatusColors[result.executionStatus]} border-0`}>
                      {result.executionStatus}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {result.resultStatus === "found" ? (
                      result.testPassed ? (
                        <CheckCircle className="w-4 h-4 text-green-400 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400 mx-auto" />
                      )
                    ) : (
                      <span className="text-xs text-muted-foreground">{result.resultStatus}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {result.evidenceStatus === "captured" ? (
                      <CheckCircle className="w-4 h-4 text-green-400 mx-auto" />
                    ) : result.evidenceStatus === "partial" ? (
                      <AlertTriangle className="w-4 h-4 text-yellow-400 mx-auto" />
                    ) : (
                      <XCircle className="w-4 h-4 text-zinc-500 mx-auto" />
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {result.score !== null ? `${result.score}/${result.maxScore || 10}` : "-"}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Select 
                      value={result.accuracyFlag} 
                      onValueChange={(val) => updateResultMutation.mutate({ 
                        runId: selectedRun.id, 
                        resultId: result.id, 
                        accuracyFlag: val 
                      })}
                    >
                      <SelectTrigger className={`h-7 text-xs w-28 ${accuracyColors[result.accuracyFlag]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unknown">Unknown</SelectItem>
                        <SelectItem value="validated">Validated</SelectItem>
                        <SelectItem value="needs_fix">Needs Fix</SelectItem>
                        <SelectItem value="investigating">Investigating</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => retestMutation.mutate({ runId: selectedRun.id, resultId: result.id })}
                        disabled={retestMutation.isPending}
                        title="Retest"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => flagIssueMutation.mutate(result)}
                        disabled={flagIssueMutation.isPending}
                        title="Flag Issue (Kaizen)"
                        className="text-orange-400 hover:text-orange-300"
                      >
                        <Flag className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredResults.length > 100 && (
            <div className="text-center py-3 bg-card/50 text-sm text-muted-foreground">
              Showing first 100 of {filteredResults.length} results
            </div>
          )}
        </div>

        {/* Result Detail Dialog */}
        <Dialog open={!!detailResult} onOpenChange={(open) => !open && setDetailResult(null)}>
          <DialogContent className="bg-card border-white/10 max-w-3xl max-h-[80vh] overflow-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <span>{detailResult?.featureName || detailResult?.featureId}</span>
                <Badge className={detailResult?.resultStatus === "found" ? "bg-green-500/20 text-green-400" : detailResult?.resultStatus === "error" ? "bg-red-500/20 text-red-400" : "bg-zinc-500/20 text-zinc-400"}>
                  {detailResult?.resultStatus}
                </Badge>
              </DialogTitle>
              <DialogDescription>
                {detailResult?.sectorName} | Tier: {detailResult?.tier} | Feature ID: {detailResult?.featureId}
              </DialogDescription>
            </DialogHeader>
            
            {detailResult && (
              <div className="space-y-4 mt-4">
                {/* Status Summary */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground">Execution</div>
                    <Badge className={`mt-1 ${executionStatusColors[detailResult.executionStatus]}`}>
                      {detailResult.executionStatus}
                    </Badge>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground">Result</div>
                    <div className="mt-1">
                      {detailResult.resultStatus === "found" ? (
                        detailResult.testPassed ? (
                          <CheckCircle className="w-5 h-5 text-green-400 mx-auto" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-400 mx-auto" />
                        )
                      ) : (
                        <span className="text-sm text-muted-foreground">{detailResult.resultStatus}</span>
                      )}
                    </div>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground">Evidence</div>
                    <Badge className={`mt-1 ${detailResult.evidenceStatus === "captured" ? "bg-green-500/20 text-green-400" : detailResult.evidenceStatus === "partial" ? "bg-yellow-500/20 text-yellow-400" : "bg-zinc-500/20 text-zinc-400"}`}>
                      {detailResult.evidenceStatus}
                    </Badge>
                  </div>
                  <div className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground">Score</div>
                    <div className="mt-1 font-bold">
                      {detailResult.score !== null ? `${detailResult.score}/${detailResult.maxScore || 10}` : "-"}
                    </div>
                  </div>
                </div>

                {/* Error Message */}
                {detailResult.errorMessage && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                    <div className="text-sm font-medium text-red-400 mb-1">Error</div>
                    <div className="text-xs text-red-300 font-mono whitespace-pre-wrap">{detailResult.errorMessage}</div>
                  </div>
                )}

                {/* Screenshot */}
                {detailResult.screenshotPath && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium">Screenshot</div>
                    <div className="border border-white/10 rounded-lg overflow-hidden">
                      <img 
                        src={`/api/admin/screenshots/${detailResult.screenshotPath.split('/').pop()}`} 
                        alt="Evidence screenshot"
                        className="w-full"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    </div>
                  </div>
                )}

                {/* Evidence Data */}
                {detailResult.evidenceData && Object.keys(detailResult.evidenceData).length > 0 && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium">Evidence Data</div>
                    <div className="bg-white/5 rounded-lg p-3 max-h-60 overflow-auto">
                      <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">
                        {JSON.stringify(detailResult.evidenceData, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}

                {/* Meta Info */}
                <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
                  <div>
                    <span className="font-medium">Execution Time:</span> {detailResult.executionTimeMs ? `${detailResult.executionTimeMs}ms` : "-"}
                  </div>
                  <div>
                    <span className="font-medium">Iteration:</span> {detailResult.iterationCount}
                  </div>
                  <div>
                    <span className="font-medium">Last Tested:</span> {detailResult.lastTestedAt ? new Date(detailResult.lastTestedAt).toLocaleString() : "-"}
                  </div>
                  <div>
                    <span className="font-medium">Accuracy:</span> {detailResult.accuracyFlag}
                  </div>
                </div>

                {/* Refinement Notes */}
                {detailResult.refinementNotes && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
                    <div className="text-sm font-medium text-yellow-400 mb-1">Refinement Notes</div>
                    <div className="text-xs text-yellow-300">{detailResult.refinementNotes}</div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <Button 
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      retestMutation.mutate({ runId: selectedRun!.id, resultId: detailResult.id });
                      setDetailResult(null);
                    }}
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Retest This Feature
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm"
                    className="text-orange-400 border-orange-400/30"
                    onClick={() => {
                      flagIssueMutation.mutate(detailResult);
                      setDetailResult(null);
                    }}
                  >
                    <Flag className="w-4 h-4 mr-2" />
                    Flag Detection Issue
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  const platformColors: Record<string, string> = {
    shopify: "bg-green-500/20 text-green-400",
    magento: "bg-orange-500/20 text-orange-400",
    woocommerce: "bg-purple-500/20 text-purple-400",
    bigcommerce: "bg-blue-500/20 text-blue-400",
    salesforce: "bg-cyan-500/20 text-cyan-400",
    custom: "bg-zinc-500/20 text-zinc-400",
    unknown: "bg-zinc-500/20 text-zinc-400",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Test Validation System</h2>
          <p className="text-sm text-muted-foreground">
            Validate all 522 audit tests across {sitesData?.length || 0} test sites with different platforms
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsSitesOpen(true)} className="border-white/20">
            <Globe className="w-4 h-4 mr-2" />
            Manage Sites ({sitesData?.length || 0})
          </Button>
          <Button onClick={() => setIsCreateOpen(true)} className="bg-primary">
            <Plus className="w-4 h-4 mr-2" />
            New Validation Run
          </Button>
        </div>
      </div>

      {/* Manage Sites Dialog */}
      <Dialog open={isSitesOpen} onOpenChange={setIsSitesOpen}>
        <DialogContent className="bg-card border-white/10 max-w-2xl">
          <DialogHeader>
            <DialogTitle>Test Target Sites</DialogTitle>
            <DialogDescription>
              Manage test sites across different e-commerce platforms (Shopify, Magento, WooCommerce, etc.)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Add New Site Form */}
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Label className="text-xs">Site Name</Label>
                <Input 
                  value={newSiteName}
                  onChange={(e) => setNewSiteName(e.target.value)}
                  placeholder="My Store"
                  className="bg-background/50 border-white/10 h-9"
                />
              </div>
              <div className="flex-1">
                <Label className="text-xs">URL</Label>
                <Input 
                  value={newSiteUrl}
                  onChange={(e) => setNewSiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="bg-background/50 border-white/10 h-9"
                />
              </div>
              <div className="w-32">
                <Label className="text-xs">Platform</Label>
                <Select value={newSitePlatform} onValueChange={setNewSitePlatform}>
                  <SelectTrigger className="h-9 bg-background/50 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="shopify">Shopify</SelectItem>
                    <SelectItem value="magento">Magento</SelectItem>
                    <SelectItem value="woocommerce">WooCommerce</SelectItem>
                    <SelectItem value="bigcommerce">BigCommerce</SelectItem>
                    <SelectItem value="salesforce">Salesforce</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                    <SelectItem value="unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                size="sm"
                onClick={() => createSiteMutation.mutate({ name: newSiteName, url: newSiteUrl, platform: newSitePlatform })}
                disabled={!newSiteName || !newSiteUrl || createSiteMutation.isPending}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {/* Sites List */}
            <div className="rounded-lg border border-white/10 divide-y divide-white/5 max-h-80 overflow-auto">
              {sitesData?.map(site => (
                <div key={site.id} className="flex items-center justify-between p-3 hover:bg-white/5">
                  <div className="flex items-center gap-3">
                    <Badge className={platformColors[site.platform] || platformColors.unknown}>
                      {site.platform}
                    </Badge>
                    <div>
                      <div className="font-medium text-sm">{site.name}</div>
                      <div className="text-xs text-muted-foreground">{site.url}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {site.lastPassRate !== null && (
                      <span className={`text-xs ${site.lastPassRate >= 50 ? "text-green-400" : "text-red-400"}`}>
                        {site.lastPassRate}% pass
                      </span>
                    )}
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-red-400 hover:text-red-300"
                      onClick={() => deleteSiteMutation.mutate(site.id)}
                    >
                      <XCircle className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {!sitesData?.length && (
                <div className="p-8 text-center text-muted-foreground">
                  No test sites configured. Add some above.
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Validation Run Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="bg-card border-white/10 max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Multi-Platform Validation Run</DialogTitle>
            <DialogDescription>
              Test all 522 features across multiple platforms to identify platform-specific vs universal issues
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="mb-2 block">Select Platforms to Test</Label>
              <div className="space-y-2 max-h-60 overflow-auto rounded-lg border border-white/10 p-3">
                {sitesData?.map(site => (
                  <label key={site.id} className="flex items-center gap-3 p-2 rounded hover:bg-white/5 cursor-pointer">
                    <Checkbox 
                      checked={selectedSiteIds.includes(site.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedSiteIds([...selectedSiteIds, site.id]);
                        } else {
                          setSelectedSiteIds(selectedSiteIds.filter(id => id !== site.id));
                        }
                      }}
                    />
                    <Badge className={`${platformColors[site.platform]} text-xs`}>{site.platform}</Badge>
                    <span className="flex-1">{site.name}</span>
                    <span className="text-xs text-muted-foreground truncate max-w-[150px]">{site.url}</span>
                  </label>
                ))}
                {!sitesData?.length && (
                  <div className="text-center text-muted-foreground py-4">
                    No test sites configured. Add sites first.
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {selectedSiteIds.length} site(s) selected - results will show side-by-side comparison
              </p>
            </div>
            
            <Button 
              onClick={() => createRunMutation.mutate({ siteIds: selectedSiteIds, mode: "standard" })}
              disabled={createRunMutation.isPending || selectedSiteIds.length === 0}
              className="w-full bg-primary"
            >
              {createRunMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FlaskConical className="w-4 h-4 mr-2" />
              )}
              Start Validation Run ({selectedSiteIds.length} platforms)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="rounded-lg border border-white/10 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-card/70">
            <tr>
              <th className="text-left py-3 px-4 font-medium">ID</th>
              <th className="text-left py-3 px-4 font-medium">Target URL</th>
              <th className="text-center py-3 px-4 font-medium">Platform</th>
              <th className="text-center py-3 px-4 font-medium">Status</th>
              <th className="text-center py-3 px-4 font-medium">Progress</th>
              <th className="text-center py-3 px-4 font-medium">Coverage</th>
              <th className="text-center py-3 px-4 font-medium">Created</th>
              <th className="text-center py-3 px-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {runsLoading ? (
              <tr><td colSpan={8} className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
            ) : !runsData?.length ? (
              <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">No validation runs yet. Create one to start testing.</td></tr>
            ) : runsData.map(run => {
              const isMultiPlatform = run.targetUrl.includes("platforms:");
              const platforms = isMultiPlatform 
                ? run.targetUrl.split(": ")[1]?.split(", ") || []
                : [];
              const singleSite = !isMultiPlatform ? sitesData?.find(s => {
                try { return run.targetUrl.includes(new URL(s.url).hostname); } catch { return false; }
              }) : null;
              return (
              <tr key={run.id} className="hover:bg-white/5 cursor-pointer" onClick={() => setSelectedRun(run)}>
                <td className="py-3 px-4">#{run.id}</td>
                <td className="py-3 px-4 max-w-[200px] truncate" title={run.targetUrl}>{run.targetUrl}</td>
                <td className="py-3 px-4 text-center">
                  {isMultiPlatform ? (
                    <div className="flex flex-wrap gap-1 justify-center">
                      {platforms.slice(0, 3).map(p => (
                        <Badge key={p} className={`border-0 text-xs ${platformColors[p.trim()] || platformColors.unknown}`}>
                          {p.trim()}
                        </Badge>
                      ))}
                      {platforms.length > 3 && <span className="text-xs text-muted-foreground">+{platforms.length - 3}</span>}
                    </div>
                  ) : (
                    <Badge className={`border-0 text-xs ${platformColors[singleSite?.platform || "unknown"]}`}>
                      {singleSite?.platform || "custom"}
                    </Badge>
                  )}
                </td>
                <td className="py-3 px-4 text-center">
                  <Badge className={`border-0 ${
                    run.status === "completed" ? "bg-green-500/20 text-green-400" :
                    run.status === "running" ? "bg-blue-500/20 text-blue-400" :
                    run.status === "failed" ? "bg-red-500/20 text-red-400" :
                    "bg-zinc-500/20 text-zinc-400"
                  }`}>
                    {run.status === "running" && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                    {run.status}
                  </Badge>
                </td>
                <td className="py-3 px-4 text-center">
                  {run.featuresCompleted}/{run.totalFeatures}
                  {run.status === "running" && (
                    <div className="w-full bg-white/10 rounded-full h-1.5 mt-1">
                      <div 
                        className="bg-primary h-1.5 rounded-full" 
                        style={{ width: `${(run.featuresCompleted / run.totalFeatures) * 100}%` }}
                      />
                    </div>
                  )}
                </td>
                <td className="py-3 px-4 text-center">
                  <span className={run.coveragePercent >= 80 ? "text-green-400" : run.coveragePercent >= 50 ? "text-yellow-400" : "text-red-400"}>
                    {run.coveragePercent}%
                  </span>
                </td>
                <td className="py-3 px-4 text-center text-xs text-muted-foreground">
                  {new Date(run.createdAt).toLocaleDateString()}
                </td>
                <td className="py-3 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    {run.status === "failed" && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          retryRunMutation.mutate(run.id); 
                        }}
                        disabled={retryRunMutation.isPending}
                        className="text-orange-400 hover:text-orange-300"
                        title="Retry this run"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedRun(run); }} title="View details">
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        if (confirm("Delete this validation run and all its results?")) {
                          deleteRunMutation.mutate(run.id);
                        }
                      }}
                      className="text-red-400 hover:text-red-300"
                      title="Delete run"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}


export { TestValidatorPanel };
