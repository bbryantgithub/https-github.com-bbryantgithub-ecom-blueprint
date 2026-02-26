import React, { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertTriangle, ArrowLeft, Bug, CheckCircle, ChevronRight, Circle, Clock, Filter, Flag,
  Globe, Play, XCircle, Loader2, RefreshCw
} from "lucide-react";

function SectorWizardPanel() {
  const queryClient = useQueryClient();
  const [selectedSector, setSelectedSector] = useState<number | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [reviewNotes, setReviewNotes] = useState("");
  const [showFlagDialog, setShowFlagDialog] = useState(false);
  const [flagData, setFlagData] = useState({
    classification: "",
    description: "",
    priority: "medium"
  });
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showSignedOff, setShowSignedOff] = useState(true);
  const [showPending, setShowPending] = useState(true);
  const [showInProgress, setShowInProgress] = useState(true);
  const [sortBy, setSortBy] = useState<"name" | "progress" | "issues">("name");

  const validationStatuses = [
    { value: "accurate", label: "Accurate", color: "bg-green-500", icon: CheckCircle },
    { value: "error", label: "Error", color: "bg-red-500", icon: XCircle },
    { value: "no_data", label: "No Data", color: "bg-yellow-500", icon: AlertTriangle },
    { value: "wrong_data", label: "Wrong Data", color: "bg-orange-500", icon: AlertCircle },
    { value: "inaccurate", label: "Inaccurate", color: "bg-red-400", icon: XCircle },
    { value: "wrong_element", label: "Wrong Element", color: "bg-purple-500", icon: Target },
    { value: "needs_refinement", label: "Needs Refinement", color: "bg-blue-500", icon: Settings }
  ];

  const issueClassifications = [
    { value: "selector_issue", label: "Selector Issue" },
    { value: "pattern_issue", label: "Pattern Issue" },
    { value: "timing_issue", label: "Timing Issue" },
    { value: "anti_bot", label: "Anti-Bot Blocked" },
    { value: "logic_error", label: "Logic Error" },
    { value: "missing_fallback", label: "Missing Fallback" },
    { value: "scope_wrong", label: "Wrong Scope" }
  ];

  // Fetch wizard sectors
  const { data: sectorsData, isLoading: sectorsLoading } = useQuery({
    queryKey: ["wizard-sectors"],
    queryFn: async () => {
      const res = await fetch("/api/admin/wizard/sectors");
      const data = await res.json();
      return data.success ? data.sectors as WizardSector[] : [];
    }
  });

  // Fetch wizard progress
  const { data: progressData } = useQuery({
    queryKey: ["wizard-progress"],
    queryFn: async () => {
      const res = await fetch("/api/admin/wizard/progress");
      const data = await res.json();
      return data.success ? data.progress : null;
    }
  });

  // Fetch sector wizard data when sector selected
  const { data: wizardData, isLoading: wizardLoading } = useQuery({
    queryKey: ["sector-wizard", selectedSector],
    queryFn: async () => {
      if (!selectedSector) return null;
      const res = await fetch(`/api/auditor/sectors/${selectedSector}/wizard`);
      const data = await res.json();
      return data.success ? data : null;
    },
    enabled: !!selectedSector
  });

  // Update feature status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ featureId, status, notes }: { featureId: string; status: string; notes: string }) => {
      const res = await fetch(`/api/auditor/features/${featureId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectorId: selectedSector, status, notes })
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sector-wizard", selectedSector] });
      queryClient.invalidateQueries({ queryKey: ["wizard-sectors"] });
      queryClient.invalidateQueries({ queryKey: ["wizard-progress"] });
      setReviewNotes("");
      // Move to next step if not at end
      if (wizardData?.features && currentStep < wizardData.features.length - 1) {
        setCurrentStep(currentStep + 1);
      }
    }
  });

  // Flag issue mutation
  const flagIssueMutation = useMutation({
    mutationFn: async (data: { featureId: string; classification: string; description: string; priority: string }) => {
      const res = await fetch(`/api/auditor/features/${data.featureId}/flag-issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          sectorId: selectedSector, 
          classification: data.classification,
          description: data.description,
          priority: data.priority,
          issueType: "inaccurate"
        })
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sector-wizard", selectedSector] });
      setShowFlagDialog(false);
      setFlagData({ classification: "", description: "", priority: "medium" });
    }
  });

  // Sign off sector mutation
  const signOffMutation = useMutation({
    mutationFn: async (notes: string) => {
      const res = await fetch(`/api/auditor/sectors/${selectedSector}/signoff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes })
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wizard-sectors"] });
      queryClient.invalidateQueries({ queryKey: ["wizard-progress"] });
      setSelectedSector(null);
    }
  });

  const currentFeature: WizardFeature | null = wizardData?.features?.[currentStep] || null;

  // Filter and sort sectors
  const filteredSectors = sectorsData?.filter((sector) => {
    // Status filter
    if (statusFilter === "signed_off" && !sector.isSignedOff) return false;
    if (statusFilter === "pending" && sector.isSignedOff) return false;
    if (statusFilter === "has_issues" && sector.progress.issues === 0) return false;
    
    // Toggle filters
    if (!showSignedOff && sector.isSignedOff) return false;
    if (!showPending && sector.progress.pending > 0 && !sector.isSignedOff) return false;
    if (!showInProgress && sector.progress.reviewed > 0 && sector.progress.reviewed < sector.progress.total) return false;
    
    return true;
  }).sort((a, b) => {
    if (sortBy === "name") return a.name.localeCompare(b.name);
    if (sortBy === "progress") {
      const progressA = a.progress.total > 0 ? a.progress.reviewed / a.progress.total : 0;
      const progressB = b.progress.total > 0 ? b.progress.reviewed / b.progress.total : 0;
      return progressB - progressA;
    }
    if (sortBy === "issues") return b.progress.issues - a.progress.issues;
    return 0;
  }) || [];

  // Render sector list view
  if (!selectedSector) {
    return (
      <div className="space-y-4">
        {/* Compact Stats Bar */}
        {progressData && (
          <div className="flex flex-wrap items-center gap-4 p-3 bg-card/30 rounded-lg border border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Signed Off:</span>
              <Badge variant="outline">{progressData.signedOffSectors}/{progressData.totalSectors}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Reviewed:</span>
              <Badge variant="outline">{progressData.completionPercentage}%</Badge>
            </div>
            <div className="flex items-center gap-2 text-green-400">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm">{progressData.accurateFeatures} accurate</span>
            </div>
            <div className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm">{progressData.featuresWithIssues} issues</span>
            </div>
            <div className="flex items-center gap-2 text-blue-400">
              <Clock className="w-4 h-4" />
              <span className="text-sm">{progressData.totalFeatures - progressData.reviewedFeatures} pending</span>
            </div>
            <div className="flex items-center gap-2 text-orange-400">
              <Bug className="w-4 h-4" />
              <span className="text-sm">{progressData.openBugs} bugs</span>
            </div>
          </div>
        )}

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center gap-3 p-3 bg-card/20 rounded-lg border border-white/5">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Filters:</span>
          </div>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] h-8 text-sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sectors</SelectItem>
              <SelectItem value="signed_off">Signed Off</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="has_issues">Has Issues</SelectItem>
            </SelectContent>
          </Select>

          <div className="h-4 w-px bg-white/10" />

          <div className="flex items-center gap-2">
            <Switch 
              id="show-signed" 
              checked={showSignedOff} 
              onCheckedChange={setShowSignedOff}
              className="scale-75"
            />
            <Label htmlFor="show-signed" className="text-xs cursor-pointer">Signed Off</Label>
          </div>
          
          <div className="flex items-center gap-2">
            <Switch 
              id="show-pending" 
              checked={showPending} 
              onCheckedChange={setShowPending}
              className="scale-75"
            />
            <Label htmlFor="show-pending" className="text-xs cursor-pointer">Pending</Label>
          </div>
          
          <div className="flex items-center gap-2">
            <Switch 
              id="show-progress" 
              checked={showInProgress} 
              onCheckedChange={setShowInProgress}
              className="scale-75"
            />
            <Label htmlFor="show-progress" className="text-xs cursor-pointer">In Progress</Label>
          </div>

          <div className="h-4 w-px bg-white/10" />

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Sort:</span>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as "name" | "progress" | "issues")}>
              <SelectTrigger className="w-[100px] h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="progress">Progress</SelectItem>
                <SelectItem value="issues">Issues</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="ml-auto text-xs text-muted-foreground">
            Showing {filteredSectors.length} of {sectorsData?.length || 0} sectors
          </div>
        </div>

        {/* Sector List Table */}
        <Card className="border-white/10">
          <CardContent className="p-0">
            {sectorsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {/* Header */}
                <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-white/5 text-xs text-muted-foreground font-medium">
                  <div className="col-span-4">Sector</div>
                  <div className="col-span-2 text-center">Progress</div>
                  <div className="col-span-1 text-center">Accurate</div>
                  <div className="col-span-1 text-center">Issues</div>
                  <div className="col-span-1 text-center">Pending</div>
                  <div className="col-span-2 text-center">Status</div>
                  <div className="col-span-1 text-center">Action</div>
                </div>
                
                {/* Rows */}
                {filteredSectors.map((sector) => {
                  const progressPct = sector.progress.total > 0 
                    ? Math.round((sector.progress.reviewed / sector.progress.total) * 100) 
                    : 0;
                  
                  return (
                    <div 
                      key={sector.sectorId}
                      className="grid grid-cols-12 gap-4 px-4 py-3 items-center hover:bg-white/5 transition-colors cursor-pointer"
                      onClick={() => setSelectedSector(sector.sectorId)}
                      data-testid={`sector-row-${sector.sectorId}`}
                    >
                      <div className="col-span-4">
                        <div className="font-medium">{sector.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{sector.description}</div>
                      </div>
                      
                      <div className="col-span-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all ${
                                sector.isSignedOff ? 'bg-green-500' : progressPct === 100 ? 'bg-blue-500' : 'bg-primary'
                              }`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground w-12 text-right">{progressPct}%</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {sector.progress.reviewed}/{sector.progress.total} features
                        </div>
                      </div>
                      
                      <div className="col-span-1 text-center">
                        <span className="text-green-400 font-medium">{sector.progress.accurate}</span>
                      </div>
                      
                      <div className="col-span-1 text-center">
                        {sector.progress.issues > 0 ? (
                          <Badge className="bg-yellow-500/20 text-yellow-400">{sector.progress.issues}</Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </div>
                      
                      <div className="col-span-1 text-center">
                        {sector.progress.pending > 0 ? (
                          <span className="text-blue-400">{sector.progress.pending}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </div>
                      
                      <div className="col-span-2 text-center">
                        {sector.isSignedOff ? (
                          <Badge className="bg-green-500/20 text-green-400">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Signed Off
                          </Badge>
                        ) : progressPct === 100 ? (
                          <Badge className="bg-blue-500/20 text-blue-400">
                            <Clock className="w-3 h-3 mr-1" />
                            Ready to Sign
                          </Badge>
                        ) : progressPct > 0 ? (
                          <Badge className="bg-orange-500/20 text-orange-400">
                            <Play className="w-3 h-3 mr-1" />
                            In Progress
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            Not Started
                          </Badge>
                        )}
                      </div>
                      
                      <div className="col-span-1 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSector(sector.sectorId);
                          }}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
                
                {filteredSectors.length === 0 && (
                  <div className="py-8 text-center text-muted-foreground">
                    No sectors match the current filters
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render wizard view for selected sector
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => { setSelectedSector(null); setCurrentStep(0); }}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Sectors
          </Button>
          <div>
            <h2 className="text-xl font-bold">{wizardData?.sector?.name}</h2>
            <p className="text-sm text-muted-foreground">
              Step {currentStep + 1} of {wizardData?.features?.length || 0} features
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Progress */}
          <div className="text-sm">
            <span className="text-green-400">{wizardData?.progress?.accurate || 0} accurate</span>
            {" / "}
            <span className="text-yellow-400">{wizardData?.progress?.issues || 0} issues</span>
            {" / "}
            <span className="text-blue-400">{wizardData?.progress?.pending || 0} pending</span>
          </div>
          
          {/* Sign Off Button */}
          <Button
            onClick={() => signOffMutation.mutate("Sector review complete")}
            disabled={!wizardData?.canSignOff?.canSignOff || signOffMutation.isPending}
            className="bg-green-600 hover:bg-green-700"
          >
            {signOffMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4 mr-2" />
            )}
            Sign Off Sector
          </Button>
        </div>
      </div>

      {/* Test Run Info Banner */}
      {wizardData?.latestRun && (
        <Card className={`border-white/10 ${
          wizardData.latestRun.status === "completed" ? "bg-green-500/5" :
          wizardData.latestRun.status === "failed" ? "bg-red-500/5" : "bg-blue-500/5"
        }`}>
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Test Site:</span>
                  <span className="text-sm text-primary">{wizardData.latestRun.targetUrl}</span>
                </div>
                <Badge className={
                  wizardData.latestRun.status === "completed" ? "bg-green-500/20 text-green-400" :
                  wizardData.latestRun.status === "failed" ? "bg-red-500/20 text-red-400" :
                  "bg-blue-500/20 text-blue-400"
                }>
                  {wizardData.latestRun.status}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                {wizardData.latestRun.executedResults}/{wizardData.latestRun.totalResults} features tested
              </div>
            </div>
            {wizardData.latestRun.status === "failed" && (
              <div className="mt-2 text-xs text-red-400">
                The test run failed before completing. Results shown are from partial execution. Run a new validation scan in the Test Validator tab.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!wizardData?.latestRun && (
        <Card className="border-orange-500/30 bg-orange-500/5">
          <CardContent className="py-3">
            <div className="flex items-center gap-2 text-orange-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm">No validation run found. Go to the Test Validator tab to run a scan on a test site.</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sign-off blockers */}
      {wizardData?.canSignOff?.blockers?.length > 0 && (
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardContent className="py-3">
            <div className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-medium">Cannot sign off:</span>
              <span>{wizardData.canSignOff.blockers.join(", ")}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {wizardLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : currentFeature ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Feature List (Left) */}
          <Card className="border-white/10 lg:col-span-1">
            <CardHeader className="py-3">
              <CardTitle className="text-sm">Features</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                {wizardData?.features?.map((f: WizardFeature, idx: number) => {
                  const statusInfo = f.review?.status ? validationStatuses.find(s => s.value === f.review?.status) : null;
                  return (
                    <div
                      key={f.feature.featureId}
                      className={`p-3 border-b border-white/5 cursor-pointer hover:bg-white/5 flex items-center gap-2 ${
                        idx === currentStep ? 'bg-primary/10 border-l-2 border-l-primary' : ''
                      }`}
                      onClick={() => setCurrentStep(idx)}
                    >
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                        statusInfo ? statusInfo.color : 'bg-white/10'
                      }`}>
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">{f.feature.name}</div>
                        <div className="text-xs text-muted-foreground">{f.feature.tier}</div>
                      </div>
                      {f.review?.linkedIssueId && (
                        <Flag className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  );
                })}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Feature Detail (Middle) */}
          <Card className="border-white/10 lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <Badge variant="outline" className="mb-2">{currentFeature.feature.tier}</Badge>
                  <CardTitle>{currentFeature.feature.name}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">{currentFeature.feature.featureId}</p>
                </div>
                {currentFeature.review?.status && (
                  <Badge className={validationStatuses.find(s => s.value === currentFeature.review?.status)?.color}>
                    {currentFeature.review.status}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Definition */}
              <div>
                <Label className="text-xs text-muted-foreground">Definition</Label>
                <p className="text-sm">{currentFeature.feature.definition || "No definition available"}</p>
              </div>

              {/* Evidence */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Execution Status</Label>
                  <div className="flex items-center gap-2 mt-1">
                    {currentFeature.evidence?.executionStatus === "success" ? (
                      <CheckCircle className="w-4 h-4 text-green-400" />
                    ) : currentFeature.evidence?.executionStatus === "error" ? (
                      <XCircle className="w-4 h-4 text-red-400" />
                    ) : (
                      <Circle className="w-4 h-4 text-gray-400" />
                    )}
                    <span className="text-sm">{currentFeature.evidence?.executionStatus || "Not run"}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Score</Label>
                  <p className="text-lg font-bold">
                    {currentFeature.evidence?.score ?? "N/A"} / {currentFeature.feature.maxScore || 10}
                  </p>
                </div>
              </div>

              {/* Screenshot */}
              {currentFeature.evidence?.screenshotPath && (
                <div>
                  <Label className="text-xs text-muted-foreground">Screenshot</Label>
                  <div className="mt-1 border border-white/10 rounded-lg overflow-hidden">
                    <img 
                      src={`/api/screenshots/${currentFeature.evidence.screenshotPath}`}
                      alt="Evidence screenshot"
                      className="w-full max-h-64 object-contain bg-black"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "";
                        (e.target as HTMLImageElement).alt = "Screenshot not available";
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Evidence Data */}
              {currentFeature.evidence?.evidenceData && (
                <div>
                  <Label className="text-xs text-muted-foreground">Evidence Data</Label>
                  <pre className="mt-1 p-3 bg-black/20 rounded-lg text-xs overflow-auto max-h-32">
                    {JSON.stringify(currentFeature.evidence.evidenceData, null, 2)}
                  </pre>
                </div>
              )}

              {/* Review Notes */}
              <div>
                <Label className="text-xs text-muted-foreground">Review Notes</Label>
                <Textarea
                  value={reviewNotes || currentFeature.review?.notes || ""}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Add notes about this feature's detection accuracy..."
                  className="mt-1"
                />
              </div>

              {/* Status Buttons */}
              <div className="space-y-3">
                <Label className="text-xs text-muted-foreground">Set Validation Status</Label>
                <div className="flex flex-wrap gap-2">
                  {validationStatuses.map((status) => (
                    <Button
                      key={status.value}
                      variant={currentFeature.review?.status === status.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => updateStatusMutation.mutate({
                        featureId: currentFeature.feature.featureId,
                        status: status.value,
                        notes: reviewNotes || currentFeature.review?.notes || ""
                      })}
                      disabled={updateStatusMutation.isPending}
                      className={currentFeature.review?.status === status.value ? status.color : ""}
                    >
                      <status.icon className="w-3 h-3 mr-1" />
                      {status.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Flag Issue Button */}
              <div className="pt-2 border-t border-white/10">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFlagDialog(true)}
                  className="text-red-400 border-red-400/50 hover:bg-red-400/10"
                >
                  <Flag className="w-4 h-4 mr-2" />
                  Flag Detection Bug
                </Button>
              </div>

              {/* Navigation */}
              <div className="flex justify-between pt-4 border-t border-white/10">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                  disabled={currentStep === 0}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Previous
                </Button>
                <Button
                  onClick={() => setCurrentStep(Math.min((wizardData?.features?.length || 1) - 1, currentStep + 1))}
                  disabled={currentStep >= (wizardData?.features?.length || 1) - 1}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          No features found for this sector
        </div>
      )}

      {/* Flag Issue Dialog */}
      <Dialog open={showFlagDialog} onOpenChange={setShowFlagDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Flag Detection Bug</DialogTitle>
            <DialogDescription>
              Report an issue with the detection mechanism for this feature
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Classification</Label>
              <Select value={flagData.classification} onValueChange={(v) => setFlagData({...flagData, classification: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select issue type" />
                </SelectTrigger>
                <SelectContent>
                  {issueClassifications.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={flagData.priority} onValueChange={(v) => setFlagData({...flagData, priority: v})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={flagData.description}
                onChange={(e) => setFlagData({...flagData, description: e.target.value})}
                placeholder="Describe the issue in detail..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowFlagDialog(false)}>Cancel</Button>
              <Button
                onClick={() => flagIssueMutation.mutate({
                  featureId: currentFeature!.feature.featureId,
                  ...flagData
                })}
                disabled={!flagData.classification || !flagData.description || flagIssueMutation.isPending}
              >
                {flagIssueMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Flag Issue"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface DocRecord {
  id: number;
  title: string;
  category: string;
  content: string;
  version: number | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}


export { SectorWizardPanel };
