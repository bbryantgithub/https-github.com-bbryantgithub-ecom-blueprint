import React, { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BookOpen, Database, Edit, Eye, Image, RefreshCw, Loader2, Plus, Search
} from "lucide-react";

function SampleScreenshotDialog({ featureId, onClose }: { featureId: string | null; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/master/features/sample", featureId],
    queryFn: async () => {
      if (!featureId) return null;
      const res = await fetch(`/api/admin/master/features/sample/${featureId}`, { credentials: "include" });
      const data = await res.json();
      return data.finding;
    },
    enabled: !!featureId,
  });

  return (
    <Dialog open={!!featureId} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Image className="w-5 h-5 text-cyan-400" />
            Sample Evidence: {featureId}
          </DialogTitle>
          <DialogDescription>
            Sample screenshot from a completed audit for this feature
          </DialogDescription>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : data ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4 text-sm">
              <Badge className={data.score >= 3 ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}>
                {data.score >= 3 ? "PASS" : "FAIL"}
              </Badge>
              <span>Score: {data.score}/{data.maxScore}</span>
              <span className="text-muted-foreground">{data.featureName}</span>
            </div>
            
            {data.screenshotPath ? (
              <div className="bg-black/20 rounded-lg p-2">
                <img 
                  src={`/api/screenshots/${encodeURIComponent(data.screenshotPath)}`}
                  alt={`Screenshot for ${data.featureName}`}
                  className="max-w-full max-h-[60vh] object-contain mx-auto rounded"
                  onError={(e) => {
                    e.currentTarget.src = "";
                    e.currentTarget.alt = "Screenshot not found";
                  }}
                />
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No screenshot captured for this finding
              </div>
            )}
            
            {data.details && (
              <div className="bg-black/20 rounded-lg p-3">
                <div className="text-xs text-muted-foreground mb-1">Detection Details</div>
                <pre className="text-xs overflow-x-auto whitespace-pre-wrap max-h-32">
                  {typeof data.details === "string" ? data.details : JSON.stringify(data.details, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Image className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No audit results found for this feature yet.</p>
            <p className="text-sm mt-2">Run an audit to generate sample evidence.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Types for Test Validation
type ValidationRun = {
  id: number;
  targetUrl: string;
  mode: "quick" | "standard" | "thorough";
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  triggeredBy: string | null;
  totalFeatures: number;
  featuresCompleted: number;
  featuresSuccessful: number;
  featuresFailed: number;
  featuresWithEvidence: number;
  validatedCount: number;
  coveragePercent: number;
  errorMessage: string | null;
  sectorFilter: string[] | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
};

type ValidationRunResult = {
  id: number;
  runId: number;
  featureId: string;
  featureName: string | null;
  sectorId: number | null;
  sectorName: string | null;
  tier: string | null;
  executionStatus: "pending" | "running" | "success" | "error" | "timeout" | "skipped";
  resultStatus: "pending" | "found" | "not_found" | "blocked" | "error";
  evidenceStatus: "pending" | "captured" | "partial" | "missing" | "not_required";
  testPassed: number | null;
  score: number | null;
  maxScore: number | null;
  screenshotPath: string | null;
  evidenceData: Record<string, any> | null;
  errorMessage: string | null;
  executionTimeMs: number | null;
  accuracyFlag: "unknown" | "validated" | "needs_fix" | "investigating";
  iterationCount: number;
  lastTestedAt: string | null;
  refinementNotes: string | null;
};

type TestTargetSite = {
  id: number;
  name: string;
  url: string;
  platform: string;
  region: string;
  requiresAuth: number;
  authNotes: string | null;
  isActive: number;
  lastTestedAt: string | null;
  lastPassRate: number | null;
  notes: string | null;
};


function MasterConfigPanel() {
  const queryClient = useQueryClient();
  const [selectedSector, setSelectedSector] = useState<number | null>(null);
  const [editingFeature, setEditingFeature] = useState<MasterFeature | null>(null);
  const [editingSector, setEditingSector] = useState<MasterSector | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewingSampleFeature, setViewingSampleFeature] = useState<string | null>(null);
  const [filterTier, setFilterTier] = useState<string>("all");

  const { data: sectorsData, isLoading: sectorsLoading } = useQuery({
    queryKey: ["/api/admin/master/sectors"],
    queryFn: async () => {
      const res = await fetch("/api/admin/master/sectors");
      const data = await res.json();
      return data.sectors as MasterSector[];
    },
  });

  const { data: featuresData, isLoading: featuresLoading } = useQuery({
    queryKey: ["/api/admin/master/features", selectedSector],
    queryFn: async () => {
      const url = selectedSector 
        ? `/api/admin/master/features?sectorId=${selectedSector}`
        : "/api/admin/master/features";
      const res = await fetch(url);
      const data = await res.json();
      return data.features as MasterFeature[];
    },
  });

  const { data: statsData } = useQuery({
    queryKey: ["/api/admin/master/features/stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/master/features/stats");
      const data = await res.json();
      return data.stats as { totalFeatures: number; bySector: Record<number, number>; byTier: Record<string, number> };
    },
  });

  const updateFeatureMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<MasterFeature> }) => {
      const res = await fetch(`/api/admin/master/features/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master/features"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master/features/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master/sectors"] });
      setEditingFeature(null);
    },
  });

  const updateSectorMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<MasterSector> }) => {
      const res = await fetch(`/api/admin/master/sectors/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master/sectors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master/features"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master/features/stats"] });
      setEditingSector(null);
    },
  });

  const [isSeeding, setIsSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<{ sectors: number; features: number } | null>(null);
  const [isSeedingGuidelines, setIsSeedingGuidelines] = useState(false);
  const [seedGuidelinesResult, setSeedGuidelinesResult] = useState<{ updated: number; total: number } | null>(null);

  const handleSeedScoringGuidelines = async () => {
    setIsSeedingGuidelines(true);
    setSeedGuidelinesResult(null);
    try {
      const response = await fetch("/api/admin/master/seed-scoring-guidelines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json();
      
      if (data.success) {
        setSeedGuidelinesResult({ updated: data.updated, total: data.total });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/master/features"] });
      }
    } catch (error) {
      console.error("Seeding guidelines failed:", error);
    } finally {
      setIsSeedingGuidelines(false);
    }
  };

  const handleSeedData = async () => {
    setIsSeeding(true);
    setSeedResult(null);
    try {
      const defResponse = await fetch("/api/admin/master/definitions");
      const defData = await defResponse.json();
      
      if (!defData.success) {
        throw new Error("Failed to load definitions");
      }
      
      const seedResponse = await fetch("/api/admin/master/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectors: defData.data.sectors,
          features: defData.data.features,
        }),
      });
      const seedData = await seedResponse.json();
      
      if (seedData.success) {
        setSeedResult({ sectors: seedData.sectorsCreated, features: seedData.featuresCreated });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/master/sectors"] });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/master/features"] });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/master/features/stats"] });
      }
    } catch (error) {
      console.error("Seeding failed:", error);
    } finally {
      setIsSeeding(false);
    }
  };

  const sectors = sectorsData || [];
  const features = featuresData || [];
  const stats = statsData || { totalFeatures: 0, bySector: {}, byTier: {} };

  const filteredFeatures = features.filter(f => {
    if (searchTerm && !f.name.toLowerCase().includes(searchTerm.toLowerCase()) && 
        !f.featureId.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (filterTier !== "all" && f.tier !== filterTier) {
      return false;
    }
    return true;
  });

  const tierColors: Record<string, string> = {
    "T1-AUTO": "bg-green-500/20 text-green-400 border-green-500/30",
    "T2-FLAG": "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    "T3-HUMAN": "bg-purple-500/20 text-purple-400 border-purple-500/30",
  };

  const weightColors: Record<string, string> = {
    "critical": "text-rose-400",
    "high": "text-orange-400",
    "medium": "text-yellow-400",
    "low": "text-slate-400",
  };

  if (sectorsLoading) {
    return <div className="text-center py-8">Loading master configuration...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-display font-bold">Master Audit Configuration</h2>
          <p className="text-muted-foreground">Manage the 522 features across 31 sectors</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Badge variant="outline" className="text-cyan-400">
            {stats.totalFeatures} Features
          </Badge>
          <Badge variant="outline" className="text-green-400">
            {stats.byTier?.["T1-AUTO"] || 0} Automated
          </Badge>
          <Badge variant="outline" className="text-yellow-400">
            {stats.byTier?.["T2-FLAG"] || 0} Flagged
          </Badge>
          <Badge variant="outline" className="text-purple-400">
            {stats.byTier?.["T3-HUMAN"] || 0} Human
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={handleSeedScoringGuidelines}
            disabled={isSeedingGuidelines}
            data-testid="seed-scoring-guidelines"
          >
            {isSeedingGuidelines ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <BookOpen className="w-4 h-4 mr-2" />
            )}
            Seed Scoring Guidelines
          </Button>
          {seedGuidelinesResult && (
            <span className="text-green-400 text-xs">
              Updated {seedGuidelinesResult.updated}/{seedGuidelinesResult.total}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-6">
        <div className="col-span-1 space-y-2">
          <h3 className="font-medium text-sm text-muted-foreground mb-3">Sectors ({sectors.length})</h3>
          <div 
            className={`p-3 rounded-lg cursor-pointer transition-colors ${selectedSector === null ? 'bg-primary/20 border border-primary/30' : 'bg-white/5 hover:bg-white/10 border border-transparent'}`}
            onClick={() => setSelectedSector(null)}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">All Sectors</span>
              <Badge variant="outline" className="text-xs">{stats.totalFeatures}</Badge>
            </div>
          </div>
          <ScrollArea className="h-[500px]">
            <div className="space-y-1 pr-4">
              {sectors.map((sector) => (
                <div
                  key={sector.id}
                  className={`p-3 rounded-lg transition-colors ${selectedSector === sector.sectorId ? 'bg-primary/20 border border-primary/30' : 'bg-white/5 hover:bg-white/10 border border-transparent'}`}
                  data-testid={`sector-${sector.sectorId}`}
                >
                  <div 
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => setSelectedSector(sector.sectorId)}
                  >
                    <span className="font-medium text-sm">{sector.name}</span>
                    <Badge variant="outline" className="text-xs">{stats.bySector?.[sector.sectorId] || 0}</Badge>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-muted-foreground">Weight: {sector.weight}x</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0"
                      onClick={(e) => { e.stopPropagation(); setEditingSector(sector); }}
                      data-testid={`edit-sector-${sector.id}`}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="col-span-3 space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search features by name or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="search-features"
              />
            </div>
            <Select value={filterTier} onValueChange={setFilterTier}>
              <SelectTrigger className="w-40" data-testid="filter-tier">
                <SelectValue placeholder="Filter by tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tiers</SelectItem>
                <SelectItem value="T1-AUTO">T1 - Automated</SelectItem>
                <SelectItem value="T2-FLAG">T2 - Flagged</SelectItem>
                <SelectItem value="T3-HUMAN">T3 - Human</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {featuresLoading ? (
            <div className="text-center py-8">Loading features...</div>
          ) : filteredFeatures.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {sectors.length === 0 ? (
                <div className="space-y-4">
                  <Database className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No master audit data found</p>
                  <p className="text-sm">The 522 features need to be seeded from the Python definitions.</p>
                  <Button 
                    onClick={handleSeedData} 
                    disabled={isSeeding}
                    className="mt-4"
                    data-testid="seed-data-button"
                  >
                    {isSeeding ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Seeding Data...
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4 mr-2" />
                        Seed 522 Features from Python Definitions
                      </>
                    )}
                  </Button>
                  {seedResult && (
                    <p className="text-green-400 text-sm mt-2">
                      Created {seedResult.sectors} sectors and {seedResult.features} features
                    </p>
                  )}
                </div>
              ) : (
                <p>No features match the current filters.</p>
              )}
            </div>
          ) : (
            <div className="border border-white/10 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      <th className="text-left p-3 font-medium">Feature ID</th>
                      <th className="text-left p-3 font-medium">Name</th>
                      <th className="text-left p-3 font-medium">Tier</th>
                      <th className="text-left p-3 font-medium">Score</th>
                      <th className="text-left p-3 font-medium">Weight</th>
                      <th className="text-left p-3 font-medium">Flags</th>
                      <th className="text-left p-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFeatures.map((feature) => (
                      <tr 
                        key={feature.id} 
                        className="border-b border-white/5 hover:bg-white/5"
                        data-testid={`feature-row-${feature.id}`}
                      >
                        <td className="p-3">
                          <code className="text-xs bg-white/10 px-2 py-1 rounded">{feature.featureId}</code>
                        </td>
                        <td className="p-3">
                          <div className="max-w-xs truncate" title={feature.name}>{feature.name}</div>
                        </td>
                        <td className="p-3">
                          <Badge className={tierColors[feature.tier || "T1-AUTO"]}>
                            {feature.tier || "T1-AUTO"}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <span className="font-medium">{feature.maxScore || 10}</span>
                        </td>
                        <td className="p-3">
                          <span className={weightColors[feature.weight || "medium"]}>
                            {feature.weight || "medium"}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex gap-1">
                            {feature.requiresHumanReview === 1 && (
                              <Badge variant="outline" className="text-xs text-purple-400 border-purple-500/30">
                                <Eye className="w-3 h-3 mr-1" />
                                Human
                              </Badge>
                            )}
                            {feature.screenshotRequired === 1 && (
                              <Badge variant="outline" className="text-xs text-blue-400 border-blue-500/30">
                                Screenshot
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingFeature(feature)}
                              data-testid={`edit-feature-${feature.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-cyan-400"
                              onClick={() => setViewingSampleFeature(feature.featureId)}
                              data-testid={`view-sample-${feature.id}`}
                            >
                              <Image className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 bg-white/5 border-t border-white/10 text-sm text-muted-foreground">
                Showing {filteredFeatures.length} of {features.length} features
              </div>
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!editingFeature} onOpenChange={() => setEditingFeature(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Feature: {editingFeature?.featureId}</DialogTitle>
          </DialogHeader>
          {editingFeature && (
            <div className="space-y-4">
              <div>
                <Label>Feature Name</Label>
                <Input 
                  value={editingFeature.name} 
                  onChange={(e) => setEditingFeature({...editingFeature, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Tier</Label>
                  <Select 
                    value={editingFeature.tier || "T1-AUTO"} 
                    onValueChange={(v) => setEditingFeature({...editingFeature, tier: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="T1-AUTO">T1 - Automated</SelectItem>
                      <SelectItem value="T2-FLAG">T2 - Flagged for Review</SelectItem>
                      <SelectItem value="T3-HUMAN">T3 - Human Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Max Score</Label>
                  <Input 
                    type="number" 
                    value={editingFeature.maxScore || 10} 
                    onChange={(e) => setEditingFeature({...editingFeature, maxScore: parseInt(e.target.value)})}
                  />
                </div>
                <div>
                  <Label>Weight</Label>
                  <Select 
                    value={editingFeature.weight || "medium"} 
                    onValueChange={(v) => setEditingFeature({...editingFeature, weight: v})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch 
                    checked={editingFeature.requiresHumanReview === 1}
                    onCheckedChange={(v) => setEditingFeature({...editingFeature, requiresHumanReview: v ? 1 : 0})}
                  />
                  <Label>Requires Human Review</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch 
                    checked={editingFeature.screenshotRequired === 1}
                    onCheckedChange={(v) => setEditingFeature({...editingFeature, screenshotRequired: v ? 1 : 0})}
                  />
                  <Label>Screenshot Required</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch 
                    checked={editingFeature.evidenceRequired === 1}
                    onCheckedChange={(v) => setEditingFeature({...editingFeature, evidenceRequired: v ? 1 : 0})}
                  />
                  <Label>Evidence Required</Label>
                </div>
              </div>
              <div>
                <Label>Definition</Label>
                <Textarea 
                  value={editingFeature.definition || ""} 
                  onChange={(e) => setEditingFeature({...editingFeature, definition: e.target.value})}
                  rows={3}
                />
              </div>
              <div>
                <Label>Why It Matters</Label>
                <Textarea 
                  value={editingFeature.whyItMatters || ""} 
                  onChange={(e) => setEditingFeature({...editingFeature, whyItMatters: e.target.value})}
                  rows={3}
                />
              </div>
              
              {(editingFeature as any).scoringGuidelines && (
                <div className="border border-cyan-500/30 rounded-lg p-4 bg-cyan-500/5 space-y-3">
                  <div className="flex items-center gap-2 text-cyan-400 font-medium">
                    <BookOpen className="w-4 h-4" />
                    Scoring Guidelines
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Scale:</span>{" "}
                      <span className="text-cyan-300">{(editingFeature as any).scoringGuidelines.scoringScale}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Max Score:</span>{" "}
                      <span className="text-cyan-300">{(editingFeature as any).scoringGuidelines.maxScore}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-green-400">Full Points:</span>
                      <p className="text-xs text-muted-foreground">{(editingFeature as any).scoringGuidelines.fullPointsCriteria}</p>
                    </div>
                    <div>
                      <span className="text-xs text-yellow-400">Partial Points:</span>
                      <p className="text-xs text-muted-foreground">{(editingFeature as any).scoringGuidelines.partialPointsCriteria}</p>
                    </div>
                    <div>
                      <span className="text-xs text-red-400">Zero Points:</span>
                      <p className="text-xs text-muted-foreground">{(editingFeature as any).scoringGuidelines.zeroPointsCriteria}</p>
                    </div>
                  </div>
                  {(editingFeature as any).scoringGuidelines.bands?.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-xs text-muted-foreground">Scoring Bands:</span>
                      <div className="grid grid-cols-5 gap-1 text-xs">
                        {(editingFeature as any).scoringGuidelines.bands.map((band: any, idx: number) => (
                          <div key={idx} className="bg-white/5 p-2 rounded text-center">
                            <div className="font-bold text-cyan-300">{band.score}</div>
                            <div className="text-muted-foreground truncate" title={band.label}>{band.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {(editingFeature as any).scoringGuidelines.exampleEvidence && (
                    <div>
                      <span className="text-xs text-muted-foreground">Example Evidence:</span>
                      <p className="text-xs text-blue-300">{(editingFeature as any).scoringGuidelines.exampleEvidence}</p>
                    </div>
                  )}
                </div>
              )}
              
              {(editingFeature as any).manualReviewProtocol && (
                <div className="border border-purple-500/30 rounded-lg p-4 bg-purple-500/5 space-y-3">
                  <div className="flex items-center gap-2 text-purple-400 font-medium">
                    <Eye className="w-4 h-4" />
                    Manual Review Protocol
                  </div>
                  <div className="space-y-2 text-xs">
                    {(editingFeature as any).manualReviewProtocol.dataCollection?.targetPages && (
                      <div>
                        <span className="text-muted-foreground">Target Pages:</span>
                        <p>{(editingFeature as any).manualReviewProtocol.dataCollection.targetPages.join(", ")}</p>
                      </div>
                    )}
                    {(editingFeature as any).manualReviewProtocol.dataCollection?.navigationSteps && (
                      <div>
                        <span className="text-muted-foreground">Navigation Steps:</span>
                        <ol className="list-decimal list-inside text-muted-foreground">
                          {(editingFeature as any).manualReviewProtocol.dataCollection.navigationSteps.map((step: string, idx: number) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                    {(editingFeature as any).manualReviewProtocol.flags && (
                      <div className="flex gap-2">
                        {(editingFeature as any).manualReviewProtocol.flags.requiresLogin && (
                          <Badge variant="outline" className="text-xs text-orange-400 border-orange-500/30">
                            Requires Login
                          </Badge>
                        )}
                        {(editingFeature as any).manualReviewProtocol.flags.requiresCheckout && (
                          <Badge variant="outline" className="text-xs text-orange-400 border-orange-500/30">
                            Requires Checkout
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingFeature(null)}>Cancel</Button>
                <Button 
                  onClick={() => updateFeatureMutation.mutate({ id: editingFeature.id, data: editingFeature })}
                  disabled={updateFeatureMutation.isPending}
                >
                  {updateFeatureMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <SampleScreenshotDialog 
        featureId={viewingSampleFeature}
        onClose={() => setViewingSampleFeature(null)}
      />

      <Dialog open={!!editingSector} onOpenChange={() => setEditingSector(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Sector: {editingSector?.name}</DialogTitle>
          </DialogHeader>
          {editingSector && (
            <div className="space-y-4">
              <div>
                <Label>Sector Name</Label>
                <Input 
                  value={editingSector.name} 
                  onChange={(e) => setEditingSector({...editingSector, name: e.target.value})}
                />
              </div>
              <div>
                <Label>Weight (multiplier)</Label>
                <Select 
                  value={editingSector.weight || "1.0"} 
                  onValueChange={(v) => setEditingSector({...editingSector, weight: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0.5">0.5x (Low Priority)</SelectItem>
                    <SelectItem value="0.75">0.75x</SelectItem>
                    <SelectItem value="1.0">1.0x (Standard)</SelectItem>
                    <SelectItem value="1.25">1.25x</SelectItem>
                    <SelectItem value="1.5">1.5x (High Priority)</SelectItem>
                    <SelectItem value="2.0">2.0x (Critical)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea 
                  value={editingSector.description || ""} 
                  onChange={(e) => setEditingSector({...editingSector, description: e.target.value})}
                  rows={2}
                />
              </div>
              <div>
                <Label>Why Critical</Label>
                <Textarea 
                  value={editingSector.whyCritical || ""} 
                  onChange={(e) => setEditingSector({...editingSector, whyCritical: e.target.value})}
                  rows={2}
                />
              </div>
              <div>
                <Label>Typical Impact</Label>
                <Input 
                  value={editingSector.typicalImpact || ""} 
                  onChange={(e) => setEditingSector({...editingSector, typicalImpact: e.target.value})}
                  placeholder="e.g., 5-15% revenue increase"
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch 
                  checked={editingSector.isActive === 1}
                  onCheckedChange={(v) => setEditingSector({...editingSector, isActive: v ? 1 : 0})}
                />
                <Label>Sector Active</Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingSector(null)}>Cancel</Button>
                <Button 
                  onClick={() => updateSectorMutation.mutate({ id: editingSector.id, data: editingSector })}
                  disabled={updateSectorMutation.isPending}
                >
                  {updateSectorMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// =============================================================================
// SECTOR SIGN-OFF WIZARD PANEL
// =============================================================================

type WizardSector = {
  id: number;
  sectorId: number;
  name: string;
  description: string | null;
  isActive: number;
  progress: {
    total: number;
    reviewed: number;
    accurate: number;
    issues: number;
    pending: number;
  };
  isSignedOff: boolean;
  signoff: any | null;
  assignedUsers: number;
};

type WizardFeature = {
  stepNumber: number;
  feature: {
    id: number;
    featureId: string;
    name: string;
    definition: string | null;
    tier: string | null;
    maxScore: number | null;
    detectionMethod: any;
    scoringGuidelines: any;
  };
  review: {
    id: number;
    status: string;
    notes: string | null;
    evidenceFlags: any;
    linkedIssueId: number | null;
    reviewedAt: string | null;
  } | null;
  evidence: {
    screenshotPath: string | null;
    evidenceData: any;
    score: number | null;
    testPassed: number | null;
    executionStatus: string;
  } | null;
};

// Reviewer type
type Reviewer = {
  id: number;
  userId: string;
  displayName: string;
  email: string | null;
  location: string | null;
  ratePerItem: number;
  isActive: number;
  totalItemsReviewed: number;
  totalEarnings: number;
  lastActiveAt: string | null;
  createdAt: string;
};

type ReviewerStats = {
  totalItems: number;
  totalEarnings: number;
  byClient: { clientId: number; clientName: string; count: number; earnings: number }[];
  byDay: { date: string; count: number }[];
};


export { MasterConfigPanel };
