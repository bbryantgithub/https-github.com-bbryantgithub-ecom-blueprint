import React, { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  type AutoStatus, 
  type EvidenceSource,
  accessIssueStatuses as SHARED_ACCESS_ISSUE_STATUSES, 
  actualResultStatuses as SHARED_ACTUAL_RESULT_STATUSES 
} from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Legend, Tooltip
} from "recharts";
import {
  AlertCircle, ArrowLeft, CheckCircle, ChevronDown, ChevronRight, Circle, Clock, Code,
  Download, Edit, Eye, FileText, Filter, Flag, History, Image, LayoutGrid, MessageSquare,
  Pencil, Plus, RefreshCw, RotateCcw, Save, Search, Send, Square, Target, ThumbsUp,
  ThumbsDown, Trash2, X, XCircle, Loader2, Bug, Play, Zap, ExternalLink
} from "lucide-react";
import type { Lead, Client, Audit, AuditFinding, AnnotationData, ValidationState, ValidationIteration, ImprovementSession } from "./types";

function ValidationPanel({ 
  finding, 
  isOpen, 
  onClose 
}: { 
  finding: AuditFinding | null; 
  isOpen: boolean; 
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("settings");
  const [objective, setObjective] = useState("");
  const [expectedResult, setExpectedResult] = useState("");
  const [chatMessage, setChatMessage] = useState("");
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);

  // Fetch validation state
  const { data: stateData } = useQuery({
    queryKey: ["/api/admin/validation/findings", finding?.id, "state"],
    queryFn: async () => {
      if (!finding) return null;
      const res = await fetch(`/api/admin/validation/findings/${finding.id}/state`);
      return res.json();
    },
    enabled: !!finding,
  });

  // Fetch iterations
  const { data: iterationsData } = useQuery({
    queryKey: ["/api/admin/validation/findings", finding?.id, "iterations"],
    queryFn: async () => {
      if (!finding) return { iterations: [] };
      const res = await fetch(`/api/admin/validation/findings/${finding.id}/iterations`);
      return res.json();
    },
    enabled: !!finding,
  });

  // Fetch improvement sessions
  const { data: sessionsData } = useQuery({
    queryKey: ["/api/admin/validation/findings", finding?.id, "sessions"],
    queryFn: async () => {
      if (!finding) return { sessions: [] };
      const res = await fetch(`/api/admin/validation/findings/${finding.id}/sessions`);
      return res.json();
    },
    enabled: !!finding,
  });

  const validationState = stateData?.state as ValidationState | null;
  const iterations = (iterationsData?.iterations || []) as ValidationIteration[];
  const sessions = (sessionsData?.sessions || []) as ImprovementSession[];
  const activeSession = sessions.find(s => s.id === activeSessionId);

  // Update validation state mutation
  const updateStateMutation = useMutation({
    mutationFn: async (data: Partial<ValidationState>) => {
      if (!finding) return;
      const res = await fetch(`/api/admin/validation/findings/${finding.id}/state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation/findings", finding?.id, "state"] });
    },
  });

  // Create session mutation
  const createSessionMutation = useMutation({
    mutationFn: async () => {
      if (!finding) return;
      const res = await fetch(`/api/admin/validation/findings/${finding.id}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ objective, expectedResult }),
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation/findings", finding?.id, "sessions"] });
      if (data?.session?.id) {
        setActiveSessionId(data.session.id);
      }
      setObjective("");
      setExpectedResult("");
    },
  });

  // Add chat message mutation
  const addMessageMutation = useMutation({
    mutationFn: async () => {
      if (!activeSessionId) return;
      const res = await fetch(`/api/admin/validation/sessions/${activeSessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "user", content: chatMessage }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation/findings", finding?.id, "sessions"] });
      setChatMessage("");
    },
  });

  // Resolve session mutation
  const resolveSessionMutation = useMutation({
    mutationFn: async (status: string) => {
      if (!activeSessionId) return;
      const res = await fetch(`/api/admin/validation/sessions/${activeSessionId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation/findings", finding?.id, "sessions"] });
      setActiveSessionId(null);
    },
  });

  // Create iteration (rerun) mutation
  const createIterationMutation = useMutation({
    mutationFn: async (adjustments: string) => {
      if (!finding) return;
      const res = await fetch(`/api/admin/validation/findings/${finding.id}/iterations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          objective: validationState?.objective || objective,
          expectedResult: validationState?.expectedResult || expectedResult,
          adjustmentsMade: adjustments
        }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation/findings", finding?.id, "iterations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/validation/findings", finding?.id, "state"] });
    },
  });

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500/20 text-yellow-400",
    passed: "bg-green-500/20 text-green-400",
    failed: "bg-rose-500/20 text-rose-400",
    needs_fix: "bg-orange-500/20 text-orange-400",
    in_progress: "bg-blue-500/20 text-blue-400",
  };

  if (!finding) return null;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-[500px] sm:w-[600px] overflow-hidden flex flex-col">
        <SheetHeader className="border-b border-white/10 pb-4">
          <SheetTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Validate: {finding.featureName}
          </SheetTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline">{finding.featureId}</Badge>
            <Badge variant="outline">{finding.sector}</Badge>
            {validationState && (
              <Badge className={statusColors[validationState.status]}>
                {validationState.status}
              </Badge>
            )}
          </div>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid w-full grid-cols-3 mt-4">
            <TabsTrigger value="settings" data-testid="tab-settings">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
            <TabsTrigger value="remediation" data-testid="tab-remediation">
              <MessageSquare className="w-4 h-4 mr-2" />
              Remediation
            </TabsTrigger>
            <TabsTrigger value="iterations" data-testid="tab-iterations">
              <History className="w-4 h-4 mr-2" />
              Iterations ({iterations.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="settings" className="flex-1 overflow-auto space-y-4 mt-4">
            <Card className="border-white/10">
              <CardContent className="pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Proof Required</Label>
                    <p className="text-xs text-muted-foreground">Require evidence before passing</p>
                  </div>
                  <Switch
                    checked={validationState?.proofRequired === 1}
                    onCheckedChange={(checked) => updateStateMutation.mutate({ proofRequired: checked ? 1 : 0 })}
                    data-testid="switch-proof-required"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Screenshot Mode</Label>
                    <p className="text-xs text-muted-foreground">How screenshots are handled</p>
                  </div>
                  <Select 
                    value={validationState?.screenshotMode || "auto"} 
                    onValueChange={(v) => updateStateMutation.mutate({ screenshotMode: v as any })}
                  >
                    <SelectTrigger className="w-32" data-testid="select-screenshot-mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="auto">Auto</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Review Mode</Label>
                    <p className="text-xs text-muted-foreground">Automated or human review</p>
                  </div>
                  <Select 
                    value={validationState?.reviewMode || "auto"} 
                    onValueChange={(v) => updateStateMutation.mutate({ reviewMode: v as any })}
                  >
                    <SelectTrigger className="w-32" data-testid="select-review-mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Automated</SelectItem>
                      <SelectItem value="human">Human</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {validationState?.proofRequired === 1 && (
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div>
                      <Label className="text-sm font-medium">Proof Delivered</Label>
                      <p className="text-xs text-muted-foreground">Mark evidence as provided</p>
                    </div>
                    <Switch
                      checked={validationState?.proofDelivered === 1}
                      onCheckedChange={(checked) => updateStateMutation.mutate({ proofDelivered: checked ? 1 : 0 })}
                      data-testid="switch-proof-delivered"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-white/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Objective & Expected Result</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Objective</Label>
                  <Textarea
                    value={validationState?.objective || ""}
                    onChange={(e) => updateStateMutation.mutate({ objective: e.target.value })}
                    placeholder="What should this check accomplish?"
                    className="mt-1 h-20"
                    data-testid="input-objective"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Expected Result</Label>
                  <Textarea
                    value={validationState?.expectedResult || ""}
                    onChange={(e) => updateStateMutation.mutate({ expectedResult: e.target.value })}
                    placeholder="What does success look like?"
                    className="mt-1 h-20"
                    data-testid="input-expected-result"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="remediation" className="flex-1 flex flex-col overflow-hidden mt-4">
            {!activeSessionId && sessions.length === 0 ? (
              <Card className="border-white/10">
                <CardHeader>
                  <CardTitle className="text-sm">Start Improvement Session</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Objective</Label>
                    <Textarea
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      placeholder="What do you want to fix or improve?"
                      className="mt-1"
                      data-testid="input-session-objective"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Expected Result</Label>
                    <Textarea
                      value={expectedResult}
                      onChange={(e) => setExpectedResult(e.target.value)}
                      placeholder="What should the outcome be?"
                      className="mt-1"
                      data-testid="input-session-expected"
                    />
                  </div>
                  <Button 
                    onClick={() => createSessionMutation.mutate()}
                    disabled={!objective || !expectedResult || createSessionMutation.isPending}
                    className="w-full"
                    data-testid="button-start-session"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Start Session
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col h-full">
                {!activeSessionId && sessions.length > 0 && (
                  <div className="space-y-2 mb-4">
                    <Label className="text-sm">Previous Sessions</Label>
                    <ScrollArea className="h-32">
                      {sessions.map((session) => (
                        <div
                          key={session.id}
                          className="p-2 rounded bg-white/5 hover:bg-white/10 cursor-pointer mb-2"
                          onClick={() => setActiveSessionId(session.id)}
                          data-testid={`session-${session.id}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm truncate">{session.objective}</span>
                            <Badge className={statusColors[session.status]} variant="outline">
                              {session.status}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {session.chatHistory?.length || 0} messages
                          </div>
                        </div>
                      ))}
                    </ScrollArea>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setObjective("");
                        setExpectedResult("");
                      }}
                      data-testid="button-new-session"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      New Session
                    </Button>
                  </div>
                )}

                {activeSession && (
                  <>
                    <div className="bg-white/5 rounded-lg p-3 mb-4">
                      <div className="text-xs text-muted-foreground">Objective</div>
                      <div className="text-sm">{activeSession.objective}</div>
                      <div className="text-xs text-muted-foreground mt-2">Expected Result</div>
                      <div className="text-sm">{activeSession.expectedResult}</div>
                    </div>

                    <ScrollArea className="flex-1 mb-4">
                      <div className="space-y-3 pr-4">
                        {activeSession.chatHistory?.map((msg, idx) => (
                          <div 
                            key={idx}
                            className={`p-3 rounded-lg ${
                              msg.role === "user" 
                                ? "bg-primary/20 ml-8" 
                                : msg.role === "assistant"
                                ? "bg-white/10 mr-8"
                                : "bg-yellow-500/10 text-center text-xs"
                            }`}
                          >
                            <div className="text-xs text-muted-foreground mb-1">
                              {msg.role === "user" ? "You" : msg.role === "assistant" ? "System" : "Info"}
                            </div>
                            <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>

                    {activeSession.status === "in_progress" && (
                      <>
                        <div className="flex gap-2 mb-2">
                          <Textarea
                            value={chatMessage}
                            onChange={(e) => setChatMessage(e.target.value)}
                            placeholder="Describe what to fix or adjust..."
                            className="flex-1"
                            data-testid="input-chat-message"
                          />
                          <Button 
                            size="icon"
                            onClick={() => addMessageMutation.mutate()}
                            disabled={!chatMessage || addMessageMutation.isPending}
                            data-testid="button-send-message"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 text-green-400 border-green-500/30"
                            onClick={() => resolveSessionMutation.mutate("passed")}
                            data-testid="button-resolve-passed"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Mark Passed
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 text-rose-400 border-rose-500/30"
                            onClick={() => resolveSessionMutation.mutate("failed")}
                            data-testid="button-resolve-failed"
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Mark Failed
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => createIterationMutation.mutate(chatMessage || "Manual rerun")}
                            disabled={createIterationMutation.isPending}
                            data-testid="button-rerun"
                          >
                            <RotateCcw className="w-4 h-4 mr-2" />
                            Rerun
                          </Button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="iterations" className="flex-1 overflow-auto mt-4">
            <ScrollArea className="h-full">
              {iterations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No iterations yet. Start a remediation session to begin.
                </div>
              ) : (
                <div className="space-y-3">
                  {iterations.map((iter) => (
                    <Card key={iter.id} className="border-white/10">
                      <CardContent className="pt-4">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline">Iteration #{iter.iterationNumber}</Badge>
                          <Badge className={iter.passed ? "bg-green-500/20 text-green-400" : "bg-rose-500/20 text-rose-400"}>
                            {iter.passed ? "Passed" : "Failed"}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                          <div>
                            <span className="text-muted-foreground">Score:</span>{" "}
                            <span className={iter.score > iter.previousScore ? "text-green-400" : iter.score < iter.previousScore ? "text-rose-400" : ""}>
                              {iter.score}
                            </span>
                            {iter.previousScore !== iter.score && (
                              <span className="text-muted-foreground ml-1">
                                ({iter.score > iter.previousScore ? "+" : ""}{iter.score - iter.previousScore})
                              </span>
                            )}
                          </div>
                          <div className="text-muted-foreground text-xs">
                            {new Date(iter.createdAt).toLocaleString()}
                          </div>
                        </div>
                        {iter.adjustmentsMade && (
                          <div className="text-xs bg-white/5 rounded p-2 mt-2">
                            <span className="text-muted-foreground">Adjustments:</span>{" "}
                            {iter.adjustmentsMade}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

function AuditComparisonChart({ auditId }: { auditId: number }) {
  const { data: comparison, isLoading } = useQuery({
    queryKey: [`/api/admin/audits/${auditId}/compare`],
    queryFn: async () => {
      const res = await fetch(`/api/admin/audits/${auditId}/compare`, { credentials: "include" });
      const data = await res.json();
      if (!data.success) return null;
      return data;
    },
    staleTime: 30000,
  });

  if (isLoading) return <div className="text-center py-4 text-muted-foreground">Loading comparison...</div>;
  if (!comparison) return null;

  const chartData = comparison.comparison.slice(0, 16).map((c: any) => ({
    sector: c.sector.length > 15 ? c.sector.substring(0, 13) + "..." : c.sector,
    fullSector: c.sector,
    current: c.current,
    previous: c.previous,
  }));

  return (
    <div className="bg-white/5 rounded-lg p-4 border border-white/10">
      <h3 className="font-medium mb-1 flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-cyan-400" />
        Audit Comparison: Legacy vs Current
      </h3>
      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
          Current ({comparison.currentAudit.grade || '-'} — {comparison.currentAudit.score || 0}%)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-orange-400 inline-block" />
          Legacy ({comparison.previousAudit.grade || '-'} — {comparison.previousAudit.score || 0}%)
        </span>
        <span className="ml-auto">
          {comparison.summary.improved} improved · {comparison.summary.declined} declined · {comparison.summary.unchanged} unchanged
        </span>
      </div>
      <div className="w-full" style={{ height: 350 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={chartData}>
            <PolarGrid stroke="#333" />
            <PolarAngleAxis dataKey="sector" tick={{ fill: '#aaa', fontSize: 9 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#666', fontSize: 9 }} />
            <Radar name="Current" dataKey="current" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.3} />
            <Radar name="Legacy" dataKey="previous" stroke="#fb923c" fill="#fb923c" fillOpacity={0.15} strokeDasharray="5 5" />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
        {comparison.comparison.map((c: any) => {
          const change = c.change;
          return (
            <div key={c.sector} className="bg-black/20 rounded px-2 py-1 text-xs flex justify-between items-center">
              <span className="truncate mr-1">{c.sector}</span>
              <span className={change > 0 ? 'text-green-400' : change < 0 ? 'text-rose-400' : 'text-gray-400'}>
                {change > 0 ? `+${change}` : change === 0 ? '=' : change}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EvidenceCell({ finding, compact = false }: { finding: AuditFinding; compact?: boolean }) {
  const [showPreview, setShowPreview] = useState(false);
  
  const sourceLabels: Record<string, { label: string; color: string }> = {
    dom_detection: { label: "DOM", color: "bg-blue-500/20 text-blue-400" },
    api_response: { label: "API", color: "bg-purple-500/20 text-purple-400" },
    screenshot_analysis: { label: "Screenshot", color: "bg-cyan-500/20 text-cyan-400" },
    manual_input: { label: "Manual", color: "bg-orange-500/20 text-orange-400" },
    html_content: { label: "HTML", color: "bg-green-500/20 text-green-400" },
    network_request: { label: "Network", color: "bg-pink-500/20 text-pink-400" },
    javascript_check: { label: "JS", color: "bg-yellow-500/20 text-yellow-400" },
  };
  
  const source = finding.evidenceSource || "dom_detection";
  const sourceInfo = sourceLabels[source] || sourceLabels.dom_detection;
  
  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {finding.screenshotPath && (
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogTrigger asChild>
              <button className="relative w-10 h-10 bg-black/30 rounded border border-white/10 overflow-hidden hover:border-primary/50 transition-colors">
                <img 
                  src={`/api/screenshots/${encodeURIComponent(finding.screenshotPath)}`}
                  alt="Evidence"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 hover:opacity-100 transition-opacity">
                  <Eye className="w-4 h-4" />
                </div>
              </button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>{finding.featureName} - Evidence Screenshot</DialogTitle>
              </DialogHeader>
              <img 
                src={`/api/screenshots/${encodeURIComponent(finding.screenshotPath)}`}
                alt="Full evidence"
                className="w-full rounded-lg"
              />
            </DialogContent>
          </Dialog>
        )}
        {finding.evidence && (
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted-foreground truncate max-w-[200px]" title={finding.evidence}>
              {finding.evidence.slice(0, 50)}{finding.evidence.length > 50 ? "..." : ""}
            </div>
          </div>
        )}
        {!finding.screenshotPath && !finding.evidence && (
          <span className="text-xs text-muted-foreground">No evidence</span>
        )}
      </div>
    );
  }
  
  return (
    <div className="space-y-2">
      {finding.screenshotPath && (
        <div className="relative bg-black/30 rounded-lg overflow-hidden">
          <img 
            src={`/api/screenshots/${encodeURIComponent(finding.screenshotPath)}`}
            alt={`Screenshot showing ${finding.featureName}`}
            className="max-w-full max-h-64 object-contain mx-auto"
          />
        </div>
      )}
      {finding.evidence && (
        <pre className="text-xs bg-black/30 rounded p-2 overflow-x-auto max-h-40 whitespace-pre-wrap">
          {finding.evidence}
        </pre>
      )}
    </div>
  );
}

function SourceBadge({ finding }: { finding: AuditFinding }) {
  const sourceLabels: Record<string, { label: string; color: string }> = {
    dom_detection: { label: "DOM", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
    api_response: { label: "API", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
    screenshot_analysis: { label: "Screenshot", color: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
    manual_input: { label: "Manual", color: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
    html_content: { label: "HTML", color: "bg-green-500/20 text-green-400 border-green-500/30" },
    network_request: { label: "Network", color: "bg-pink-500/20 text-pink-400 border-pink-500/30" },
    javascript_check: { label: "JS", color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  };
  
  const source = finding.evidenceSource || "dom_detection";
  const sourceInfo = sourceLabels[source] || sourceLabels.dom_detection;
  
  return (
    <div className="flex flex-col gap-1">
      <Badge className={`${sourceInfo.color} text-xs`}>{sourceInfo.label}</Badge>
      <Badge variant="outline" className="text-xs">{finding.tier}</Badge>
    </div>
  );
}

function AnnotationModal({ 
  finding, 
  isOpen, 
  onClose, 
  onSave 
}: { 
  finding: AuditFinding; 
  isOpen: boolean; 
  onClose: () => void;
  onSave: (data: { annotations: AnnotationData[]; manualScore: number; overrideReason: string; status: string; reviewerId?: number }) => void;
}) {
  const [annotations, setAnnotations] = useState<AnnotationData[]>(finding.annotations || []);
  const [manualScore, setManualScore] = useState<number>(finding.manualScore ?? finding.score);
  const [overrideReason, setOverrideReason] = useState(finding.overrideReason || "");
  const [status, setStatus] = useState<string>(finding.manualStatus || "pending");
  const [drawingTool, setDrawingTool] = useState<"circle" | "rectangle" | "text">("circle");
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [selectedReviewerId, setSelectedReviewerId] = useState<number | undefined>(finding.reviewerId ?? undefined);
  
  const { data: reviewersData } = useQuery({
    queryKey: ["/api/admin/reviewers/active"],
    queryFn: async () => {
      const res = await fetch("/api/admin/reviewers/active", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch reviewers");
      return res.json();
    }
  });
  
  const activeReviewers = reviewersData?.reviewers || [];
  
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
  };
  
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setStartPos({ x, y });
    setIsDrawing(true);
  };
  
  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !startPos) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const endX = ((e.clientX - rect.left) / rect.width) * 100;
    const endY = ((e.clientY - rect.top) / rect.height) * 100;
    
    const newAnnotation: AnnotationData = {
      id: `ann-${Date.now()}`,
      type: drawingTool,
      x: Math.min(startPos.x, endX),
      y: Math.min(startPos.y, endY),
      width: Math.abs(endX - startPos.x),
      height: Math.abs(endY - startPos.y),
      color: "#22c55e",
      label: "",
      note: ""
    };
    
    if (drawingTool === "circle") {
      newAnnotation.radius = Math.max(newAnnotation.width!, newAnnotation.height!) / 2;
      newAnnotation.x = (startPos.x + endX) / 2;
      newAnnotation.y = (startPos.y + endY) / 2;
    }
    
    setAnnotations([...annotations, newAnnotation]);
    setIsDrawing(false);
    setStartPos(null);
  };
  
  const removeAnnotation = (id: string) => {
    setAnnotations(annotations.filter(a => a.id !== id));
  };
  
  const updateAnnotationNote = (id: string, note: string) => {
    setAnnotations(annotations.map(a => a.id === id ? { ...a, note } : a));
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="w-5 h-5" />
            Manual Review: {finding.featureName}
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm text-muted-foreground">Drawing Tool:</span>
              <Button
                size="sm"
                variant={drawingTool === "circle" ? "default" : "outline"}
                onClick={() => setDrawingTool("circle")}
              >
                <Circle className="w-4 h-4 mr-1" /> Circle
              </Button>
              <Button
                size="sm"
                variant={drawingTool === "rectangle" ? "default" : "outline"}
                onClick={() => setDrawingTool("rectangle")}
              >
                <Square className="w-4 h-4 mr-1" /> Rectangle
              </Button>
            </div>
            
            {finding.screenshotPath ? (
              <div 
                className="relative bg-black/30 rounded-lg overflow-hidden cursor-crosshair select-none"
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
              >
                <img 
                  src={`/api/screenshots/${encodeURIComponent(finding.screenshotPath)}`}
                  alt={`Screenshot for ${finding.featureName}`}
                  className="max-w-full"
                  onLoad={handleImageLoad}
                  draggable={false}
                />
                <svg 
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {annotations.map((ann) => (
                    ann.type === "circle" ? (
                      <circle
                        key={ann.id}
                        cx={ann.x}
                        cy={ann.y}
                        r={ann.radius || 5}
                        fill="none"
                        stroke={ann.color}
                        strokeWidth="0.5"
                      />
                    ) : (
                      <rect
                        key={ann.id}
                        x={ann.x}
                        y={ann.y}
                        width={ann.width || 10}
                        height={ann.height || 10}
                        fill="none"
                        stroke={ann.color}
                        strokeWidth="0.5"
                      />
                    )
                  ))}
                </svg>
              </div>
            ) : (
              <div className="bg-black/30 rounded-lg p-8 text-center text-muted-foreground">
                No screenshot available. Run a new audit to capture evidence.
              </div>
            )}
            
            {annotations.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Annotations ({annotations.length})</div>
                {annotations.map((ann, idx) => (
                  <div key={ann.id} className="flex items-start gap-2 bg-white/5 rounded p-2">
                    <Badge variant="outline" className="text-xs">
                      {idx + 1}. {ann.type}
                    </Badge>
                    <Input
                      placeholder="Add note for this annotation..."
                      value={ann.note || ""}
                      onChange={(e) => updateAnnotationNote(ann.id, e.target.value)}
                      className="flex-1 text-sm h-8"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-rose-400 h-8"
                      onClick={() => removeAnnotation(ann.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Detection Result</Label>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={finding.autoStatus === "detected" ? "bg-green-500/20 text-green-400" : "bg-rose-500/20 text-rose-400"}>
                  Auto: {finding.autoStatus}
                </Badge>
                <Badge variant="outline">{finding.tier}</Badge>
              </div>
            </div>
            
            <div>
              <Label className="text-sm font-medium">Auto Score</Label>
              <div className="text-lg font-bold mt-1">{finding.score} / {finding.maxScore}</div>
            </div>
            
            <div className="border-t border-white/10 pt-4">
              <Label className="text-sm font-medium">Manual Review</Label>
            </div>
            
            <div>
              <Label htmlFor="manual-status" className="text-sm">Review Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="manual-status" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="scanned">Scanned (Ready for Review)</SelectItem>
                  <SelectItem value="needs_review">Needs More Review</SelectItem>
                  <SelectItem value="in_review">In Review</SelectItem>
                  <SelectItem value="approved">Approved (Verified)</SelectItem>
                  <SelectItem value="rejected">Rejected (Invalid)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="manual-score" className="text-sm">Manual Score (Override)</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  id="manual-score"
                  type="number"
                  min={0}
                  max={finding.maxScore}
                  value={manualScore}
                  onChange={(e) => setManualScore(parseInt(e.target.value) || 0)}
                  className="w-24"
                />
                <span className="text-muted-foreground">/ {finding.maxScore}</span>
              </div>
            </div>
            
            <div>
              <Label htmlFor="override-reason" className="text-sm">Override Reason / Comments</Label>
              <Textarea
                id="override-reason"
                placeholder="Explain why you're overriding the automatic detection..."
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                className="mt-1"
                rows={3}
              />
            </div>
            
            <div>
              <Label htmlFor="reviewer-select" className="text-sm">Reviewer (for payment tracking)</Label>
              <Select
                value={selectedReviewerId?.toString() || ""}
                onValueChange={(val) => setSelectedReviewerId(val ? parseInt(val) : undefined)}
              >
                <SelectTrigger className="mt-1" data-testid="select-reviewer">
                  <SelectValue placeholder="Select reviewer..." />
                </SelectTrigger>
                <SelectContent>
                  {activeReviewers.map((r: any) => (
                    <SelectItem key={r.id} value={r.id.toString()}>
                      {r.displayName} ({r.location || 'Unknown location'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {finding.reviewerName && (
                <p className="text-xs text-muted-foreground mt-1">
                  Previously reviewed by: {finding.reviewerName}
                </p>
              )}
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button
                className="flex-1"
                onClick={() => onSave({ 
                  annotations, 
                  manualScore, 
                  overrideReason,
                  status,
                  reviewerId: selectedReviewerId
                })}
                data-testid="btn-save-review"
              >
                <Save className="w-4 h-4 mr-1" /> Save Review
              </Button>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FindingsViewer({ auditId, onBack }: { auditId: number; onBack: () => void }) {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSector, setFilterSector] = useState<string>("all");
  const [filterAutoStatus, setFilterAutoStatus] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [noteForId, setNoteForId] = useState<number | null>(null);
  const [validationFinding, setValidationFinding] = useState<AuditFinding | null>(null);
  const [viewMode, setViewMode] = useState<"table" | "cards" | "sector">("table");
  const [activeSector, setActiveSector] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkAction, setBulkAction] = useState<string>("");
  const [annotatingFinding, setAnnotatingFinding] = useState<AuditFinding | null>(null);
  const [flaggingFinding, setFlaggingFinding] = useState<AuditFinding | null>(null);
  const [flagIssueType, setFlagIssueType] = useState<string>("inaccurate");
  const [flagDescription, setFlagDescription] = useState("");
  const [flagExpected, setFlagExpected] = useState("");
  const [flagPriority, setFlagPriority] = useState<string>("medium");

  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/audits", auditId, "findings"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/audits/${auditId}/findings`);
      const data = await res.json();
      return { findings: data.findings as AuditFinding[], audit: data.audit as Audit };
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ findingId, status, notes }: { findingId: number; status: string; notes?: string }) => {
      const res = await fetch(`/api/admin/findings/${findingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", auditId, "findings"] });
    },
  });

  const batchUpdateMutation = useMutation({
    mutationFn: async ({ findingIds, status }: { findingIds: number[]; status: string }) => {
      const res = await fetch("/api/admin/findings/batch-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ findingIds, status }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", auditId, "findings"] });
    },
  });

  const annotationMutation = useMutation({
    mutationFn: async ({ 
      findingId, 
      annotations, 
      manualScore, 
      overrideReason,
      status,
      reviewerId
    }: { 
      findingId: number; 
      annotations: AnnotationData[]; 
      manualScore: number; 
      overrideReason: string;
      status: string;
      reviewerId?: number;
    }) => {
      const res = await fetch(`/api/admin/findings/${findingId}/annotate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          annotations, 
          manualScore, 
          manualOverride: 1,
          overrideReason,
          status,
          reviewerId
        }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", auditId, "findings"] });
      setAnnotatingFinding(null);
    },
  });

  const [retestingIds, setRetestingIds] = useState<Set<number>>(new Set());
  const [retestingSector, setRetestingSector] = useState<string | null>(null);

  const retestFindingMutation = useMutation({
    mutationFn: async ({ findingId }: { findingId: number }) => {
      setRetestingIds(prev => new Set(prev).add(findingId));
      const res = await fetch(`/api/admin/findings/${findingId}/retest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", auditId, "findings"] });
    },
    onSettled: (_, __, { findingId }) => {
      setRetestingIds(prev => {
        const next = new Set(prev);
        next.delete(findingId);
        return next;
      });
    },
  });

  const { data: verificationCounts } = useQuery({
    queryKey: ["/api/admin/audits", auditId, "verification-counts"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/audits/${auditId}/verification-counts`);
      const data = await res.json();
      return data.counts as Record<string, { total: number; correct: number; auditIds: number[] }>;
    },
  });

  const flagIssueMutation = useMutation({
    mutationFn: async ({ finding, issueType, description, expectedResult, priority }: { 
      finding: AuditFinding; issueType: string; description: string; expectedResult: string; priority: string 
    }) => {
      const res = await fetch("/api/admin/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          featureId: finding.featureId,
          findingId: finding.id,
          auditId,
          targetUrl: data?.audit?.targetUrl || "",
          issueType,
          description,
          expectedResult,
          actualResult: `Auto-status: ${finding.autoStatus}, Score: ${finding.score}/${finding.maxScore}, Evidence: ${finding.evidence?.slice(0, 200) || 'none'}`,
          priority,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.error || "Failed to flag issue");
      return result;
    },
    onSuccess: () => {
      setFlaggingFinding(null);
      setFlagDescription("");
      setFlagExpected("");
      setFlagIssueType("inaccurate");
      setFlagPriority("medium");
    },
  });

  const verifyFindingMutation = useMutation({
    mutationFn: async ({ findingId, verifiedCorrect }: { findingId: number; verifiedCorrect: boolean }) => {
      const res = await fetch(`/api/admin/findings/${findingId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verifiedCorrect }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", auditId, "verification-counts"] });
    },
  });

  const retestSectorMutation = useMutation({
    mutationFn: async ({ sector }: { sector: string }) => {
      setRetestingSector(sector);
      const res = await fetch(`/api/admin/audits/${auditId}/retest-sector`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sector }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits", auditId, "findings"] });
    },
    onSettled: () => {
      setRetestingSector(null);
    },
  });

  if (isLoading) return <div className="text-center py-8">Loading findings...</div>;

  const findings = data?.findings || [];
  const audit = data?.audit;
  
  const sectors = Array.from(new Set(findings.map(f => f.sector)));
  
  const filteredFindings = findings.filter(f => {
    if (filterStatus !== "all" && f.manualStatus !== filterStatus) return false;
    if (filterSector !== "all" && f.sector !== filterSector) return false;
    if (filterAutoStatus === "actual_results") {
      if (!SHARED_ACTUAL_RESULT_STATUSES.includes(f.autoStatus as AutoStatus)) return false;
    } else if (filterAutoStatus === "access_issues") {
      if (!SHARED_ACCESS_ISSUE_STATUSES.includes(f.autoStatus as AutoStatus)) return false;
    } else if (filterAutoStatus !== "all" && f.autoStatus !== filterAutoStatus) {
      return false;
    }
    return true;
  }).sort((a, b) => {
    const statusPriority: Record<string, number> = { needs_review: 0, pending: 1, in_review: 2, scanned: 3, rejected: 4, approved: 5 };
    const aPriority = statusPriority[a.manualStatus] ?? 3;
    const bPriority = statusPriority[b.manualStatus] ?? 3;
    if (aPriority !== bPriority) return aPriority - bPriority;
    return (a.sector || '').localeCompare(b.sector || '');
  });
  
  const accessIssues = findings.filter(f => SHARED_ACCESS_ISSUE_STATUSES.includes(f.autoStatus as AutoStatus));
  const actualResults = findings.filter(f => SHARED_ACTUAL_RESULT_STATUSES.includes(f.autoStatus as AutoStatus));

  const groupedBySector = filteredFindings.reduce((acc, f) => {
    if (!acc[f.sector]) acc[f.sector] = [];
    acc[f.sector].push(f);
    return acc;
  }, {} as Record<string, AuditFinding[]>);

  const pendingFindings = findings.filter(f => f.manualStatus === "pending");
  const humanReviewFindings = findings.filter(f => f.requiresHuman && f.manualStatus === "pending");
  const manualOnlyFindings = findings.filter(f => f.autoStatus === "manual_only");
  const needsReviewFindings = findings.filter(f => f.manualStatus === "needs_review");
  const autoScoredFindings = findings.filter(f => f.autoStatus === "detected" || f.autoStatus === "not_detected" || f.autoStatus === "partial");
  const approvedCount = findings.filter(f => f.manualStatus === "approved").length;
  const rejectedCount = findings.filter(f => f.manualStatus === "rejected").length;

  const statusColors: Record<string, string> = {
    pending: "bg-gray-500/20 text-gray-400 border-gray-500/30",
    scanned: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    needs_review: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    in_review: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    approved: "bg-green-500/20 text-green-400 border-green-500/30",
    rejected: "bg-rose-500/20 text-rose-400 border-rose-500/30",
  };
  
  const statusLabels: Record<string, string> = {
    pending: "Pending",
    scanned: "Scanned",
    needs_review: "Needs Review",
    in_review: "In Review",
    approved: "Approved",
    rejected: "Rejected",
  };

  const autoStatusColors: Record<string, { text: string; bg: string; label: string }> = {
    pending: { text: "text-gray-400", bg: "bg-gray-500/20", label: "Pending" },
    passed: { text: "text-green-400", bg: "bg-green-500/20", label: "Passed" },
    failed: { text: "text-rose-400", bg: "bg-rose-500/20", label: "Failed" },
    blocked: { text: "text-orange-400", bg: "bg-orange-500/20", label: "Blocked" },
    no_access: { text: "text-yellow-400", bg: "bg-yellow-500/20", label: "No Access" },
    timeout: { text: "text-purple-400", bg: "bg-purple-500/20", label: "Timeout" },
    rate_limited: { text: "text-amber-400", bg: "bg-amber-500/20", label: "Rate Limited" },
    bot_detected: { text: "text-red-400", bg: "bg-red-500/20", label: "Bot Detected" },
    dns_error: { text: "text-pink-400", bg: "bg-pink-500/20", label: "DNS Error" },
    error: { text: "text-red-400", bg: "bg-red-500/20", label: "Error" },
    skipped: { text: "text-slate-400", bg: "bg-slate-500/20", label: "Skipped" },
    manual_only: { text: "text-orange-400", bg: "bg-orange-500/20", label: "Manual Only" },
  };
  
  const toggleSelection = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };
  
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredFindings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredFindings.map(f => f.id)));
    }
  };
  
  const handleBulkAction = () => {
    if (!bulkAction || selectedIds.size === 0) return;
    batchUpdateMutation.mutate({ 
      findingIds: Array.from(selectedIds), 
      status: bulkAction 
    });
    setSelectedIds(new Set());
    setBulkAction("");
  };

  const passedCount = findings.filter(f => f.autoStatus === "detected").length;
  const failedCount = findings.filter(f => f.autoStatus === "not_detected").length;
  const manualReviewRequired = findings.filter(f => f.requiresHuman || f.tier === "T2-FLAG" || f.tier === "T3-HUMAN").length;
  const withScreenshot = findings.filter(f => f.screenshotPath).length;
  const withEvidence = findings.filter(f => f.evidence || f.screenshotPath).length;
  const fullyReviewed = findings.filter(f => f.manualStatus === "approved" || f.manualStatus === "rejected").length;
  const completionPercent = findings.length > 0 ? Math.round((fullyReviewed / findings.length) * 100) : 0;
  
  const checkEvidenceComplete = (finding: AuditFinding) => {
    const hasScreenshot = !!finding.screenshotPath;
    const hasEvidence = !!finding.evidence;
    const hasAutoResult = finding.autoStatus === "detected" || finding.autoStatus === "not_detected";
    return { 
      complete: hasScreenshot || (hasEvidence && hasAutoResult), 
      hasScreenshot, 
      hasEvidence,
      hasAutoResult
    };
  };
  
  const incompleteEvidence = findings.filter(f => !checkEvidenceComplete(f).complete).length;
  const readyForApproval = findings.filter(f => {
    const ev = checkEvidenceComplete(f);
    return ev.complete && f.manualStatus !== "approved" && f.manualStatus !== "rejected";
  }).length;
  
  const sectorStats = sectors.map(sector => {
    const sectorFindings = findings.filter(f => f.sector === sector);
    const reviewed = sectorFindings.filter(f => f.manualStatus === "approved" || f.manualStatus === "rejected").length;
    const manualOnly = sectorFindings.filter(f => f.autoStatus === "manual_only").length;
    const needsReview = sectorFindings.filter(f => f.manualStatus === "needs_review").length;
    return {
      sector,
      total: sectorFindings.length,
      reviewed,
      pending: sectorFindings.filter(f => f.manualStatus === "pending").length,
      passed: sectorFindings.filter(f => f.autoStatus === "detected").length,
      failed: sectorFindings.filter(f => f.autoStatus === "not_detected").length,
      manualOnly,
      needsReview,
      completion: sectorFindings.length > 0 ? Math.round((reviewed / sectorFindings.length) * 100) : 0
    };
  }).sort((a, b) => b.needsReview - a.needsReview || a.completion - b.completion);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack} data-testid="button-back-findings">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Audits
          </Button>
          <h2 className="text-xl font-display">
            Audit Review: {audit?.targetUrl && new URL(audit.targetUrl).hostname}
          </h2>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-emerald-400 border-emerald-500/30"
            onClick={async () => {
              try {
                const res = await fetch(`/api/admin/audits/${auditId}/report`);
                const data = await res.json();
                if (data.success) {
                  const blob = new Blob([JSON.stringify(data.report, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `audit-report-${audit?.targetUrl ? new URL(audit.targetUrl).hostname : 'unknown'}-${new Date().toISOString().split('T')[0]}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }
              } catch (error) {
                console.error('Failed to generate report:', error);
              }
            }}
            data-testid="button-download-report"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="border-white/10 bg-gradient-to-br from-blue-500/10 to-blue-600/5">
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{findings.length}</div>
            <div className="text-xs text-muted-foreground">Total Features</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-gradient-to-br from-green-500/10 to-green-600/5">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-400">{autoScoredFindings.length}</div>
            <div className="text-xs text-muted-foreground">Auto-Scored</div>
          </CardContent>
        </Card>
        <Card className={`border-white/10 ${needsReviewFindings.length > 0 ? 'bg-gradient-to-br from-orange-500/10 to-orange-600/5 border-orange-500/30 ring-1 ring-orange-500/20' : 'bg-gradient-to-br from-gray-500/10 to-gray-600/5'}`}
          data-testid="card-manual-review-count"
        >
          <CardContent className="p-4">
            <div className={`text-2xl font-bold ${needsReviewFindings.length > 0 ? 'text-orange-400' : 'text-gray-400'}`}>{needsReviewFindings.length}</div>
            <div className="text-xs text-muted-foreground">Needs Manual Review</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-gradient-to-br from-emerald-500/10 to-emerald-600/5">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-emerald-400">{approvedCount}</div>
            <div className="text-xs text-muted-foreground">Approved</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-gradient-to-br from-rose-500/10 to-rose-600/5">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-rose-400">{rejectedCount}</div>
            <div className="text-xs text-muted-foreground">Rejected</div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-gradient-to-br from-cyan-500/10 to-cyan-600/5">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-cyan-400">{completionPercent}%</div>
            <div className="text-xs text-muted-foreground">Review Complete</div>
          </CardContent>
        </Card>
      </div>
      
      {needsReviewFindings.length > 0 && (
        <Card className="border-orange-500/30 bg-gradient-to-r from-orange-500/5 to-amber-500/5" data-testid="card-manual-review-banner">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-500/20 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <h3 className="font-medium text-orange-300">{needsReviewFindings.length} features need manual review</h3>
                  <p className="text-sm text-muted-foreground">
                    {autoScoredFindings.length} features were auto-scored. The remaining {needsReviewFindings.length} require a human reviewer to score, add evidence, and approve.
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                className="bg-orange-500/20 text-orange-300 border border-orange-500/30 hover:bg-orange-500/30"
                onClick={() => { setFilterStatus("needs_review"); setFilterAutoStatus("all"); }}
                data-testid="button-show-manual-review"
              >
                Show Manual Items
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className={`border-white/10 ${incompleteEvidence > 0 ? 'bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20' : 'bg-gradient-to-br from-green-500/10 to-green-600/5'}`}>
          <CardContent className="p-3 flex items-center gap-3">
            {incompleteEvidence > 0 ? (
              <AlertCircle className="w-5 h-5 text-amber-400" />
            ) : (
              <CheckCircle className="w-5 h-5 text-green-400" />
            )}
            <div>
              <div className="text-lg font-bold">{incompleteEvidence > 0 ? incompleteEvidence : 'All'}</div>
              <div className="text-xs text-muted-foreground">{incompleteEvidence > 0 ? 'Missing Evidence' : 'Evidence Complete'}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-gradient-to-br from-blue-500/10 to-blue-600/5">
          <CardContent className="p-3 flex items-center gap-3">
            <Target className="w-5 h-5 text-blue-400" />
            <div>
              <div className="text-lg font-bold">{readyForApproval}</div>
              <div className="text-xs text-muted-foreground">Ready for Approval</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-gradient-to-br from-violet-500/10 to-violet-600/5">
          <CardContent className="p-3 flex items-center gap-3">
            <Image className="w-5 h-5 text-violet-400" />
            <div>
              <div className="text-lg font-bold">{withScreenshot}/{findings.length}</div>
              <div className="text-xs text-muted-foreground">With Screenshots</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-gradient-to-br from-teal-500/10 to-teal-600/5">
          <CardContent className="p-3 flex items-center gap-3">
            <Code className="w-5 h-5 text-teal-400" />
            <div>
              <div className="text-lg font-bold">{withEvidence}/{findings.length}</div>
              <div className="text-xs text-muted-foreground">With Evidence Data</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-white/10">
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <LayoutGrid className="w-4 h-4" />
              Review Workflow Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center p-4 bg-gray-500/10 rounded-lg border border-gray-500/20" data-testid="card-review-not-started">
                <div className="text-3xl font-bold text-gray-400" data-testid="text-review-not-started">{findings.filter(f => f.manualStatus === 'pending').length}</div>
                <div className="text-sm text-muted-foreground">Not Started</div>
                <div className="w-full h-1 bg-gray-500/20 rounded mt-2">
                  <div className="h-full bg-gray-400 rounded" data-testid="bar-review-not-started" style={{ width: `${findings.length > 0 ? (findings.filter(f => f.manualStatus === 'pending').length / findings.length * 100) : 0}%` }} />
                </div>
              </div>
              <div className="text-center p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20" data-testid="card-review-in-progress">
                <div className="text-3xl font-bold text-yellow-400" data-testid="text-review-in-progress">{findings.filter(f => f.manualStatus === 'in_review' || f.manualStatus === 'needs_review' || f.manualStatus === 'scanned').length}</div>
                <div className="text-sm text-muted-foreground">In Progress</div>
                <div className="w-full h-1 bg-yellow-500/20 rounded mt-2">
                  <div className="h-full bg-yellow-400 rounded" data-testid="bar-review-in-progress" style={{ width: `${findings.length > 0 ? (findings.filter(f => f.manualStatus === 'in_review' || f.manualStatus === 'needs_review' || f.manualStatus === 'scanned').length / findings.length * 100) : 0}%` }} />
                </div>
              </div>
              <div className="text-center p-4 bg-emerald-500/10 rounded-lg border border-emerald-500/20" data-testid="card-review-completed">
                <div className="text-3xl font-bold text-emerald-400" data-testid="text-review-completed">{findings.filter(f => f.manualStatus === 'approved' || f.manualStatus === 'rejected').length}</div>
                <div className="text-sm text-muted-foreground">Completed</div>
                <div className="w-full h-1 bg-emerald-500/20 rounded mt-2">
                  <div className="h-full bg-emerald-400 rounded" data-testid="bar-review-completed" style={{ width: `${completionPercent}%` }} />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Overall Progress</span>
              <span className="font-bold text-emerald-400" data-testid="text-review-overall-percent">{completionPercent}%</span>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all" data-testid="bar-review-overall" style={{ width: `${completionPercent}%` }} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="w-4 h-4" />
              Sector Review Coverage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]" data-testid="chart-sector-review-coverage">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={sectorStats.slice(0, 12).map(s => ({
                  sector: s.sector.length > 15 ? s.sector.substring(0, 12) + '...' : s.sector,
                  completion: s.completion,
                  passed: s.total > 0 ? Math.round((s.passed / s.total) * 100) : 0,
                  failed: s.total > 0 ? Math.round((s.failed / s.total) * 100) : 0
                }))}>
                  <PolarGrid stroke="#333" />
                  <PolarAngleAxis dataKey="sector" tick={{ fill: '#888', fontSize: 10 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#666', fontSize: 9 }} />
                  <Radar name="Review Complete" dataKey="completion" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                  <Radar name="Pass Rate" dataKey="passed" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                  <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #333' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Card className="border-white/10">
        <CardHeader className="py-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Target className="w-4 h-4" />
            Sector Progress ({sectors.length} sectors)
          </CardTitle>
        </CardHeader>
        <CardContent className="py-2">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-48 overflow-y-auto">
            {sectorStats.map(s => (
              <div 
                key={s.sector} 
                className={`p-2 rounded border cursor-pointer hover:bg-white/5 transition-colors ${filterSector === s.sector ? 'border-primary bg-primary/10' : 'border-white/10'}`}
                onClick={() => setFilterSector(filterSector === s.sector ? 'all' : s.sector)}
              >
                <div className="text-xs font-medium truncate" title={s.sector}>{s.sector}</div>
                <div className="flex items-center gap-1 mt-1">
                  <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 transition-all" 
                      style={{ width: `${s.completion}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{s.completion}%</span>
                </div>
                <div className="flex gap-1 mt-1 text-xs flex-wrap">
                  <span className="text-green-400">{s.passed}P</span>
                  <span className="text-rose-400">{s.failed}F</span>
                  {s.needsReview > 0 && <span className="text-orange-400">{s.needsReview}M</span>}
                  {s.pending > 0 && <span className="text-yellow-400">{s.pending}?</span>}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      <div className="flex items-center gap-2 text-sm flex-wrap">
        {humanReviewFindings.length > 0 && (
          <Badge variant="outline" className="text-purple-400 border-purple-500/30 bg-purple-500/10">
            {humanReviewFindings.length} need human review
          </Badge>
        )}
        <Badge variant="outline" className="text-yellow-400">{pendingFindings.length} pending</Badge>
        <Badge variant="outline" className="text-green-400">{approvedCount} approved</Badge>
        <Badge variant="outline" className="text-rose-400">{rejectedCount} rejected</Badge>
        {accessIssues.length > 0 && (
          <Badge variant="outline" className="text-orange-400 border-orange-500/30 bg-orange-500/10">
            {accessIssues.length} access issues ({Math.round(accessIssues.length / findings.length * 100)}%)
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-40" data-testid="filter-status">
              <SelectValue placeholder="Review Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Review Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="scanned">Scanned</SelectItem>
              <SelectItem value="needs_review">Needs Review</SelectItem>
              <SelectItem value="in_review">In Review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterSector} onValueChange={setFilterSector}>
            <SelectTrigger className="w-48" data-testid="filter-sector">
              <SelectValue placeholder="Sector" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sectors</SelectItem>
              {sectors.map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterAutoStatus} onValueChange={setFilterAutoStatus}>
            <SelectTrigger className="w-44" data-testid="filter-auto-status">
              <SelectValue placeholder="Test Result" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Results</SelectItem>
              <SelectItem value="manual_only">Manual Only (No Auto-Score)</SelectItem>
              <SelectItem value="actual_results">Actual Results Only</SelectItem>
              <SelectItem value="access_issues">Access Issues Only</SelectItem>
              <SelectItem value="detected">Detected</SelectItem>
              <SelectItem value="not_detected">Not Detected</SelectItem>
              <SelectItem value="blocked">Blocked</SelectItem>
              <SelectItem value="no_access">No Access</SelectItem>
              <SelectItem value="timeout">Timeout</SelectItem>
              <SelectItem value="rate_limited">Rate Limited</SelectItem>
              <SelectItem value="bot_detected">Bot Detected</SelectItem>
              <SelectItem value="dns_error">DNS Error</SelectItem>
              <SelectItem value="error">Error</SelectItem>
              <SelectItem value="skipped">Skipped</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {pendingFindings.length > 0 && (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="text-green-400 border-green-500/30"
              onClick={() => batchUpdateMutation.mutate({ 
                findingIds: pendingFindings.filter(f => f.autoStatus === 'detected').map(f => f.id), 
                status: "approved" 
              })}
              disabled={batchUpdateMutation.isPending}
              data-testid="button-approve-all-passed"
            >
              <ThumbsUp className="w-4 h-4 mr-1" />
              Approve All Passed
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-rose-400 border-rose-500/30"
              onClick={() => batchUpdateMutation.mutate({ 
                findingIds: pendingFindings.filter(f => f.autoStatus === 'not_detected').map(f => f.id), 
                status: "rejected" 
              })}
              disabled={batchUpdateMutation.isPending}
              data-testid="button-reject-all-failed"
            >
              <ThumbsDown className="w-4 h-4 mr-1" />
              Reject All Failed
            </Button>
          </div>
        )}
        
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{selectedIds.size} selected</span>
            <Select value={bulkAction} onValueChange={setBulkAction}>
              <SelectTrigger className="w-36 h-8" data-testid="bulk-action-select">
                <SelectValue placeholder="Bulk Action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="approved">Approve All</SelectItem>
                <SelectItem value="rejected">Reject All</SelectItem>
                <SelectItem value="needs_review">Mark for Review</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              size="sm" 
              onClick={handleBulkAction}
              disabled={!bulkAction || batchUpdateMutation.isPending}
              data-testid="button-apply-bulk"
            >
              Apply
            </Button>
            <Button 
              size="sm" 
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
              data-testid="button-clear-selection"
            >
              Clear
            </Button>
          </div>
        )}
        
        <div className="flex gap-1 ml-auto">
          <Button
            size="sm"
            variant={viewMode === "table" ? "default" : "ghost"}
            onClick={() => setViewMode("table")}
            data-testid="button-view-table"
            title="Table View"
          >
            <LayoutGrid className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant={viewMode === "cards" ? "default" : "ghost"}
            onClick={() => setViewMode("cards")}
            data-testid="button-view-cards"
            title="Cards View"
          >
            <FileText className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant={viewMode === "sector" ? "default" : "ghost"}
            onClick={() => setViewMode("sector")}
            data-testid="button-view-sector"
            title="Sector Review Mode"
          >
            <Target className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {viewMode === "table" ? (
        <div className="border border-white/10 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="p-3 w-10">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.size === filteredFindings.length && filteredFindings.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-white/20"
                      data-testid="checkbox-select-all"
                    />
                  </th>
                  <th className="text-left p-3 font-medium">Test Name</th>
                  <th className="text-left p-3 font-medium">Test Code</th>
                  <th className="text-left p-3 font-medium">Sector</th>
                  <th className="text-left p-3 font-medium text-center">Status</th>
                  <th className="text-left p-3 font-medium">Score</th>
                  <th className="text-left p-3 font-medium">Evidence</th>
                  <th className="text-left p-3 font-medium">Source</th>
                  <th className="text-left p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFindings.map((finding) => {
                  const statusInfo = autoStatusColors[finding.autoStatus] || autoStatusColors.pending;
                  const isTested = finding.autoStatus === "detected" || finding.autoStatus === "not_detected";
                  const isPassed = finding.score >= 3;
                  return (
                  <tr 
                    key={finding.id} 
                    className={`border-b border-white/5 hover:bg-white/5 ${selectedIds.has(finding.id) ? 'bg-primary/5' : ''}`}
                    data-testid={`row-finding-${finding.id}`}
                  >
                    <td className="p-3">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.has(finding.id)}
                        onChange={() => toggleSelection(finding.id)}
                        className="w-4 h-4 rounded border-white/20"
                        data-testid={`checkbox-finding-${finding.id}`}
                      />
                    </td>
                    <td className="p-3">
                      <span className="font-medium">{finding.featureName}</span>
                    </td>
                    <td className="p-3">
                      <span className="text-xs text-muted-foreground font-mono">{finding.featureId}</span>
                    </td>
                    <td className="p-3">
                      <Badge variant="outline" className="text-xs">{finding.sector}</Badge>
                    </td>
                    <td className="p-3 text-center">
                      {isTested ? (
                        <div className="flex flex-col items-center gap-1">
                          <CheckCircle className="w-5 h-5 text-green-400" />
                          <span className="text-xs text-green-400">Tested</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <Clock className="w-5 h-5 text-gray-400" />
                          <span className="text-xs text-gray-400">{statusInfo.label}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      {isTested ? (
                        <div className="flex items-center gap-2">
                          <span className={`font-bold text-xl tabular-nums ${
                            finding.score === 4 ? 'text-green-400' :
                            finding.score === 3 ? 'text-emerald-400' :
                            finding.score === 2 ? 'text-yellow-400' :
                            finding.score === 1 ? 'text-orange-400' :
                            'text-rose-400'
                          }`}>{finding.score}</span>
                          <span className="text-muted-foreground text-sm">/ {finding.maxScore}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </td>
                    <td className="p-3">
                      <EvidenceCell finding={finding} compact />
                    </td>
                    <td className="p-3">
                      {finding.integrationSource ? (
                        <Badge variant="outline" className={`text-xs ${
                          finding.integrationSource === 'shopify' ? 'border-green-500/50 text-green-400' :
                          finding.integrationSource === 'ga4' ? 'border-blue-500/50 text-blue-400' :
                          finding.integrationSource === 'lighthouse' ? 'border-orange-500/50 text-orange-400' :
                          finding.integrationSource === 'builtwith' ? 'border-purple-500/50 text-purple-400' :
                          finding.integrationSource === 'frontend_crawl' ? 'border-cyan-500/50 text-cyan-400' :
                          finding.integrationSource === 'combined' ? 'border-yellow-500/50 text-yellow-400' :
                          finding.integrationSource === 'manual' ? 'border-gray-500/50 text-gray-400' :
                          finding.integrationSource === 'ai_claude' ? 'border-violet-500/50 text-violet-400' :
                          finding.integrationSource === 'ai_minimax' ? 'border-pink-500/50 text-pink-400' :
                          'border-white/20 text-muted-foreground'
                        }`}>
                          {finding.integrationSource === 'frontend_crawl' ? 'Crawl' :
                           finding.integrationSource === 'ga4' ? 'GA4' :
                           finding.integrationSource === 'shopify' ? 'Shopify' :
                           finding.integrationSource === 'lighthouse' ? 'Lighthouse' :
                           finding.integrationSource === 'builtwith' ? 'BuiltWith' :
                           finding.integrationSource === 'combined' ? 'Combined' :
                           finding.integrationSource === 'manual' ? 'Manual' :
                           finding.integrationSource === 'ai_claude' ? 'Claude AI' :
                           finding.integrationSource === 'ai_minimax' ? 'MiniMax AI' :
                           finding.integrationSource}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-green-400"
                          onClick={() => updateStatusMutation.mutate({ findingId: finding.id, status: "approved" })}
                          disabled={updateStatusMutation.isPending}
                          data-testid={`button-approve-${finding.id}`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-rose-400"
                          onClick={() => updateStatusMutation.mutate({ findingId: finding.id, status: "rejected" })}
                          disabled={updateStatusMutation.isPending}
                          data-testid={`button-reject-${finding.id}`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-cyan-400"
                          onClick={() => setValidationFinding(finding)}
                          data-testid={`button-validate-${finding.id}`}
                          title="Validate finding"
                        >
                          <Target className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-orange-400"
                          onClick={() => retestFindingMutation.mutate({ findingId: finding.id })}
                          disabled={retestingIds.has(finding.id)}
                          data-testid={`button-retest-${finding.id}`}
                          title="Re-test this item"
                        >
                          {retestingIds.has(finding.id) ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          onClick={() => setExpandedId(expandedId === finding.id ? null : finding.id)}
                          data-testid={`button-expand-${finding.id}`}
                          title="Show details"
                        >
                          {expandedId === finding.id ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        </Button>
                      </div>
                      {expandedId === finding.id && (
                        <div className="mt-2 p-3 bg-white/5 rounded text-xs space-y-3 border border-white/10">
                          <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                            <span className="font-medium text-white">Detection Source:</span>
                            <SourceBadge finding={finding} />
                            {verificationCounts?.[finding.featureId] && (
                              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs ml-auto" data-testid={`badge-verified-${finding.id}`}>
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Verified on {verificationCounts[finding.featureId].auditIds.length} audit{verificationCounts[finding.featureId].auditIds.length !== 1 ? 's' : ''} ({verificationCounts[finding.featureId].correct}/{verificationCounts[finding.featureId].total} correct)
                              </Badge>
                            )}
                          </div>
                          {finding.evidence && (
                            <div>
                              <span className="text-muted-foreground font-medium">Evidence (raw data):</span>
                              <pre className="mt-1 p-2 bg-black/30 rounded text-xs font-mono whitespace-pre-wrap max-h-40 overflow-auto" data-testid={`text-evidence-${finding.id}`}>
                                {finding.evidence}
                              </pre>
                            </div>
                          )}
                          {finding.details && <div><span className="text-muted-foreground font-medium">Details:</span> <span className="text-white/80">{finding.details}</span></div>}
                          {finding.recommendation && (
                            <div>
                              <span className="text-muted-foreground font-medium">Recommendation:</span>{" "}
                              <span className="text-white/80">
                              {typeof finding.recommendation === 'string' 
                                ? (finding.recommendation.startsWith('{') ? JSON.parse(finding.recommendation)?.description : finding.recommendation)
                                : finding.recommendation}
                              </span>
                            </div>
                          )}
                          {finding.detectedTools && finding.detectedTools.length > 0 && (
                            <div className="flex gap-1 flex-wrap items-center">
                              <span className="text-muted-foreground font-medium">Detected Tools:</span>
                              {finding.detectedTools.map((tool, idx) => (
                                <Badge key={idx} variant="secondary" className="text-xs">{tool}</Badge>
                              ))}
                            </div>
                          )}
                          <div className="flex gap-2 pt-2 border-t border-white/10">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-400 border-green-500/30 h-7 text-xs"
                              onClick={() => {
                                verifyFindingMutation.mutate({ findingId: finding.id, verifiedCorrect: true });
                                updateStatusMutation.mutate({ findingId: finding.id, status: "approved" });
                              }}
                              data-testid={`button-verify-correct-${finding.id}`}
                            >
                              <ThumbsUp className="w-3 h-3 mr-1" />
                              Correct
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-orange-400 border-orange-500/30 h-7 text-xs"
                              onClick={() => {
                                verifyFindingMutation.mutate({ findingId: finding.id, verifiedCorrect: false });
                                setFlaggingFinding(finding);
                                setFlagIssueType(finding.autoStatus === 'detected' ? 'false_positive' : finding.autoStatus === 'not_detected' ? 'false_negative' : 'inaccurate');
                              }}
                              data-testid={`button-flag-incorrect-${finding.id}`}
                            >
                              <Flag className="w-3 h-3 mr-1" />
                              Incorrect - Flag Issue
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-cyan-400 h-7 text-xs"
                              onClick={() => setValidationFinding(finding)}
                              data-testid={`button-deep-validate-${finding.id}`}
                            >
                              <Target className="w-3 h-3 mr-1" />
                              Deep Validate
                            </Button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredFindings.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No findings match the current filters.
            </div>
          )}
        </div>
      ) : viewMode === "cards" ? (
        <div className="space-y-4">
        {Object.entries(groupedBySector).map(([sector, sectorFindings]) => (
          <Card key={sector} className="border-white/10">
            <CardHeader className="py-3">
              <CardTitle className="text-lg flex items-center justify-between">
                <span>{sector}</span>
                <Badge variant="outline">{sectorFindings.length} checks</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {sectorFindings.map((finding) => (
                <div 
                  key={finding.id} 
                  className="bg-white/5 rounded-lg border border-white/10 overflow-hidden"
                  data-testid={`finding-${finding.id}`}
                >
                  <div 
                    className="flex items-center justify-between p-3 cursor-pointer hover:bg-white/5"
                    onClick={() => setExpandedId(expandedId === finding.id ? null : finding.id)}
                  >
                    <div className="flex items-center gap-3">
                      {expandedId === finding.id ? (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                      <div className={`w-2 h-2 rounded-full ${finding.autoStatus === 'detected' ? 'bg-green-400' : finding.autoStatus === 'not_detected' ? 'bg-rose-400' : 'bg-yellow-400'}`} />
                      <span className="font-medium">{finding.featureName}</span>
                      <span className="text-muted-foreground text-sm">{finding.featureId}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {finding.integrationSource && finding.integrationSource !== 'manual' && (
                        <Badge variant="outline" className={`text-xs ${
                          finding.integrationSource === 'shopify' ? 'border-green-500/50 text-green-400' :
                          finding.integrationSource === 'ga4' ? 'border-blue-500/50 text-blue-400' :
                          finding.integrationSource === 'lighthouse' ? 'border-orange-500/50 text-orange-400' :
                          finding.integrationSource === 'builtwith' ? 'border-purple-500/50 text-purple-400' :
                          finding.integrationSource === 'frontend_crawl' ? 'border-cyan-500/50 text-cyan-400' :
                          'border-yellow-500/50 text-yellow-400'
                        }`}>
                          {finding.integrationSource === 'frontend_crawl' ? 'Crawl' :
                           finding.integrationSource === 'ga4' ? 'GA4' :
                           finding.integrationSource.charAt(0).toUpperCase() + finding.integrationSource.slice(1)}
                        </Badge>
                      )}
                      <span className={`text-sm ${autoStatusColors[finding.autoStatus]}`}>
                        {finding.autoStatus}
                      </span>
                      <Badge className={statusColors[finding.manualStatus]}>
                        {finding.manualStatus}
                      </Badge>
                      <Badge variant="outline" className="text-xs">{finding.tier}</Badge>
                      {finding.requiresHuman && (
                        <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs">
                          <Eye className="w-3 h-3 mr-1" />
                          Human Review
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {expandedId === finding.id && (
                    <div className="border-t border-white/10 p-4 space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Score:</span>{" "}
                          <span className="font-medium">{finding.score}/{finding.maxScore}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Impact:</span>{" "}
                          <Badge variant="outline" className="capitalize">{finding.impact}</Badge>
                        </div>
                      </div>
                      
                      {finding.details && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">Details:</div>
                          <div className="text-sm bg-black/20 rounded p-2">{finding.details}</div>
                        </div>
                      )}
                      
                      {finding.evidence && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-1 flex items-center gap-1">
                            <Code className="w-4 h-4" /> Evidence:
                          </div>
                          <pre className="text-xs bg-black/30 rounded p-2 overflow-x-auto max-h-40 whitespace-pre-wrap">
                            {finding.evidence}
                          </pre>
                        </div>
                      )}
                      
                      {finding.screenshotPath && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                            <Image className="w-4 h-4" /> Screenshot:
                            {finding.annotations && finding.annotations.length > 0 && (
                              <Badge variant="outline" className="text-green-400 border-green-500/30 text-xs">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                {finding.annotations.length} Annotation{finding.annotations.length > 1 ? 's' : ''}
                              </Badge>
                            )}
                            {finding.manualStatus && finding.manualStatus !== 'pending' && (
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${
                                  finding.manualStatus === 'approved' ? 'text-green-400 border-green-500/30' :
                                  finding.manualStatus === 'rejected' ? 'text-red-400 border-red-500/30' :
                                  'text-yellow-400 border-yellow-500/30'
                                }`}
                              >
                                {finding.manualStatus === 'approved' ? 'Reviewed ✓' :
                                 finding.manualStatus === 'rejected' ? 'Rejected ✗' :
                                 'Under Review'}
                              </Badge>
                            )}
                          </div>
                          <div className="relative bg-black/30 rounded-lg overflow-hidden">
                            <img 
                              src={`/api/screenshots/${encodeURIComponent(finding.screenshotPath)}`}
                              alt={`Screenshot showing ${finding.featureName}`}
                              className="max-w-full max-h-64 object-contain mx-auto"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.nextElementSibling?.classList.remove('hidden');
                              }}
                            />
                            {/* Render saved annotations as SVG overlay */}
                            {finding.annotations && finding.annotations.length > 0 && (
                              <svg 
                                className="absolute inset-0 w-full h-full pointer-events-none"
                                viewBox="0 0 100 100"
                                preserveAspectRatio="none"
                              >
                                {finding.annotations.map((ann: any) => (
                                  ann.type === 'circle' ? (
                                    <ellipse
                                      key={ann.id}
                                      cx={ann.x + (ann.width || ann.radius * 2) / 2}
                                      cy={ann.y + (ann.height || ann.radius * 2) / 2}
                                      rx={(ann.width || ann.radius * 2) / 2}
                                      ry={(ann.height || ann.radius * 2) / 2}
                                      fill="none"
                                      stroke={ann.color || "#22c55e"}
                                      strokeWidth="0.5"
                                    />
                                  ) : (
                                    <rect
                                      key={ann.id}
                                      x={ann.x}
                                      y={ann.y}
                                      width={ann.width}
                                      height={ann.height}
                                      fill="none"
                                      stroke={ann.color || "#22c55e"}
                                      strokeWidth="0.5"
                                    />
                                  )
                                ))}
                              </svg>
                            )}
                            <div className="hidden p-4 text-center text-muted-foreground">
                              <a 
                                href={finding.screenshotPath} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-primary hover:underline text-sm"
                              >
                                Open Screenshot File
                              </a>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {finding.detectedTools && finding.detectedTools.length > 0 && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">Detected Tools:</div>
                          <div className="flex flex-wrap gap-1">
                            {finding.detectedTools.map((tool, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">{tool}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {finding.recommendation && (
                        <div>
                          <div className="text-sm text-muted-foreground mb-1">Recommendation:</div>
                          <div className="text-sm bg-primary/10 rounded p-2">
                            {typeof finding.recommendation === 'string' 
                              ? JSON.parse(finding.recommendation)?.description || finding.recommendation
                              : finding.recommendation}
                          </div>
                        </div>
                      )}
                      
                      {finding.reviewerNotes && (
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded p-2">
                          <div className="text-sm text-blue-400 mb-1">Reviewer Notes:</div>
                          <div className="text-sm">{finding.reviewerNotes}</div>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                        <Button
                          size="sm"
                          variant={finding.manualStatus === "approved" ? "default" : "outline"}
                          className="text-green-400 border-green-500/30"
                          onClick={() => updateStatusMutation.mutate({ findingId: finding.id, status: "approved" })}
                          disabled={updateStatusMutation.isPending}
                          data-testid={`button-approve-${finding.id}`}
                        >
                          <ThumbsUp className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant={finding.manualStatus === "rejected" ? "default" : "outline"}
                          className="text-rose-400 border-rose-500/30"
                          onClick={() => updateStatusMutation.mutate({ findingId: finding.id, status: "rejected" })}
                          disabled={updateStatusMutation.isPending}
                          data-testid={`button-reject-${finding.id}`}
                        >
                          <ThumbsDown className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setNoteForId(finding.id);
                            setNoteText(finding.reviewerNotes || "");
                          }}
                          data-testid={`button-add-note-${finding.id}`}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Add Note
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-cyan-400 border-cyan-500/30"
                          onClick={() => setValidationFinding(finding)}
                          data-testid={`button-validate-${finding.id}`}
                        >
                          <Target className="w-4 h-4 mr-1" />
                          Validate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-orange-400 border-orange-500/30"
                          onClick={() => setAnnotatingFinding(finding)}
                          data-testid={`button-annotate-${finding.id}`}
                        >
                          <Pencil className="w-4 h-4 mr-1" />
                          Manual Review
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
        
        {filteredFindings.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No findings match the current filters.
          </div>
        )}
      </div>
      ) : viewMode === "sector" ? (
        <div className="space-y-4">
          {!activeSector ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sectorStats.map(s => {
                const sectorFindings = findings.filter(f => f.sector === s.sector);
                const needsReview = sectorFindings.filter(f => f.manualStatus === "needs_review" || (f.manualStatus as string) === "scanned").length;
                const inReview = sectorFindings.filter(f => (f.manualStatus as string) === "in_review").length;
                const approved = sectorFindings.filter(f => f.manualStatus === "approved").length;
                const rejected = sectorFindings.filter(f => f.manualStatus === "rejected").length;
                const withEvidence = sectorFindings.filter(f => f.screenshotPath || f.evidence).length;
                
                return (
                  <Card 
                    key={s.sector} 
                    className="border-white/10 hover:border-primary/50 transition-colors cursor-pointer"
                    onClick={() => setActiveSector(s.sector)}
                    data-testid={`sector-card-${s.sector}`}
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center justify-between">
                        <span className="truncate">{s.sector}</span>
                        <Badge variant="outline" className={s.completion === 100 ? "text-green-400 border-green-500/30" : "text-yellow-400 border-yellow-500/30"}>
                          {s.completion}%
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all" 
                          style={{ width: `${s.completion}%` }}
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total:</span>
                          <span className="font-medium">{s.total}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Evidence:</span>
                          <span className="font-medium text-cyan-400">{withEvidence}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Needs Review:</span>
                          <span className="font-medium text-blue-400">{needsReview}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">In Review:</span>
                          <span className="font-medium text-purple-400">{inReview}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Approved:</span>
                          <span className="font-medium text-green-400">{approved}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Rejected:</span>
                          <span className="font-medium text-rose-400">{rejected}</span>
                        </div>
                      </div>
                      
                      <div className="flex gap-1 pt-2 border-t border-white/10">
                        <span className="text-green-400 text-xs">{s.passed} passed</span>
                        <span className="text-muted-foreground">/</span>
                        <span className="text-rose-400 text-xs">{s.failed} failed</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setActiveSector(null)}
                  data-testid="button-back-to-sectors"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Sectors
                </Button>
                <h3 className="text-lg font-medium">{activeSector}</h3>
                <Badge variant="outline">
                  {findings.filter(f => f.sector === activeSector).length} items
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-orange-400 border-orange-500/30 ml-auto"
                  onClick={(e) => {
                    e.stopPropagation();
                    retestSectorMutation.mutate({ sector: activeSector });
                  }}
                  disabled={retestingSector === activeSector}
                  data-testid={`button-retest-sector-${activeSector}`}
                >
                  {retestingSector === activeSector ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Re-test Sector
                </Button>
              </div>
              
              <div className="grid grid-cols-4 gap-3 mb-4">
                {(() => {
                  const sectorFindings = findings.filter(f => f.sector === activeSector);
                  const needsReview = sectorFindings.filter(f => f.manualStatus === "needs_review" || (f.manualStatus as string) === "scanned").length;
                  const approved = sectorFindings.filter(f => f.manualStatus === "approved").length;
                  const rejected = sectorFindings.filter(f => f.manualStatus === "rejected").length;
                  const withEvidence = sectorFindings.filter(f => f.screenshotPath).length;
                  return (
                    <>
                      <Card className="border-white/10 bg-blue-500/5">
                        <CardContent className="p-3 text-center">
                          <div className="text-xl font-bold text-blue-400">{needsReview}</div>
                          <div className="text-xs text-muted-foreground">To Review</div>
                        </CardContent>
                      </Card>
                      <Card className="border-white/10 bg-green-500/5">
                        <CardContent className="p-3 text-center">
                          <div className="text-xl font-bold text-green-400">{approved}</div>
                          <div className="text-xs text-muted-foreground">Approved</div>
                        </CardContent>
                      </Card>
                      <Card className="border-white/10 bg-rose-500/5">
                        <CardContent className="p-3 text-center">
                          <div className="text-xl font-bold text-rose-400">{rejected}</div>
                          <div className="text-xs text-muted-foreground">Rejected</div>
                        </CardContent>
                      </Card>
                      <Card className="border-white/10 bg-cyan-500/5">
                        <CardContent className="p-3 text-center">
                          <div className="text-xl font-bold text-cyan-400">{withEvidence}</div>
                          <div className="text-xs text-muted-foreground">With Screenshot</div>
                        </CardContent>
                      </Card>
                    </>
                  );
                })()}
              </div>
              
              <div className="space-y-2">
                {findings
                  .filter(f => f.sector === activeSector)
                  .sort((a, b) => {
                    const statusOrder = { needs_review: 0, scanned: 1, in_review: 2, pending: 3, approved: 4, rejected: 5 };
                    return (statusOrder[a.manualStatus as keyof typeof statusOrder] || 99) - (statusOrder[b.manualStatus as keyof typeof statusOrder] || 99);
                  })
                  .map((finding) => {
                    const statusInfo = autoStatusColors[finding.autoStatus] || autoStatusColors.pending;
                    return (
                      <Card 
                        key={finding.id} 
                        className={`border-white/10 ${finding.manualStatus === "approved" ? "opacity-60" : ""}`}
                        data-testid={`sector-finding-${finding.id}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="font-medium truncate">{finding.featureName}</span>
                                <Badge className={`${statusInfo.bg} ${statusInfo.text} text-xs`}>
                                  {statusInfo.label}
                                </Badge>
                                <Badge className={`${statusColors[finding.manualStatus]} text-xs`}>
                                  {statusLabels[finding.manualStatus]}
                                </Badge>
                                {finding.requiresHuman && (
                                  <Badge className="bg-purple-500/20 text-purple-400 text-xs">
                                    <Eye className="w-3 h-3 mr-1" />Human
                                  </Badge>
                                )}
                              </div>
                              
                              <div className="text-xs text-muted-foreground mb-2">{finding.featureId}</div>
                              
                              <div className="flex items-center gap-4 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Score:</span>{" "}
                                  <span className="font-medium">{finding.score}/{finding.maxScore}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Tier:</span>{" "}
                                  <Badge variant="outline" className="text-xs">{finding.tier}</Badge>
                                </div>
                                {finding.screenshotPath && (
                                  <div className="flex items-center gap-1 text-cyan-400">
                                    <Image className="w-3 h-3" />
                                    <span className="text-xs">Screenshot</span>
                                  </div>
                                )}
                                {finding.evidence && (
                                  <div className="flex items-center gap-1 text-green-400">
                                    <Code className="w-3 h-3" />
                                    <span className="text-xs">Evidence</span>
                                  </div>
                                )}
                              </div>
                              
                              {finding.details && (
                                <div className="text-xs text-muted-foreground mt-2 line-clamp-2">
                                  {finding.details}
                                </div>
                              )}
                            </div>
                            
                            <div className="flex flex-col gap-1">
                              <Button
                                size="sm"
                                variant={finding.manualStatus === "approved" ? "default" : "outline"}
                                className="text-green-400 border-green-500/30"
                                onClick={() => updateStatusMutation.mutate({ findingId: finding.id, status: "approved" })}
                                disabled={updateStatusMutation.isPending}
                                data-testid={`sector-approve-${finding.id}`}
                              >
                                <ThumbsUp className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant={finding.manualStatus === "rejected" ? "default" : "outline"}
                                className="text-rose-400 border-rose-500/30"
                                onClick={() => updateStatusMutation.mutate({ findingId: finding.id, status: "rejected" })}
                                disabled={updateStatusMutation.isPending}
                                data-testid={`sector-reject-${finding.id}`}
                              >
                                <ThumbsDown className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-cyan-400 border-cyan-500/30"
                                onClick={() => setAnnotatingFinding(finding)}
                                data-testid={`sector-annotate-${finding.id}`}
                              >
                                <Pencil className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                          
                          {finding.screenshotPath && (
                            <div className="mt-3 bg-black/20 rounded-lg p-2">
                              <img 
                                src={`/api/screenshots/${encodeURIComponent(finding.screenshotPath)}`}
                                alt={`Screenshot for ${finding.featureName}`}
                                className="max-h-32 object-contain mx-auto rounded"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      ) : null}
      
      <Dialog open={noteForId !== null} onOpenChange={(open) => !open && setNoteForId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Reviewer Notes</DialogTitle>
          </DialogHeader>
          <Textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add notes about this finding..."
            className="min-h-[100px]"
          />
          <Button 
            onClick={() => {
              if (noteForId) {
                updateStatusMutation.mutate({ 
                  findingId: noteForId, 
                  status: findings.find(f => f.id === noteForId)?.manualStatus || "needs_review",
                  notes: noteText 
                });
                setNoteForId(null);
              }
            }}
            disabled={updateStatusMutation.isPending}
          >
            Save Notes
          </Button>
        </DialogContent>
      </Dialog>

      {annotatingFinding && (
        <AnnotationModal
          finding={annotatingFinding}
          isOpen={!!annotatingFinding}
          onClose={() => setAnnotatingFinding(null)}
          onSave={(data) => {
            annotationMutation.mutate({
              findingId: annotatingFinding.id,
              ...data
            });
          }}
        />
      )}

      <ValidationPanel
        finding={validationFinding}
        isOpen={validationFinding !== null}
        onClose={() => setValidationFinding(null)}
      />

      <Dialog open={!!flaggingFinding} onOpenChange={(open) => { if (!open) setFlaggingFinding(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="w-5 h-5 text-orange-400" />
              Flag Detection Issue
            </DialogTitle>
            <DialogDescription>
              Report that {flaggingFinding?.featureName} ({flaggingFinding?.featureId}) produced an incorrect result. This will be added to the Issue Queue for investigation and fix.
            </DialogDescription>
          </DialogHeader>
          {flaggingFinding && (
            <form onSubmit={(e) => {
              e.preventDefault();
              flagIssueMutation.mutate({
                finding: flaggingFinding,
                issueType: flagIssueType,
                description: flagDescription,
                expectedResult: flagExpected,
                priority: flagPriority,
              });
            }} className="space-y-4">
              <div className="bg-white/5 rounded-lg p-3 text-xs space-y-1">
                <div><span className="text-muted-foreground">Feature:</span> {flaggingFinding.featureName} ({flaggingFinding.featureId})</div>
                <div><span className="text-muted-foreground">Current Result:</span> <Badge className={flaggingFinding.autoStatus === 'detected' ? 'bg-green-500/20 text-green-400' : 'bg-rose-500/20 text-rose-400'}>{flaggingFinding.autoStatus}</Badge> Score: {flaggingFinding.score}/{flaggingFinding.maxScore}</div>
                <div><span className="text-muted-foreground">Source:</span> {flaggingFinding.evidenceSource || 'dom_detection'}</div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Issue Type</Label>
                  <Select value={flagIssueType} onValueChange={setFlagIssueType}>
                    <SelectTrigger data-testid="select-flag-issue-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="false_positive">False Positive (said detected, but shouldn't be)</SelectItem>
                      <SelectItem value="false_negative">False Negative (said not detected, but should be)</SelectItem>
                      <SelectItem value="inaccurate">Inaccurate (wrong score/evidence)</SelectItem>
                      <SelectItem value="no_data">No Data (should have data)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Priority</Label>
                  <Select value={flagPriority} onValueChange={setFlagPriority}>
                    <SelectTrigger data-testid="select-flag-priority">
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
              </div>
              <div>
                <Label>What's wrong?</Label>
                <Textarea
                  placeholder="Describe what the detection got wrong..."
                  value={flagDescription}
                  onChange={(e) => setFlagDescription(e.target.value)}
                  required
                  data-testid="input-flag-description"
                />
              </div>
              <div>
                <Label>What should the correct result be?</Label>
                <Textarea
                  placeholder="Describe the expected correct result..."
                  value={flagExpected}
                  onChange={(e) => setFlagExpected(e.target.value)}
                  data-testid="input-flag-expected"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setFlaggingFinding(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-orange-500 hover:bg-orange-600"
                  disabled={!flagDescription || flagIssueMutation.isPending}
                  data-testid="button-submit-flag"
                >
                  {flagIssueMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Flag className="w-4 h-4 mr-2" />}
                  Submit to Issue Queue
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}


export { FindingsViewer };
