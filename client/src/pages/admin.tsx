import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import CompetitiveAuditPanel from "./admin/CompetitiveAuditPanel";
import { 
  type AutoStatus, 
  type EvidenceSource,
  accessIssueStatuses as SHARED_ACCESS_ISSUE_STATUSES, 
  actualResultStatuses as SHARED_ACTUAL_RESULT_STATUSES 
} from "@shared/schema";
import { Chatbot } from "@/components/Chatbot";
import { motion } from "framer-motion";
import { 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  ResponsiveContainer,
  Legend,
  Tooltip
} from "recharts";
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
  Users, 
  Mail, 
  Building2, 
  Phone, 
  LogOut, 
  RefreshCw,
  UserPlus,
  ArrowRightLeft,
  MessageSquare,
  Clock,
  DollarSign,
  Trash2,
  Edit,
  Plus,
  FileSearch,
  Play,
  CheckCircle,
  XCircle,
  Loader2,
  ExternalLink,
  AlertTriangle,
  TrendingUp,
  Globe,
  Zap,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Filter,
  ChevronDown,
  ChevronRight,
  Code,
  Image,
  ArrowLeft,
  Settings,
  History,
  Send,
  Target,
  RotateCcw,
  LayoutGrid,
  FileText,
  Database,
  Circle,
  Square,
  Pencil,
  Save,
  FlaskConical,
  ClipboardCheck,
  BookOpen,
  Download,
  AlertCircle,
  Flag,
  Bug,
  UserCheck,
  Plug,
  Wifi,
  WifiOff,
  RefreshCcw,
  Wallet,
  ShoppingBag,
  X,
  BarChart3,
  Check,
  Search,
  Sparkles,
  ChevronLeft,
  ClipboardCopy,
  Key,
  Shield,
  BrainCircuit,
  Lightbulb
} from "lucide-react";

type Lead = {
  id: number;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  currentRevenue: number | null;
  status: "new" | "contacted" | "qualified" | "converted";
  notes: string | null;
  createdAt: string;
};

type Client = {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string | null;
  linkedLeadId: number | null;
  notes: string | null;
  createdAt: string;
};

type Audit = {
  id: number;
  clientId: number;
  targetUrl: string;
  mode: "quick" | "standard" | "deep";
  status: "pending" | "running" | "completed" | "failed";
  overallScore: number | null;
  grade: string | null;
  platform: string | null;
  region: string | null;
  featuresChecked: number | null;
  featuresPassed: number | null;
  issuesCritical: number | null;
  issuesWarning: number | null;
  sectorScores: Record<string, number> | null;
  technologies: Record<string, string[]> | null;
  topRecommendations: Array<{
    title: string;
    description: string;
    sector: string;
    impact: string;
  }> | null;
  errorMessage: string | null;
  previousAuditId: number | null;
  startedAt: string | null;
  finishedAt: string | null;
  progressLogs: string[] | null;
  createdAt: string;
};

// Use shared types from schema - AutoStatus and EvidenceSource are imported
// Access issue statuses and actual result statuses are imported as SHARED_ACCESS_ISSUE_STATUSES and SHARED_ACTUAL_RESULT_STATUSES

type AnnotationData = {
  id: string;
  type: "circle" | "rectangle" | "arrow" | "text";
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  color: string;
  label?: string;
  note?: string;
};

type AuditFinding = {
  id: number;
  auditId: number;
  featureId: string;
  featureName: string;
  sector: string;
  sectorId: number;
  passed: number;
  score: number;
  maxScore: number;
  impact: string;
  tier: string;
  details: string | null;
  evidence: string | null;
  evidenceSource: EvidenceSource | null;
  integrationSource: string | null;
  screenshotPath: string | null;
  recommendation: string | null;
  detectedTools: string[];
  autoStatus: AutoStatus;
  manualStatus: "pending" | "scanned" | "needs_review" | "in_review" | "approved" | "rejected";
  reviewerNotes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewerId: number | null;
  reviewerName: string | null;
  manualScore: number | null;
  manualOverride: number | null;
  overrideReason: string | null;
  annotations: AnnotationData[] | null;
  createdAt: string;
  requiresHuman: boolean;
};

type ValidationState = {
  id: number;
  findingId: number;
  proofRequired: number;
  screenshotMode: "none" | "auto" | "manual";
  reviewMode: "auto" | "human";
  status: "pending" | "passed" | "failed" | "needs_fix" | "in_progress";
  iterationCount: number;
  objective: string | null;
  expectedResult: string | null;
  proofDelivered: number;
};

type ValidationIteration = {
  id: number;
  findingId: number;
  iterationNumber: number;
  passed: number;
  score: number;
  previousScore: number;
  evidence: string | null;
  screenshotPath: string | null;
  details: string | null;
  objective: string | null;
  expectedResult: string | null;
  adjustmentsMade: string | null;
  runDuration: number | null;
  createdAt: string;
};

type ImprovementSession = {
  id: number;
  findingId: number;
  objective: string;
  expectedResult: string;
  status: "pending" | "passed" | "failed" | "needs_fix" | "in_progress";
  chatHistory: Array<{ role: "user" | "assistant" | "system"; content: string; timestamp: string }>;
  adjustments: Array<{ type: string; description: string; applied: boolean }>;
  resolvedAt: string | null;
  createdAt: string;
};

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

function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSetup, setIsSetup] = useState(false);

  const loginMutation = useMutation({
    mutationFn: async () => {
      const endpoint = isSetup ? "/api/admin/setup" : "/api/admin/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      if (isSetup) {
        setIsSetup(false);
        setError("");
      } else {
        onLogin();
      }
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card className="border-primary/20 bg-card/50 backdrop-blur">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-display">
              {isSetup ? "Create Admin Account" : "Admin Login"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loginMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  data-testid="input-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-background/50"
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="input-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-background/50"
                />
              </div>
              {error && <p className="text-rose-400 text-sm">{error}</p>}
              <Button
                type="submit"
                data-testid="button-login"
                className="w-full"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "..." : isSetup ? "Create Admin" : "Login"}
              </Button>
              <button
                type="button"
                onClick={() => setIsSetup(!isSetup)}
                className="text-sm text-muted-foreground hover:text-primary w-full text-center"
              >
                {isSetup ? "Back to Login" : "First time? Create admin account"}
              </button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function LeadsTable() {
  const queryClient = useQueryClient();
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState("");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/leads"],
    queryFn: async () => {
      const res = await fetch("/api/admin/leads");
      const data = await res.json();
      return data.leads as Lead[];
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await fetch(`/api/admin/leads/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/admin/leads"] }),
  });

  const updateNotesMutation = useMutation({
    mutationFn: async ({ id, notes }: { id: number; notes: string }) => {
      const res = await fetch(`/api/admin/leads/${id}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/leads"] });
      setSelectedLead(null);
    },
  });

  const convertMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/leads/${id}/convert`, { method: "POST" });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/clients"] });
    },
  });

  const statusColors: Record<string, string> = {
    new: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
    contacted: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    qualified: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    converted: "bg-green-500/20 text-green-400 border-green-500/30",
  };

  if (isLoading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-display">Leads ({data?.length || 0})</h2>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-left p-3 text-muted-foreground font-medium">Name</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Company</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Contact</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Revenue</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Status</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Date</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((lead) => (
              <tr key={lead.id} className="border-b border-white/5 hover:bg-white/5" data-testid={`row-lead-${lead.id}`}>
                <td className="p-3">
                  <div className="font-medium">{lead.name}</div>
                </td>
                <td className="p-3 text-muted-foreground">{lead.company || "-"}</td>
                <td className="p-3">
                  <div className="text-sm">{lead.email}</div>
                  {lead.phone && <div className="text-xs text-muted-foreground">{lead.phone}</div>}
                </td>
                <td className="p-3">
                  {lead.currentRevenue ? `$${(lead.currentRevenue / 1000000).toFixed(1)}M` : "-"}
                </td>
                <td className="p-3">
                  <Select
                    value={lead.status}
                    onValueChange={(value) => updateStatusMutation.mutate({ id: lead.id, status: value })}
                  >
                    <SelectTrigger className={`w-32 h-8 text-xs border ${statusColors[lead.status]}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="qualified">Qualified</SelectItem>
                      <SelectItem value="converted">Converted</SelectItem>
                    </SelectContent>
                  </Select>
                </td>
                <td className="p-3 text-muted-foreground text-sm">
                  {new Date(lead.createdAt).toLocaleDateString()}
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            setSelectedLead(lead);
                            setNotes(lead.notes || "");
                          }}
                        >
                          <MessageSquare className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Notes for {lead.name}</DialogTitle>
                        </DialogHeader>
                        <Textarea
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Add notes..."
                          className="min-h-32"
                        />
                        <Button onClick={() => updateNotesMutation.mutate({ id: lead.id, notes })}>
                          Save Notes
                        </Button>
                      </DialogContent>
                    </Dialog>
                    {lead.status !== "converted" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => convertMutation.mutate(lead.id)}
                        disabled={convertMutation.isPending}
                      >
                        <ArrowRightLeft className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!data || data.length === 0) && (
          <div className="text-center py-12 text-muted-foreground">
            No leads yet. They will appear here when someone submits the audit form.
          </div>
        )}
      </div>
    </div>
  );
}

interface ShopifyStore {
  id: number;
  clientId: number;
  shopDomain: string;
  shopName: string | null;
  shopPlan: string | null;
  isConnected: number | null;
  lastSyncAt: string | null;
}

function ClientsTable() {
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [shopifyConnectClient, setShopifyConnectClient] = useState<Client | null>(null);
  const [shopifyDomain, setShopifyDomain] = useState("");
  const [shopifyClientId, setShopifyClientId] = useState("");
  const [shopifyClientSecret, setShopifyClientSecret] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    notes: "",
  });
  
  const { data: shopifyStores } = useQuery({
    queryKey: ["/api/admin/integrations/shopify"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/shopify");
      const data = await res.json();
      return data.stores as ShopifyStore[];
    },
  });
  
  const { data: shopifyStatus } = useQuery({
    queryKey: ["/api/admin/integrations/shopify/status"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/shopify/status");
      return res.json();
    },
  });
  
  const [shopifyError, setShopifyError] = useState<string | null>(null);
  
  const shopifyConnectMutation = useMutation({
    mutationFn: async ({ clientId, shopDomain, clientCredentialId, clientCredentialSecret }: { clientId: number; shopDomain: string; clientCredentialId: string; clientCredentialSecret: string }) => {
      const res = await fetch(`/api/admin/clients/${clientId}/shopify-connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopDomain, clientCredentialId, clientCredentialSecret }),
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations/shopify"] });
        setShopifyError(null);
        setShopifyConnectClient(null);
        setShopifyDomain("");
        setShopifyClientId("");
        setShopifyClientSecret("");
      } else if (data.error) {
        setShopifyError(data.error);
      }
    },
    onError: (error) => {
      setShopifyError(`Connection failed: ${error.message}`);
    },
  });
  
  const shopifyDisconnectMutation = useMutation({
    mutationFn: async (storeId: number) => {
      const res = await fetch(`/api/admin/integrations/shopify/${storeId}`, { method: "DELETE" });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations/shopify"] });
      }
    },
    onError: (error) => {
      console.error("Failed to disconnect Shopify store:", error);
    },
  });
  
  const getClientShopifyStores = (clientId: number) => {
    return shopifyStores?.filter(s => s.clientId === clientId) || [];
  };
  
  // GA4 Integration State
  interface GA4Property {
    id: number;
    clientId: number;
    propertyId: string;
    propertyName: string | null;
    serviceAccountEmail: string | null;
    isConnected: number | null;
    lastSyncAt: string | null;
    createdAt: string;
    oauthValid?: boolean;
    oauthError?: string | null;
    needsReconnection?: boolean;
  }
  
  const [ga4ConnectClient, setGa4ConnectClient] = useState<Client | null>(null);
  const [selectedGa4Property, setSelectedGa4Property] = useState("");
  const [ga4Error, setGa4Error] = useState<string | null>(null);
  
  const { data: ga4Properties } = useQuery({
    queryKey: ["/api/admin/integrations/ga4"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/ga4");
      const data = await res.json();
      return data.properties as GA4Property[];
    },
  });
  
  const { data: ga4Status } = useQuery({
    queryKey: ["/api/admin/integrations/ga4/status"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/ga4/status");
      return res.json();
    },
  });
  
  const { data: availableGa4Properties } = useQuery({
    queryKey: ["/api/admin/integrations/ga4/available-properties"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/ga4/available-properties");
      const data = await res.json();
      return data.properties || [];
    },
    enabled: ga4Status?.connected === true,
  });
  
  const ga4ConnectMutation = useMutation({
    mutationFn: async ({ clientId, propertyId, propertyName }: { 
      clientId: number; 
      propertyId: string; 
      propertyName: string;
    }) => {
      const res = await fetch(`/api/admin/clients/${clientId}/ga4-connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, propertyName }),
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations/ga4"] });
        setGa4ConnectClient(null);
        setSelectedGa4Property("");
        setGa4Error(null);
      } else if (data.error) {
        setGa4Error(data.error);
      }
    },
    onError: (error) => {
      setGa4Error(`Connection failed: ${error.message}`);
    },
  });
  
  const ga4DisconnectMutation = useMutation({
    mutationFn: async (propertyId: number) => {
      const res = await fetch(`/api/admin/integrations/ga4/${propertyId}`, { method: "DELETE" });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations/ga4"] });
      }
    },
  });
  
  const getClientGa4Properties = (clientId: number) => {
    return ga4Properties?.filter(p => p.clientId === clientId) || [];
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/clients"],
    queryFn: async () => {
      const res = await fetch("/api/admin/clients");
      const data = await res.json();
      return data.clients as Client[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/clients"] });
      setIsAddOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & typeof formData) => {
      const res = await fetch(`/api/admin/clients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/clients"] });
      setEditClient(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/clients/${id}`, { method: "DELETE" });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/admin/clients"] }),
  });

  const resetForm = () => {
    setFormData({ name: "", company: "", email: "", phone: "", notes: "" });
  };

  const openEdit = (client: Client) => {
    setEditClient(client);
    setFormData({
      name: client.name,
      company: client.company,
      email: client.email,
      phone: client.phone || "",
      notes: client.notes || "",
    });
  };

  if (isLoading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-display">Clients ({data?.length || 0})</h2>
        <div className="flex gap-2">
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Client
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Client</DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createMutation.mutate(formData);
                }}
                className="space-y-4"
              >
                <div>
                  <Label>Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Company</Label>
                  <Input
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Notes</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create Client"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(Array.isArray(data) ? data : [])?.map((client) => (
          <Card key={client.id} className="border-white/10" data-testid={`card-client-${client.id}`}>
            <CardContent className="pt-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-medium text-lg">{client.name}</h3>
                  <p className="text-muted-foreground flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    {client.company}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(client)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-400 hover:text-rose-300"
                    onClick={() => deleteMutation.mutate(client.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  {client.email}
                </p>
                {client.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    {client.phone}
                  </p>
                )}
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  Added {new Date(client.createdAt).toLocaleDateString()}
                </p>
              </div>
              {client.linkedLeadId && (
                <Badge variant="secondary" className="mt-3">
                  Converted from Lead #{client.linkedLeadId}
                </Badge>
              )}
              
              {/* Shopify Integration Section */}
              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    <ShoppingBag className="w-3 h-3" />
                    Shopify
                  </span>
                  {shopifyStatus?.configured && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs"
                      onClick={() => setShopifyConnectClient(client)}
                      data-testid={`btn-connect-shopify-${client.id}`}
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Connect
                    </Button>
                  )}
                </div>
                {getClientShopifyStores(client.id).length > 0 ? (
                  <div className="space-y-2">
                    {getClientShopifyStores(client.id).map(store => (
                      <div key={store.id} className="flex items-center justify-between text-xs bg-white/5 p-2 rounded">
                        <div>
                          <span className="font-medium">{store.shopName || store.shopDomain}</span>
                          {store.shopPlan && (
                            <Badge variant="outline" className="ml-2 text-xs">{store.shopPlan}</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {store.isConnected === 1 ? (
                            <Badge className="bg-emerald-500/20 text-emerald-400">Connected</Badge>
                          ) : (
                            <Badge className="bg-amber-500/20 text-amber-400">Pending</Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-rose-400"
                            onClick={() => shopifyDisconnectMutation.mutate(store.id)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {shopifyStatus?.configured 
                      ? "No Shopify store connected" 
                      : "Shopify API not configured"}
                  </p>
                )}
              </div>
              
              {/* GA4 Integration Section */}
              <div className="mt-3 pt-3 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    <BarChart3 className="w-3 h-3" />
                    Google Analytics 4
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => setGa4ConnectClient(client)}
                    data-testid={`btn-connect-ga4-${client.id}`}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Connect
                  </Button>
                </div>
                {getClientGa4Properties(client.id).length > 0 ? (
                  <div className="space-y-2">
                    {getClientGa4Properties(client.id).map(property => (
                      <div key={property.id} className="flex items-center justify-between text-xs bg-white/5 p-2 rounded">
                        <div>
                          <span className="font-medium">{property.propertyName || property.propertyId}</span>
                          <span className="text-muted-foreground ml-2">({property.propertyId})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {property.needsReconnection ? (
                            <Badge className="bg-rose-500/20 text-rose-400" title={property.oauthError || "Needs reconnection"}>
                              Needs Reconnection
                            </Badge>
                          ) : property.isConnected === 1 ? (
                            <Badge className="bg-emerald-500/20 text-emerald-400">Connected</Badge>
                          ) : (
                            <Badge className="bg-amber-500/20 text-amber-400">Pending</Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-rose-400"
                            onClick={() => ga4DisconnectMutation.mutate(property.id)}
                            data-testid={`btn-disconnect-ga4-${property.id}`}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No GA4 property connected</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!data || data.length === 0) && (
        <div className="text-center py-12 text-muted-foreground">
          No clients yet. Add one manually or convert a qualified lead.
        </div>
      )}

      <Dialog open={!!editClient} onOpenChange={(open) => !open && setEditClient(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Client</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (editClient) {
                updateMutation.mutate({ id: editClient.id, ...formData });
              }
            }}
            className="space-y-4"
          >
            <div>
              <Label>Name</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Company</Label>
              <Input
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Phone</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
            <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Shopify Connect Dialog */}
      <Dialog open={!!shopifyConnectClient} onOpenChange={(open) => { if (!open) { setShopifyConnectClient(null); setShopifyError(null); setShopifyDomain(""); setShopifyClientId(""); setShopifyClientSecret(""); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Connect Shopify Store
            </DialogTitle>
            <DialogDescription>
              Connect a Shopify store for {shopifyConnectClient?.company} to enable accurate checkout and store data verification.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (shopifyConnectClient && shopifyDomain && shopifyClientId && shopifyClientSecret) {
                shopifyConnectMutation.mutate({ 
                  clientId: shopifyConnectClient.id, 
                  shopDomain: shopifyDomain,
                  clientCredentialId: shopifyClientId,
                  clientCredentialSecret: shopifyClientSecret
                });
              }
            }}
            className="space-y-4"
          >
            <div>
              <Label>Shopify Store Domain</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  value={shopifyDomain}
                  onChange={(e) => setShopifyDomain(e.target.value)}
                  placeholder="store-name"
                  required
                  data-testid="input-shopify-domain"
                />
                <span className="text-muted-foreground text-sm whitespace-nowrap">.myshopify.com</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Enter just the store name, or the full myshopify.com domain
              </p>
            </div>
            <div>
              <Label>Client ID</Label>
              <Input
                value={shopifyClientId}
                onChange={(e) => setShopifyClientId(e.target.value)}
                placeholder="cdeabdbd1172861f6cf05f7894d6589c"
                required
                className="mt-1 font-mono text-sm"
                data-testid="input-shopify-client-id"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Found in Dev Dashboard → App → Settings → Credentials
              </p>
            </div>
            <div>
              <Label>Client Secret</Label>
              <Input
                type="password"
                value={shopifyClientSecret}
                onChange={(e) => setShopifyClientSecret(e.target.value)}
                placeholder="••••••••••••••••••••••••••••••••"
                required
                className="mt-1 font-mono"
                data-testid="input-shopify-client-secret"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Click the eye icon in Dev Dashboard to reveal, then copy
              </p>
            </div>
            {shopifyError && (
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-sm">
                <p className="text-rose-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {shopifyError}
                </p>
              </div>
            )}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-sm">
              <p className="text-blue-300 font-medium flex items-center gap-2">
                <FileText className="w-4 h-4" />
                New Dev Dashboard Flow (Jan 2026+)
              </p>
              <p className="text-muted-foreground mt-1">
                Client creates app in <a href="https://dev.shopify.com" target="_blank" className="text-blue-400 hover:underline">dev.shopify.com</a>, then provides the Client ID and Secret from the Settings page.
              </p>
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={shopifyConnectMutation.isPending || !shopifyDomain || !shopifyClientId || !shopifyClientSecret}
              data-testid="btn-submit-shopify-connect"
            >
              {shopifyConnectMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Connect Store
                </>
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* GA4 Connect Dialog */}
      <Dialog open={!!ga4ConnectClient} onOpenChange={(open) => { if (!open) { setGa4ConnectClient(null); setGa4Error(null); setSelectedGa4Property(""); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Connect Google Analytics 4
            </DialogTitle>
            <DialogDescription>
              Connect a GA4 property for {ga4ConnectClient?.company} to enable analytics data in audits.
            </DialogDescription>
          </DialogHeader>
          
          {!ga4Status?.connected ? (
            <div className="space-y-4">
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <p className="text-amber-400 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Google Account Not Connected
                </p>
                <p className="text-muted-foreground mt-2 text-sm">
                  First, connect your performance Google account to access GA4 properties.
                </p>
              </div>
              <Button 
                className="w-full"
                onClick={() => window.open("/api/auth/google", "_blank")}
                data-testid="btn-connect-google"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Connect Google Account
              </Button>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-sm">
                <p className="text-blue-300 font-medium">Setup Requirements</p>
                <ul className="text-muted-foreground mt-1 text-xs list-disc list-inside space-y-1">
                  <li>GOOGLE_CLIENT_ID environment variable</li>
                  <li>GOOGLE_CLIENT_SECRET environment variable</li>
                  <li>Your performance account needs access to client GA4 properties</li>
                </ul>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const property = availableGa4Properties?.find((p: any) => p.propertyId === selectedGa4Property);
                if (ga4ConnectClient && selectedGa4Property && property) {
                  ga4ConnectMutation.mutate({ 
                    clientId: ga4ConnectClient.id, 
                    propertyId: property.propertyId,
                    propertyName: property.displayName
                  });
                }
              }}
              className="space-y-4"
            >
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
                <p className="text-emerald-400 text-sm flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  Connected as: {ga4Status.email || "Performance Account"}
                </p>
              </div>
              
              <div>
                <Label>Select GA4 Property</Label>
                <select
                  value={selectedGa4Property}
                  onChange={(e) => setSelectedGa4Property(e.target.value)}
                  className="mt-1 w-full bg-background border border-input rounded-md p-2 text-sm"
                  data-testid="select-ga4-property"
                  required
                >
                  <option value="">Choose a property...</option>
                  {availableGa4Properties?.map((property: any) => (
                    <option key={property.propertyId} value={property.propertyId}>
                      {property.displayName} ({property.propertyId}) - {property.accountName}
                    </option>
                  ))}
                </select>
                {availableGa4Properties?.length === 0 && (
                  <p className="text-xs text-amber-400 mt-1">
                    No properties found. Make sure your account has access to GA4 properties.
                  </p>
                )}
              </div>
              
              {ga4Error && (
                <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-sm">
                  <p className="text-rose-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    {ga4Error}
                  </p>
                </div>
              )}
              
              <Button 
                type="submit" 
                className="w-full" 
                disabled={ga4ConnectMutation.isPending || !selectedGa4Property}
                data-testid="btn-submit-ga4-connect"
              >
                {ga4ConnectMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Connect GA4 Property
                  </>
                )}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatMarkdown(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return escaped
    .replace(/## (.*?)(\n|$)/g, '<h2 class="text-lg font-semibold mt-6 mb-2 text-white">$1</h2>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>')
    .replace(/\[([\w-]+)\]/g, '<code class="text-xs bg-white/10 px-1.5 py-0.5 rounded text-primary">$1</code>')
    .replace(/^(\d+)\. (.*?)$/gm, '<div class="flex gap-2 mb-1"><span class="text-primary font-bold">$1.</span><span>$2</span></div>')
    .replace(/^- (.*?)$/gm, '<div class="flex gap-2 mb-1"><span class="text-primary">•</span><span>$1</span></div>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

function QuickInsightsDialog({ auditId, audit, onClose }: { auditId: number; audit: Audit; onClose: () => void }) {
  const [insights, setInsights] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const abortController = new AbortController();
    
    async function fetchInsights() {
      try {
        const response = await fetch(`/api/admin/audits/${auditId}/quick-insights`, {
          signal: abortController.signal,
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to generate insights');
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        
        if (!reader) throw new Error('No response stream');
        
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.done) {
                  setIsLoading(false);
                  return;
                }
                if (data.error) {
                  throw new Error(data.error);
                }
                if (data.content && !abortController.signal.aborted) {
                  setInsights(prev => prev + data.content);
                }
              } catch (e) {
                if (e instanceof SyntaxError) continue;
                throw e;
              }
            }
          }
        }
        setIsLoading(false);
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        if (!abortController.signal.aborted) {
          setError(err.message || 'Failed to generate insights');
          setIsLoading(false);
        }
      }
    }
    
    fetchInsights();
    return () => { abortController.abort(); };
  }, [auditId]);

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            Quick Insights
          </DialogTitle>
          <DialogDescription>
            AI-generated analysis for {audit.targetUrl} {audit.grade ? `(Grade: ${audit.grade})` : ''}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="flex-1 pr-4">
          {error ? (
            <div className="flex items-center gap-2 text-rose-400 p-4">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          ) : (
            <div className="prose prose-invert prose-sm max-w-none">
              {isLoading && !insights && (
                <div className="flex items-center gap-3 py-8 justify-center text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analyzing {audit.targetUrl} findings...</span>
                </div>
              )}
              <div 
                className="whitespace-pre-wrap"
                data-testid="text-quick-insights-content"
                dangerouslySetInnerHTML={{ __html: formatMarkdown(insights) }}
              />
              {isLoading && insights && (
                <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-1" />
              )}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function AuditsTable() {
  const queryClient = useQueryClient();
  const [isRunOpen, setIsRunOpen] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<Audit | null>(null);
  const [findingsAuditId, setFindingsAuditId] = useState<number | null>(null);
  const [insightsAudit, setInsightsAudit] = useState<Audit | null>(null);
  const [progressAuditId, setProgressAuditId] = useState<number | null>(null);
  const [auditForm, setAuditForm] = useState({
    clientId: "",
    targetUrl: "",
    mode: "deep" as "quick" | "standard" | "deep",
  });
  
  const { data: audits, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/audits"],
    queryFn: async () => {
      const res = await fetch("/api/admin/audits", { credentials: "include" });
      const data = await res.json();
      return data.audits as Audit[];
    },
    refetchInterval: 3000,
    staleTime: 0,
  });

  const runningAuditIds = (audits || []).filter(a => a.status === 'running').map(a => a.id);
  
  const { data: allRunningProgress } = useQuery({
    queryKey: ["/api/admin/audits/running-progress", ...runningAuditIds, progressAuditId],
    queryFn: async () => {
      const ids = runningAuditIds.length > 0 ? runningAuditIds : (progressAuditId ? [progressAuditId] : []);
      if (ids.length === 0) return {};
      const results: Record<number, { status: string; progressPercent: number; currentStep: string; progressLogs: string[]; startedAt: string; finishedAt: string | null }> = {};
      await Promise.all(ids.map(async (id) => {
        try {
          const res = await fetch(`/api/admin/audits/${id}/progress`, { credentials: "include" });
          const data = await res.json();
          results[id] = data;
        } catch {}
      }));
      return results;
    },
    enabled: runningAuditIds.length > 0 || !!progressAuditId,
    refetchInterval: runningAuditIds.length > 0 || progressAuditId ? 2000 : false,
    staleTime: 0,
  });
  
  const progressData = progressAuditId ? allRunningProgress?.[progressAuditId] || null : null;

  const { data: clients } = useQuery({
    queryKey: ["/api/admin/clients"],
    queryFn: async () => {
      const res = await fetch("/api/admin/clients");
      const data = await res.json();
      return (data.clients || []) as Client[];
    },
  });

  const runAuditMutation = useMutation({
    mutationFn: async (data: typeof auditForm) => {
      const res = await fetch("/api/admin/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, clientId: parseInt(data.clientId) }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits"] });
      setIsRunOpen(false);
      setAuditForm({ clientId: "", targetUrl: "", mode: "deep" });
    },
  });

  const rerunAuditMutation = useMutation({
    mutationFn: async (auditId: number) => {
      const res = await fetch(`/api/admin/audits/${auditId}/rerun`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to re-run audit");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits"] });
    },
  });

  const deleteAuditMutation = useMutation({
    mutationFn: async (auditId: number) => {
      const res = await fetch(`/api/admin/audits/${auditId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to delete audit");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audits"] });
    },
  });
  
  // If viewing findings, render the FindingsViewer instead (must be after all hooks)
  if (findingsAuditId !== null) {
    return <FindingsViewer auditId={findingsAuditId} onBack={() => setFindingsAuditId(null)} />;
  }

  const statusConfig: Record<string, { icon: typeof CheckCircle; color: string; label: string }> = {
    pending: { icon: Clock, color: "text-yellow-400", label: "Pending" },
    running: { icon: Loader2, color: "text-blue-400", label: "Running" },
    completed: { icon: CheckCircle, color: "text-green-400", label: "Completed" },
    failed: { icon: XCircle, color: "text-rose-400", label: "Failed" },
  };

  const gradeColors: Record<string, string> = {
    "A+": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    "A": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    "B+": "bg-green-500/20 text-green-400 border-green-500/30",
    "B": "bg-green-500/20 text-green-400 border-green-500/30",
    "C+": "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    "C": "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    "D+": "bg-orange-500/20 text-orange-400 border-orange-500/30",
    "D": "bg-orange-500/20 text-orange-400 border-orange-500/30",
    "F": "bg-rose-500/20 text-rose-400 border-rose-500/30",
  };

  const getClientName = (clientId: number) => {
    const client = Array.isArray(clients) ? clients.find((c) => c.id === clientId) : undefined;
    return client ? `${client.name} (${client.company})` : `Client #${clientId}`;
  };

  if (isLoading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-display">Audits ({audits?.length || 0})</h2>
        <div className="flex gap-2">
          <Dialog open={isRunOpen} onOpenChange={setIsRunOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-run-audit">
                <Play className="w-4 h-4 mr-2" />
                Run Audit
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Run Website Audit</DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAuditMutation.mutate(auditForm);
                }}
                className="space-y-4"
              >
                <div>
                  <Label>Client</Label>
                  <Select
                    value={auditForm.clientId}
                    onValueChange={(value) => setAuditForm({ ...auditForm, clientId: value })}
                  >
                    <SelectTrigger data-testid="select-audit-client">
                      <SelectValue placeholder="Select a client" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.isArray(clients) && clients.map((client) => (
                        <SelectItem key={client.id} value={client.id.toString()}>
                          {client.name} ({client.company})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Website URL</Label>
                  <Input
                    type="url"
                    placeholder="https://example.com"
                    value={auditForm.targetUrl}
                    onChange={(e) => setAuditForm({ ...auditForm, targetUrl: e.target.value })}
                    data-testid="input-audit-url"
                    required
                  />
                </div>
                <div className="bg-muted/30 rounded-lg p-3 border border-white/10">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="font-medium">Thorough Mode</span>
                    <span className="text-muted-foreground">- All 522 features, best accuracy (~10-15 min)</span>
                  </div>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={runAuditMutation.isPending || !auditForm.clientId || !auditForm.targetUrl}
                  data-testid="button-submit-audit"
                >
                  {runAuditMutation.isPending ? "Starting..." : "Start Audit"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-left p-3 text-muted-foreground font-medium">Client</th>
              <th className="text-left p-3 text-muted-foreground font-medium">URL</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Status</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Score</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Issues</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Date</th>
              <th className="text-left p-3 text-muted-foreground font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {audits?.map((audit) => {
              const StatusIcon = statusConfig[audit.status]?.icon || Clock;
              return (
                <tr key={audit.id} className="border-b border-white/5 hover:bg-white/5" data-testid={`row-audit-${audit.id}`}>
                  <td className="p-3 font-medium">{getClientName(audit.clientId)}</td>
                  <td className="p-3">
                    <a
                      href={audit.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-1"
                    >
                      {new URL(audit.targetUrl).hostname}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                  <td className="p-3">
                    <div className={`flex flex-col gap-1`}>
                      <div className={`flex items-center gap-2 ${statusConfig[audit.status]?.color}`}>
                        <StatusIcon className={`w-4 h-4 ${audit.status === "running" ? "animate-spin" : ""}`} />
                        {statusConfig[audit.status]?.label}
                      </div>
                      {audit.status === "running" && (() => {
                        const progress = allRunningProgress?.[audit.id];
                        let percent = progress?.progressPercent || 0;
                        let step = progress?.currentStep || '';
                        if (!percent && audit.progressLogs && audit.progressLogs.length > 0) {
                          const logText = audit.progressLogs.join(' ').toLowerCase();
                          let steps = 0;
                          if (logText.includes('starting') || logText.includes('initializ')) steps = 1;
                          if (logText.includes('shopify') || logText.includes('store data')) steps = 2;
                          if (logText.includes('lighthouse') || logText.includes('pagespeed')) steps = 3;
                          if (logText.includes('builtwith') || logText.includes('tech stack')) steps = 4;
                          if (logText.includes('crawl') || logText.includes('frontend')) steps = 5;
                          if (logText.includes('ga4') || logText.includes('analytics')) steps = 6;
                          if (logText.includes('ai') || logText.includes('claude') || logText.includes('scoring')) steps = 7;
                          percent = Math.min(Math.round((steps / 8) * 100), 95) || 5;
                          const lastLog = audit.progressLogs[audit.progressLogs.length - 1] || '';
                          step = lastLog.replace(/^\[.*?\]\s*/, '') || 'Processing...';
                        }
                        if (!step) step = 'Starting...';
                        return (
                          <div className="mt-2 space-y-1" data-testid={`progress-bar-audit-${audit.id}`}>
                            <div className="w-full bg-white/20 rounded-full h-2.5 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700 ease-out"
                                style={{ width: `${Math.max(percent, 3)}%` }}
                              />
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-blue-300 truncate max-w-[150px]">{step}</span>
                              <span className="text-xs text-blue-400 font-mono font-bold">{percent}%</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </td>
                  <td className="p-3">
                    {audit.status === "completed" && audit.grade ? (
                      <Badge className={`${gradeColors[audit.grade] || "bg-gray-500/20"}`}>
                        {audit.grade} ({audit.overallScore}%)
                      </Badge>
                    ) : audit.status === "failed" ? (
                      <span className="text-rose-400 text-sm">Error</span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="p-3">
                    {audit.status === "completed" ? (
                      <div className="flex gap-2 text-sm">
                        {(() => {
                          const failed = (audit.featuresChecked || 0) - (audit.featuresPassed || 0);
                          const hasCritical = audit.issuesCritical !== null && audit.issuesCritical > 0;
                          const hasWarning = audit.issuesWarning !== null && audit.issuesWarning > 0;
                          if (hasCritical || hasWarning) {
                            return (
                              <>
                                {hasCritical && <span className="text-rose-400">{audit.issuesCritical} critical</span>}
                                {hasWarning && <span className="text-yellow-400">{audit.issuesWarning} warnings</span>}
                              </>
                            );
                          }
                          if (failed > 0) {
                            return <span className="text-rose-400">{failed} failed</span>;
                          }
                          return <span className="text-green-400">None</span>;
                        })()}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="p-3 text-muted-foreground text-sm">
                    {new Date(audit.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-3 flex gap-1">
                    {audit.status === "running" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setProgressAuditId(audit.id)}
                        data-testid={`button-progress-audit-${audit.id}`}
                        className="text-blue-400 hover:text-blue-300"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    )}
                    {audit.status === "completed" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setInsightsAudit(audit)}
                        className="text-yellow-400 hover:text-yellow-300"
                        data-testid={`button-insights-audit-${audit.id}`}
                        title="Quick AI Insights"
                      >
                        <Sparkles className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedAudit(audit)}
                      disabled={audit.status !== "completed" && audit.status !== "failed"}
                      data-testid={`button-view-audit-${audit.id}`}
                    >
                      <FileSearch className="w-4 h-4" />
                    </Button>
                    {(audit.status === "completed" || audit.status === "failed") && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm("Re-run this audit? A new audit will be created and compared against this one.")) {
                            rerunAuditMutation.mutate(audit.id);
                          }
                        }}
                        disabled={rerunAuditMutation.isPending}
                        className="text-cyan-400 hover:text-cyan-300"
                        data-testid={`button-rerun-audit-${audit.id}`}
                        title="Re-run audit (compare with previous)"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm("Delete this audit and all its findings? This cannot be undone.")) {
                          deleteAuditMutation.mutate(audit.id);
                        }
                      }}
                      disabled={deleteAuditMutation.isPending}
                      className="text-red-400 hover:text-red-300"
                      data-testid={`button-delete-audit-${audit.id}`}
                      title="Delete audit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {(!audits || audits.length === 0) && (
          <div className="text-center py-12 text-muted-foreground">
            No audits yet. Run an audit on a client's website to get started.
          </div>
        )}
      </div>

      <Dialog open={!!selectedAudit} onOpenChange={(open) => !open && setSelectedAudit(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSearch className="w-5 h-5" />
              Audit Results: {selectedAudit?.targetUrl && new URL(selectedAudit.targetUrl).hostname}
            </DialogTitle>
          </DialogHeader>
          {selectedAudit && (
            <div className="space-y-6">
              {selectedAudit.status === "failed" ? (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-rose-400 mb-2">
                    <XCircle className="w-5 h-5" />
                    <span className="font-medium">Audit Failed</span>
                  </div>
                  <p className="text-muted-foreground">{selectedAudit.errorMessage || "Unknown error occurred"}</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="border-white/10">
                      <CardContent className="pt-4">
                        <div className="text-center">
                          <div className={`text-3xl font-bold ${gradeColors[selectedAudit.grade || ""] ? gradeColors[selectedAudit.grade || ""].split(" ")[1] : "text-white"}`}>
                            {selectedAudit.grade || "-"}
                          </div>
                          <div className="text-muted-foreground text-sm">Grade</div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-white/10">
                      <CardContent className="pt-4">
                        <div className="text-center">
                          <div className="text-3xl font-bold text-primary">
                            {selectedAudit.overallScore || 0}%
                          </div>
                          <div className="text-muted-foreground text-sm">Score</div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-white/10">
                      <CardContent className="pt-4">
                        <div className="text-center">
                          <div className="text-3xl font-bold text-green-400">
                            {selectedAudit.featuresPassed || 0}/{selectedAudit.featuresChecked || 0}
                          </div>
                          <div className="text-muted-foreground text-sm">Features Passed</div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-white/10">
                      <CardContent className="pt-4">
                        <div className="text-center flex items-center justify-center gap-2">
                          <Globe className="w-5 h-5 text-muted-foreground" />
                          <div>
                            <div className="font-medium">{selectedAudit.platform || "Unknown"}</div>
                            <div className="text-muted-foreground text-sm">{selectedAudit.region || "-"}</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="flex justify-center gap-3">
                    <Button 
                      onClick={() => {
                        setSelectedAudit(null);
                        setFindingsAuditId(selectedAudit.id);
                      }}
                      data-testid="button-review-findings"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Review All Findings ({selectedAudit.featuresChecked || 0} checks)
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => {
                        if (confirm("Re-run this audit? A new audit will be created and compared against this one.")) {
                          rerunAuditMutation.mutate(selectedAudit.id);
                          setSelectedAudit(null);
                        }
                      }}
                      disabled={rerunAuditMutation.isPending}
                      data-testid="button-rerun-from-detail"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Re-run Audit
                    </Button>
                  </div>

                  {selectedAudit.previousAuditId && (
                    <AuditComparisonChart auditId={selectedAudit.id} />
                  )}

                  {selectedAudit.issuesCritical !== null && selectedAudit.issuesCritical > 0 && (
                    <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-rose-400 mb-2">
                        <AlertTriangle className="w-5 h-5" />
                        <span className="font-medium">{selectedAudit.issuesCritical} Critical Issues Found</span>
                      </div>
                    </div>
                  )}

                  {selectedAudit.sectorScores && Object.keys(selectedAudit.sectorScores).length > 0 && (
                    <div>
                      <h3 className="font-medium mb-3 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Sector Scores
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {Object.entries(selectedAudit.sectorScores).map(([sector, score]) => (
                          <div key={sector} className="bg-white/5 rounded-lg p-3 flex justify-between items-center">
                            <span className="text-sm">{sector}</span>
                            <Badge variant="outline" className={score >= 70 ? "text-green-400" : score >= 40 ? "text-yellow-400" : "text-rose-400"}>
                              {Math.round(score)}%
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedAudit.topRecommendations && selectedAudit.topRecommendations.length > 0 && (
                    <div>
                      <h3 className="font-medium mb-3 flex items-center gap-2">
                        <Zap className="w-4 h-4" />
                        Top Recommendations
                      </h3>
                      <div className="space-y-3">
                        {selectedAudit.topRecommendations.slice(0, 5).map((rec, idx) => (
                          <div key={idx} className="bg-white/5 rounded-lg p-4">
                            <div className="flex items-start justify-between mb-2">
                              <span className="font-medium">{rec.title}</span>
                              <Badge variant="outline" className="ml-2">{rec.sector}</Badge>
                            </div>
                            <p className="text-muted-foreground text-sm">{rec.description}</p>
                            <p className="text-primary text-sm mt-2">Impact: {rec.impact}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedAudit.technologies && Object.keys(selectedAudit.technologies).length > 0 && (
                    <div>
                      <h3 className="font-medium mb-3">Detected Technologies</h3>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(selectedAudit.technologies).flatMap(([category, techs]) =>
                          Array.isArray(techs) ? techs.map((tech) => (
                            <Badge key={`${category}-${tech}`} variant="secondary">
                              {tech}
                            </Badge>
                          )) : []
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!progressAuditId} onOpenChange={(open) => !open && setProgressAuditId(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Loader2 className={`w-5 h-5 ${progressData?.status === 'running' ? 'animate-spin' : ''}`} />
              Audit Progress Console
            </DialogTitle>
            <DialogDescription>
              {progressData?.status === 'running' 
                ? 'Live progress from the audit scanner...' 
                : progressData?.status === 'completed' 
                  ? 'Audit completed successfully' 
                  : progressData?.status === 'failed' 
                    ? 'Audit failed' 
                    : 'Loading...'}
            </DialogDescription>
          </DialogHeader>
          {progressData && progressData.status === 'running' && (
            <div className="space-y-2 mb-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">{progressData.currentStep || 'Processing...'}</span>
                <span className="text-blue-400 font-mono font-bold">{progressData.progressPercent || 0}%</span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700 ease-out"
                  style={{ width: `${progressData.progressPercent || 0}%` }}
                />
              </div>
            </div>
          )}
          <div className="bg-black/80 rounded-lg p-4 font-mono text-xs text-green-400 h-[400px] overflow-y-auto" data-testid="console-progress-logs">
            {progressData?.progressLogs && progressData.progressLogs.length > 0 ? (
              progressData.progressLogs.map((log, idx) => (
                <div key={idx} className="py-0.5 border-b border-white/5">
                  {log}
                </div>
              ))
            ) : (
              <div className="text-muted-foreground">Waiting for progress updates...</div>
            )}
          </div>
          <div className="flex justify-between items-center text-sm text-muted-foreground">
            <span>
              {progressData?.startedAt && `Started: ${new Date(progressData.startedAt).toLocaleTimeString()}`}
            </span>
            <span>
              {progressData?.finishedAt 
                ? `Finished: ${new Date(progressData.finishedAt).toLocaleTimeString()}`
                : progressData?.status === 'running' 
                  ? 'Running...' 
                  : ''}
            </span>
          </div>
        </DialogContent>
      </Dialog>

      {insightsAudit && (
        <QuickInsightsDialog 
          auditId={insightsAudit.id} 
          audit={insightsAudit} 
          onClose={() => setInsightsAudit(null)} 
        />
      )}
    </div>
  );
}

// Types for Detection Issues / Issue Queue
type DetectionIssue = {
  id: number;
  findingId: number | null;
  featureId: string;
  auditId: number | null;
  targetUrl: string | null;
  issueType: "false_positive" | "false_negative" | "no_data" | "inaccurate" | "timeout" | "other";
  status: "flagged" | "confirmed" | "fix_pending" | "fixed" | "retest" | "resolved" | "wont_fix";
  description: string;
  expectedResult: string | null;
  actualResult: string | null;
  evidenceUrl: string | null;
  priority: "low" | "medium" | "high" | "critical";
  assignedTo: string | null;
  fixNotes: string | null;
  resolvedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

type DetectionIssueStats = Record<string, number>;

function IssueQueuePanel() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIssue, setSelectedIssue] = useState<DetectionIssue | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newIssue, setNewIssue] = useState({
    featureId: "",
    issueType: "inaccurate" as DetectionIssue["issueType"],
    description: "",
    expectedResult: "",
    actualResult: "",
    priority: "medium" as DetectionIssue["priority"],
    targetUrl: "",
  });

  const { data: issuesData, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/issues", statusFilter],
    queryFn: async () => {
      const url = statusFilter === "all" 
        ? "/api/admin/issues" 
        : `/api/admin/issues/status/${statusFilter}`;
      const res = await fetch(url);
      const data = await res.json();
      return data.issues as DetectionIssue[];
    },
  });

  const { data: statsData } = useQuery({
    queryKey: ["/api/admin/issues/stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/issues/stats");
      const data = await res.json();
      return data.stats as DetectionIssueStats;
    },
  });

  const createIssueMutation = useMutation({
    mutationFn: async (issue: Partial<DetectionIssue>) => {
      const res = await fetch("/api/admin/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(issue),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create issue");
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/issues/stats"] });
      setIsCreateOpen(false);
      setNewIssue({
        featureId: "",
        issueType: "inaccurate",
        description: "",
        expectedResult: "",
        actualResult: "",
        priority: "medium",
        targetUrl: "",
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, fixNotes }: { id: number; status: string; fixNotes?: string }) => {
      const res = await fetch(`/api/admin/issues/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, fixNotes }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update status");
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/issues/stats"] });
      setSelectedIssue(null);
    },
  });

  const statusColors: Record<string, string> = {
    flagged: "bg-red-500/20 text-red-400 border-red-500/30",
    confirmed: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    fix_pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    fixed: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    retest: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    resolved: "bg-green-500/20 text-green-400 border-green-500/30",
    wont_fix: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30",
  };

  const priorityColors: Record<string, string> = {
    low: "bg-zinc-500/20 text-zinc-400",
    medium: "bg-yellow-500/20 text-yellow-400",
    high: "bg-orange-500/20 text-orange-400",
    critical: "bg-red-500/20 text-red-400",
  };

  const issueTypeLabels: Record<string, string> = {
    false_positive: "False Positive",
    false_negative: "False Negative",
    no_data: "No Data",
    inaccurate: "Inaccurate",
    timeout: "Timeout",
    other: "Other",
  };

  const statusLabels: Record<string, string> = {
    flagged: "Flagged",
    confirmed: "Confirmed",
    fix_pending: "Fix Pending",
    fixed: "Fixed",
    retest: "Re-test",
    resolved: "Resolved",
    wont_fix: "Won't Fix",
  };

  const totalActive = (statsData?.flagged || 0) + (statsData?.confirmed || 0) + (statsData?.fix_pending || 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-display flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-400" />
            Detection Issue Queue
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Track and fix detection issues across the 522 audit features
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-create-issue">
                <Plus className="w-4 h-4 mr-2" />
                Report Issue
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Report Detection Issue</DialogTitle>
              </DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); createIssueMutation.mutate(newIssue); }} className="space-y-4">
                <div>
                  <Label>Feature ID</Label>
                  <Input
                    placeholder="e.g., 1.1, 15.3"
                    value={newIssue.featureId}
                    onChange={(e) => setNewIssue({ ...newIssue, featureId: e.target.value })}
                    required
                    data-testid="input-issue-feature-id"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Issue Type</Label>
                    <Select value={newIssue.issueType} onValueChange={(v: any) => setNewIssue({ ...newIssue, issueType: v })}>
                      <SelectTrigger data-testid="select-issue-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="false_positive">False Positive</SelectItem>
                        <SelectItem value="false_negative">False Negative</SelectItem>
                        <SelectItem value="no_data">No Data</SelectItem>
                        <SelectItem value="inaccurate">Inaccurate</SelectItem>
                        <SelectItem value="timeout">Timeout</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority</Label>
                    <Select value={newIssue.priority} onValueChange={(v: any) => setNewIssue({ ...newIssue, priority: v })}>
                      <SelectTrigger data-testid="select-issue-priority">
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
                  <Label>Target URL (optional)</Label>
                  <Input
                    placeholder="https://example.com"
                    value={newIssue.targetUrl}
                    onChange={(e) => setNewIssue({ ...newIssue, targetUrl: e.target.value })}
                    data-testid="input-issue-url"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Describe the detection issue..."
                    value={newIssue.description}
                    onChange={(e) => setNewIssue({ ...newIssue, description: e.target.value })}
                    required
                    rows={3}
                    data-testid="input-issue-description"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Expected Result</Label>
                    <Textarea
                      placeholder="What should have been detected..."
                      value={newIssue.expectedResult}
                      onChange={(e) => setNewIssue({ ...newIssue, expectedResult: e.target.value })}
                      rows={2}
                    />
                  </div>
                  <div>
                    <Label>Actual Result</Label>
                    <Textarea
                      placeholder="What was actually detected..."
                      value={newIssue.actualResult}
                      onChange={(e) => setNewIssue({ ...newIssue, actualResult: e.target.value })}
                      rows={2}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={createIssueMutation.isPending} data-testid="button-submit-issue">
                  {createIssueMutation.isPending ? "Submitting..." : "Submit Issue"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {Object.entries(statusLabels).map(([status, label]) => (
          <Card 
            key={status} 
            className={`cursor-pointer transition-all border ${statusFilter === status ? "ring-2 ring-primary" : "border-white/10 hover:border-white/20"}`}
            onClick={() => setStatusFilter(statusFilter === status ? "all" : status)}
          >
            <CardContent className="p-3 text-center">
              <div className="text-2xl font-bold">{statsData?.[status] || 0}</div>
              <div className="text-xs text-muted-foreground capitalize">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="bg-card/30 rounded-lg p-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">Active Issues:</span>
          <Badge variant="outline" className="bg-red-500/20 text-red-400">{totalActive}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-sm text-muted-foreground">Filter:</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Issues</SelectItem>
              {Object.entries(statusLabels).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-8">Loading issues...</div>
      ) : !issuesData?.length ? (
        <div className="text-center py-12 text-muted-foreground">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No issues found. The detection system is working well!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {issuesData.map((issue) => (
            <Card 
              key={issue.id} 
              className="border-white/10 hover:border-white/20 transition-all cursor-pointer"
              onClick={() => setSelectedIssue(issue)}
              data-testid={`row-issue-${issue.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className={priorityColors[issue.priority]}>
                      {issue.priority}
                    </Badge>
                    <Badge variant="outline" className={statusColors[issue.status]}>
                      {statusLabels[issue.status]}
                    </Badge>
                    <span className="font-mono text-sm text-muted-foreground">
                      Feature {issue.featureId}
                    </span>
                    <span className="text-sm">
                      {issueTypeLabels[issue.issueType]}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(issue.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                  {issue.description}
                </p>
                {issue.targetUrl && (
                  <p className="mt-1 text-xs text-primary/70 truncate">
                    {issue.targetUrl}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Sheet open={!!selectedIssue} onOpenChange={() => setSelectedIssue(null)}>
        <SheetContent className="w-[500px] sm:w-[600px]">
          {selectedIssue && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  Issue #{selectedIssue.id} - Feature {selectedIssue.featureId}
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                <div className="flex gap-2">
                  <Badge variant="outline" className={priorityColors[selectedIssue.priority]}>
                    {selectedIssue.priority}
                  </Badge>
                  <Badge variant="outline" className={statusColors[selectedIssue.status]}>
                    {statusLabels[selectedIssue.status]}
                  </Badge>
                  <Badge variant="outline">
                    {issueTypeLabels[selectedIssue.issueType]}
                  </Badge>
                </div>

                <div>
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="mt-1">{selectedIssue.description}</p>
                </div>

                {selectedIssue.targetUrl && (
                  <div>
                    <Label className="text-muted-foreground">Target URL</Label>
                    <a href={selectedIssue.targetUrl} target="_blank" rel="noopener noreferrer" className="mt-1 text-primary hover:underline flex items-center gap-1">
                      {selectedIssue.targetUrl}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Expected Result</Label>
                    <p className="mt-1 text-sm">{selectedIssue.expectedResult || "Not specified"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Actual Result</Label>
                    <p className="mt-1 text-sm">{selectedIssue.actualResult || "Not specified"}</p>
                  </div>
                </div>

                {selectedIssue.fixNotes && (
                  <div>
                    <Label className="text-muted-foreground">Fix Notes</Label>
                    <p className="mt-1 text-sm">{selectedIssue.fixNotes}</p>
                  </div>
                )}

                <div className="border-t border-white/10 pt-4">
                  <Label className="text-muted-foreground mb-2 block">Update Status</Label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(statusLabels).map(([status, label]) => (
                      <Button
                        key={status}
                        variant={selectedIssue.status === status ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateStatusMutation.mutate({ id: selectedIssue.id, status })}
                        disabled={updateStatusMutation.isPending}
                        data-testid={`button-status-${status}`}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-muted-foreground">
                  Created: {new Date(selectedIssue.createdAt).toLocaleString()}
                  {selectedIssue.resolvedAt && (
                    <span> | Resolved: {new Date(selectedIssue.resolvedAt).toLocaleString()}</span>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// Types for Master Config
type MasterSector = {
  id: number;
  sectorId: number;
  name: string;
  slug: string;
  description: string | null;
  weight: string | null;
  whyCritical: string | null;
  typicalImpact: string | null;
  featureCount: number | null;
  isActive: number | null;
  sortOrder: number | null;
};

type MasterFeature = {
  id: number;
  featureId: string;
  sectorId: number;
  name: string;
  definition: string | null;
  whyItMatters: string | null;
  tier: string | null;
  maxScore: number | null;
  weight: string | null;
  requiresHumanReview: number | null;
  evidenceRequired: number | null;
  screenshotRequired: number | null;
  isActive: number | null;
};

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

function ReviewersPanel() {
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedReviewer, setSelectedReviewer] = useState<Reviewer | null>(null);
  const [formData, setFormData] = useState({
    userId: "",
    displayName: "",
    email: "",
    location: "",
    ratePerItem: 50
  });

  const { data: reviewersData, isLoading } = useQuery({
    queryKey: ["/api/admin/reviewers"],
    queryFn: async () => {
      const res = await fetch("/api/admin/reviewers", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch reviewers");
      return res.json();
    }
  });

  const { data: pendingPayments } = useQuery({
    queryKey: ["/api/admin/reviewers/payments/pending"],
    queryFn: async () => {
      const res = await fetch("/api/admin/reviewers/payments/pending", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch pending payments");
      return res.json();
    }
  });

  const createReviewer = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch("/api/admin/reviewers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to create reviewer");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviewers"] });
      setShowAddDialog(false);
      setFormData({ userId: "", displayName: "", email: "", location: "", ratePerItem: 50 });
    }
  });

  const updateReviewer = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<typeof formData> }) => {
      const res = await fetch(`/api/admin/reviewers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to update reviewer");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviewers"] });
      setSelectedReviewer(null);
    }
  });

  const deactivateReviewer = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/reviewers/${id}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to deactivate reviewer");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviewers"] });
    }
  });

  const markPaid = useMutation({
    mutationFn: async (logIds: number[]) => {
      const res = await fetch("/api/admin/reviewers/payments/mark-paid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logIds }),
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to mark payments");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviewers/payments/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviewers"] });
    }
  });

  const reviewers: Reviewer[] = reviewersData?.reviewers || [];
  const pending = pendingPayments?.pendingByReviewer || [];

  const formatCurrency = (cents: number) => {
    return `R${(cents / 100).toFixed(2)}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Reviewer Management</h2>
          <p className="text-muted-foreground">Manage your Philippines-based audit review team</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button data-testid="btn-add-reviewer">
              <Plus className="w-4 h-4 mr-2" />
              Add Reviewer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Reviewer</DialogTitle>
              <DialogDescription>Create a new reviewer profile for the audit team</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>User ID</Label>
                <Input
                  value={formData.userId}
                  onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                  placeholder="user_abc123"
                  data-testid="input-reviewer-userid"
                />
              </div>
              <div className="space-y-2">
                <Label>Display Name</Label>
                <Input
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  placeholder="John Doe"
                  data-testid="input-reviewer-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john@example.com"
                  data-testid="input-reviewer-email"
                />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Manila, Philippines"
                  data-testid="input-reviewer-location"
                />
              </div>
              <div className="space-y-2">
                <Label>Rate per Item (cents)</Label>
                <Input
                  type="number"
                  value={formData.ratePerItem}
                  onChange={(e) => setFormData({ ...formData, ratePerItem: parseInt(e.target.value) || 0 })}
                  placeholder="50"
                  data-testid="input-reviewer-rate"
                />
                <p className="text-xs text-muted-foreground">
                  e.g., 50 = R0.50 per item
                </p>
              </div>
              <Button
                onClick={() => createReviewer.mutate(formData)}
                disabled={!formData.userId || !formData.displayName || createReviewer.isPending}
                className="w-full"
                data-testid="btn-submit-reviewer"
              >
                {createReviewer.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Create Reviewer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {pending.length > 0 && (
        <Card className="border-yellow-500/30 bg-yellow-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-500">
              <Wallet className="w-5 h-5" />
              Pending Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pending.map((p: { reviewerId: number; logs: any[]; totalAmount: number }) => {
                const reviewer = reviewers.find(r => r.id === p.reviewerId);
                return (
                  <div key={p.reviewerId} className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                    <div>
                      <p className="font-medium">{reviewer?.displayName || `Reviewer #${p.reviewerId}`}</p>
                      <p className="text-sm text-muted-foreground">{p.logs.length} items pending</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="font-bold text-lg">{formatCurrency(p.totalAmount)}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markPaid.mutate(p.logs.map(l => l.id))}
                        disabled={markPaid.isPending}
                        data-testid={`btn-pay-reviewer-${p.reviewerId}`}
                      >
                        {markPaid.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Mark Paid"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reviewers.map((reviewer) => (
          <Card key={reviewer.id} className={reviewer.isActive ? "" : "opacity-60"} data-testid={`card-reviewer-${reviewer.id}`}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{reviewer.displayName}</CardTitle>
                  <p className="text-sm text-muted-foreground">{reviewer.location || "Location not set"}</p>
                </div>
                <Badge variant={reviewer.isActive ? "default" : "secondary"}>
                  {reviewer.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Rate:</span>
                  <span className="font-medium">{formatCurrency(reviewer.ratePerItem)} / item</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Items Reviewed:</span>
                  <span className="font-medium">{reviewer.totalItemsReviewed}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Earnings:</span>
                  <span className="font-medium text-green-400">{formatCurrency(reviewer.totalEarnings)}</span>
                </div>
                {reviewer.lastActiveAt && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Last Active:</span>
                    <span className="font-medium">{new Date(reviewer.lastActiveAt).toLocaleDateString()}</span>
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedReviewer(reviewer)}
                    className="flex-1"
                    data-testid={`btn-edit-reviewer-${reviewer.id}`}
                  >
                    <Edit className="w-3 h-3 mr-1" />
                    Edit
                  </Button>
                  {reviewer.isActive ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deactivateReviewer.mutate(reviewer.id)}
                      disabled={deactivateReviewer.isPending}
                      data-testid={`btn-deactivate-reviewer-${reviewer.id}`}
                    >
                      Deactivate
                    </Button>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {reviewers.length === 0 && (
        <div className="text-center py-12">
          <UserCheck className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Reviewers Yet</h3>
          <p className="text-muted-foreground mb-4">Add your first reviewer to start tracking audit work</p>
          <Button onClick={() => setShowAddDialog(true)} data-testid="btn-add-reviewer-empty">
            <Plus className="w-4 h-4 mr-2" />
            Add Reviewer
          </Button>
        </div>
      )}

      <Dialog open={!!selectedReviewer} onOpenChange={() => setSelectedReviewer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Reviewer</DialogTitle>
          </DialogHeader>
          {selectedReviewer && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Display Name</Label>
                <Input
                  defaultValue={selectedReviewer.displayName}
                  onChange={(e) => setSelectedReviewer({ ...selectedReviewer, displayName: e.target.value })}
                  data-testid="input-edit-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  defaultValue={selectedReviewer.email || ""}
                  onChange={(e) => setSelectedReviewer({ ...selectedReviewer, email: e.target.value })}
                  data-testid="input-edit-email"
                />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input
                  defaultValue={selectedReviewer.location || ""}
                  onChange={(e) => setSelectedReviewer({ ...selectedReviewer, location: e.target.value })}
                  data-testid="input-edit-location"
                />
              </div>
              <div className="space-y-2">
                <Label>Rate per Item (cents)</Label>
                <Input
                  type="number"
                  defaultValue={selectedReviewer.ratePerItem}
                  onChange={(e) => setSelectedReviewer({ ...selectedReviewer, ratePerItem: parseInt(e.target.value) || 0 })}
                  data-testid="input-edit-rate"
                />
              </div>
              <Button
                onClick={() => updateReviewer.mutate({
                  id: selectedReviewer.id,
                  data: {
                    displayName: selectedReviewer.displayName,
                    email: selectedReviewer.email || "",
                    location: selectedReviewer.location || "",
                    ratePerItem: selectedReviewer.ratePerItem
                  }
                })}
                disabled={updateReviewer.isPending}
                className="w-full"
                data-testid="btn-save-reviewer"
              >
                {updateReviewer.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Save Changes
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

type CodeUpload = {
  id: number;
  clientId: number;
  fileName: string;
  originalFilename?: string;
  fileSize: number | null;
  fileCount: number | null;
  totalLines: number | null;
  storagePath: string | null;
  extractedPath: string | null;
  status: string;
  codeType: string | null;
  platform: string | null;
  analyzedAt: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

type CodeFinding = {
  id: number;
  clientId: number;
  uploadId: number | null;
  featureId: string;
  severity: string;
  category: string;
  title: string;
  description: string;
  filePath: string | null;
  lineNumber: number | null;
  codeSnippet: string | null;
  fixRecommendation: string;
  status: string;
  createdAt: string;
};

type CodeQualityScore = {
  id: number;
  clientId: number;
  uploadId: number | null;
  securityScore: number;
  performanceScore: number;
  accessibilityScore: number;
  maintainabilityScore: number;
  bestPracticesScore: number;
  overallScore: number;
  techStack: string[];
  platform: string | null;
  createdAt: string;
};

interface AutoScoreResult {
  featureId: string;
  score: number;
  maxScore: number;
  confidence: 'high' | 'medium' | 'low';
  source: 'shopify' | 'ga4' | 'combined';
  evidence: string;
  autoScored: boolean;
}

interface AutoScoringReport {
  clientId: number;
  generatedAt: string;
  shopifyConnected: boolean;
  ga4Connected: boolean;
  lighthouseRan: boolean;
  builtWithRan: boolean;
  crawlRan: boolean;
  totalFeaturesScored: number;
  scores: AutoScoreResult[];
  summary: {
    shopifyScored: number;
    ga4Scored: number;
    combinedScored: number;
    lighthouseScored: number;
    builtWithScored: number;
    crawlScored: number;
    avgConfidence: string;
  };
  message?: string;
}

function AutoScoringPanel() {
  const [scoringData, setScoringData] = useState<AutoScoringReport | null>(null);
  const [rescoreAuditId, setRescoreAuditId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ["/api/admin/integrations/verification-summary"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/verification-summary", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch summary");
      return res.json();
    },
  });

  const { data: auditsData } = useQuery({
    queryKey: ["/api/admin/audits"],
    queryFn: async () => {
      const res = await fetch("/api/admin/audits", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch audits");
      return res.json();
    },
  });

  const summary = summaryData?.summary || [];
  const audits = auditsData?.audits || [];

  const rescoreAudit = async (auditId: number) => {
    setRescoreAuditId(auditId);
    setIsLoading(true);
    setError(null);
    setScoringData(null);
    
    try {
      const res = await fetch(`/api/admin/audits/${auditId}/rescore`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      
      if (!res.ok || !data.success) {
        setError(data.error || "Re-scoring failed");
      } else if (data.report) {
        setScoringData(data.report);
      }
    } catch (err: any) {
      setError(err.message || "Failed to re-run auto-scoring");
    } finally {
      setIsLoading(false);
      setRescoreAuditId(null);
    }
  };

  const getScoreColor = (score: number, max: number) => {
    const pct = (score / max) * 100;
    if (pct >= 75) return "text-green-400";
    if (pct >= 50) return "text-yellow-400";
    return "text-red-400";
  };

  const getConfidenceBadge = (confidence: string) => {
    switch (confidence) {
      case 'high':
        return <Badge className="bg-green-500/20 text-green-400">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500/20 text-yellow-400">Medium</Badge>;
      case 'low':
        return <Badge className="bg-orange-500/20 text-orange-400">Low</Badge>;
      default:
        return <Badge variant="outline">{confidence}</Badge>;
    }
  };

  const getSourceBadge = (source: string) => {
    switch (source) {
      case 'shopify':
        return <Badge className="bg-purple-500/20 text-purple-400">Shopify</Badge>;
      case 'ga4':
        return <Badge className="bg-blue-500/20 text-blue-400">GA4</Badge>;
      case 'lighthouse':
        return <Badge className="bg-amber-500/20 text-amber-400">Lighthouse</Badge>;
      case 'builtwith':
        return <Badge className="bg-teal-500/20 text-teal-400">BuiltWith</Badge>;
      case 'frontend_crawl':
        return <Badge className="bg-pink-500/20 text-pink-400">Crawler</Badge>;
      case 'combined':
        return <Badge className="bg-cyan-500/20 text-cyan-400">Combined</Badge>;
      default:
        return <Badge variant="outline">{source}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-cyan-900/20 border-cyan-700/30">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-cyan-400 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-white font-medium">Auto-Scoring Runs Automatically</h3>
              <p className="text-gray-400 text-sm mt-1">
                When you create a new audit, all 5 integrations (Shopify, GA4, Lighthouse, BuiltWith, Frontend Crawler) run automatically in the background. 
                Scores are generated and saved as audit findings without any manual trigger needed. 
                This page lets you monitor integration status and re-run scoring if a client updates their store.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-lg flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-400" />
            Client Integration Status
          </CardTitle>
          <p className="text-gray-400 text-sm">Shopify and GA4 require manual setup. Lighthouse, BuiltWith, and Frontend Crawler run automatically using the client's domain.</p>
        </CardHeader>
        <CardContent>
          {summaryLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : summary.length === 0 ? (
            <p className="text-gray-500 text-sm py-4">No clients have been created yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">Client</TableHead>
                  <TableHead className="text-gray-400">Company</TableHead>
                  <TableHead className="text-gray-400">Shopify</TableHead>
                  <TableHead className="text-gray-400">GA4</TableHead>
                  <TableHead className="text-gray-400">Lighthouse</TableHead>
                  <TableHead className="text-gray-400">BuiltWith</TableHead>
                  <TableHead className="text-gray-400">Crawler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.map((item: any) => (
                  <TableRow key={item.clientId} className="border-gray-800">
                    <TableCell className="text-white font-medium">{item.clientName}</TableCell>
                    <TableCell className="text-gray-300">{item.company}</TableCell>
                    <TableCell>
                      {item.shopify?.connected ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-500" />
                      )}
                    </TableCell>
                    <TableCell>
                      {item.ga4?.connected ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-500" />
                      )}
                    </TableCell>
                    <TableCell><CheckCircle className="w-4 h-4 text-green-500" /></TableCell>
                    <TableCell><CheckCircle className="w-4 h-4 text-green-500" /></TableCell>
                    <TableCell><CheckCircle className="w-4 h-4 text-green-500" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-lg flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-cyan-400" />
            Re-Run Auto-Scoring
          </CardTitle>
          <p className="text-gray-400 text-sm">Use this if a client has made changes and you need to refresh their automated scores.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {audits.length === 0 ? (
            <p className="text-gray-500 text-sm">No audits have been created yet. Create an audit from the Audits page to get started.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">Audit ID</TableHead>
                  <TableHead className="text-gray-400">Target URL</TableHead>
                  <TableHead className="text-gray-400">Status</TableHead>
                  <TableHead className="text-gray-400">Created</TableHead>
                  <TableHead className="text-gray-400">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {audits.slice(0, 10).map((audit: any) => (
                  <TableRow key={audit.id} className="border-gray-800">
                    <TableCell className="text-white font-mono">#{audit.id}</TableCell>
                    <TableCell className="text-gray-300 max-w-xs truncate">{audit.targetUrl}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{audit.status}</Badge>
                    </TableCell>
                    <TableCell className="text-gray-400 text-sm">
                      {new Date(audit.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => rescoreAudit(audit.id)}
                        disabled={isLoading && rescoreAuditId === audit.id}
                        className="border-cyan-700 text-cyan-400 hover:bg-cyan-900/30"
                        data-testid={`btn-rescore-${audit.id}`}
                      >
                        {isLoading && rescoreAuditId === audit.id ? (
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3 h-3 mr-1" />
                        )}
                        Re-Score
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
              {error}
            </div>
          )}

          {scoringData && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold text-white">{scoringData.totalFeaturesScored}</div>
                    <div className="text-xs text-gray-400">Total Scored</div>
                  </CardContent>
                </Card>
                <Card className="bg-purple-900/30 border-purple-700/50">
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold text-purple-400">{scoringData.summary.shopifyScored}</div>
                    <div className="text-xs text-gray-400">Shopify</div>
                  </CardContent>
                </Card>
                <Card className="bg-blue-900/30 border-blue-700/50">
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold text-blue-400">{scoringData.summary.ga4Scored}</div>
                    <div className="text-xs text-gray-400">GA4</div>
                  </CardContent>
                </Card>
                <Card className="bg-amber-900/30 border-amber-700/50">
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold text-amber-400">{scoringData.summary.lighthouseScored}</div>
                    <div className="text-xs text-gray-400">Lighthouse</div>
                  </CardContent>
                </Card>
                <Card className="bg-teal-900/30 border-teal-700/50">
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold text-teal-400">{scoringData.summary.builtWithScored}</div>
                    <div className="text-xs text-gray-400">BuiltWith</div>
                  </CardContent>
                </Card>
                <Card className="bg-pink-900/30 border-pink-700/50">
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold text-pink-400">{scoringData.summary.crawlScored}</div>
                    <div className="text-xs text-gray-400">Crawler</div>
                  </CardContent>
                </Card>
              </div>

              {scoringData.scores.length > 0 && (
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-white text-base">Re-Scored Features</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow className="border-gray-700">
                          <TableHead className="text-gray-400">Feature ID</TableHead>
                          <TableHead className="text-gray-400">Score</TableHead>
                          <TableHead className="text-gray-400">Source</TableHead>
                          <TableHead className="text-gray-400">Confidence</TableHead>
                          <TableHead className="text-gray-400">Evidence</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {scoringData.scores.filter((s: AutoScoreResult) => s.autoScored).slice(0, 50).map((score: AutoScoreResult) => (
                          <TableRow key={score.featureId} className="border-gray-700">
                            <TableCell className="font-mono text-white">{score.featureId}</TableCell>
                            <TableCell>
                              <span className={`font-bold ${getScoreColor(score.score, score.maxScore)}`}>
                                {score.score}/{score.maxScore}
                              </span>
                            </TableCell>
                            <TableCell>{getSourceBadge(score.source)}</TableCell>
                            <TableCell>{getConfidenceBadge(score.confidence)}</TableCell>
                            <TableCell className="text-gray-300 text-sm max-w-md truncate" title={score.evidence}>
                              {score.evidence}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function IntegrationsPanel() {
  const queryClient = useQueryClient();
  const [testingService, setTestingService] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, { success: boolean; message: string }>>({});

  const { data: statusData, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/integrations/status"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/status", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch integration status");
      return res.json();
    },
  });

  const { data: clientSummary } = useQuery({
    queryKey: ["/api/admin/integrations/verification-summary"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/verification-summary", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch summary");
      return res.json();
    },
  });

  const testConnection = async (service: string) => {
    setTestingService(service);
    try {
      const res = await fetch(`/api/admin/integrations/${service}/test`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      setTestResult(prev => ({
        ...prev,
        [service]: { success: data.success, message: data.message || data.error || "Test completed" }
      }));
      refetch();
    } catch (err: any) {
      setTestResult(prev => ({
        ...prev,
        [service]: { success: false, message: err.message }
      }));
    }
    setTestingService(null);
  };

  const reconnectGA4 = async () => {
    try {
      await fetch("/api/admin/integrations/ga4/reconnect", {
        method: "POST",
        credentials: "include"
      });
      window.location.href = "/api/auth/google";
    } catch (err) {
      console.error("Failed to reconnect GA4:", err);
    }
  };

  const services = statusData?.services || {};
  const summary = statusData?.summary || { total: 0, connected: 0, needsAttention: 0 };
  const clients = clientSummary?.summary || [];

  const statusIcon = (status: string) => {
    switch (status) {
      case "connected":
        return <Wifi className="w-5 h-5 text-green-500" />;
      case "auth_required":
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case "not_configured":
        return <WifiOff className="w-5 h-5 text-slate-500" />;
      case "no_clients":
        return <Circle className="w-5 h-5 text-slate-500" />;
      default:
        return <Circle className="w-5 h-5 text-slate-500" />;
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "connected":
        return <Badge className="bg-green-500/20 text-green-400">Connected</Badge>;
      case "auth_required":
        return <Badge className="bg-yellow-500/20 text-yellow-400">Auth Required</Badge>;
      case "not_configured":
        return <Badge className="bg-slate-500/20 text-slate-400">Not Configured</Badge>;
      case "no_clients":
        return <Badge className="bg-slate-500/20 text-slate-400">No Clients</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Integration Status</h2>
          <p className="text-sm text-slate-400">
            {summary.connected}/{summary.total} services connected
            {summary.needsAttention > 0 && (
              <span className="text-yellow-400 ml-2">({summary.needsAttention} needs attention)</span>
            )}
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()} data-testid="btn-refresh-integrations">
          <RefreshCcw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(services).map(([key, service]: [string, any]) => (
          <Card key={key} className="border-white/10">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  {statusIcon(service.status)}
                  <div>
                    <h3 className="font-medium">{service.name}</h3>
                    <p className="text-xs text-slate-400">{service.type}</p>
                  </div>
                </div>
                {statusBadge(service.status)}
              </div>
              
              <p className="text-sm text-slate-400 mb-3">{service.description}</p>

              {service.email && (
                <p className="text-xs text-slate-500 mb-2">Account: {service.email}</p>
              )}
              
              {service.connectedCount !== undefined && (
                <p className="text-xs text-slate-500 mb-2">
                  {service.connectedCount} of {service.totalCount} clients connected
                </p>
              )}

              {testResult[key] && (
                <div className={`text-xs p-2 rounded mb-2 ${testResult[key].success ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                  {testResult[key].message}
                </div>
              )}

              <div className="flex gap-2">
                {(key === "ga4" || key === "builtwith" || key === "pagespeed" || key === "claude" || key === "minimax") && service.configured && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => testConnection(key)}
                    disabled={testingService === key}
                    data-testid={`btn-test-${key}`}
                  >
                    {testingService === key ? (
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                    ) : (
                      <Zap className="w-3 h-3 mr-1" />
                    )}
                    Test
                  </Button>
                )}
                
                {key === "ga4" && service.status === "auth_required" && (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={reconnectGA4}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="btn-reconnect-ga4"
                  >
                    <RefreshCcw className="w-3 h-3 mr-1" />
                    Reconnect
                  </Button>
                )}

                {key === "ga4" && !service.configured && (
                  <p className="text-xs text-slate-500">
                    Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to secrets
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-white/10 mt-6">
        <CardHeader>
          <CardTitle className="text-lg">Per-Client Integration Status</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Company</TableHead>
                <TableHead className="text-center">Shopify</TableHead>
                <TableHead className="text-center">GA4</TableHead>
                <TableHead>Last Sync</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-slate-500">
                    No clients found
                  </TableCell>
                </TableRow>
              ) : (
                clients.map((client: any) => (
                  <TableRow key={client.clientId}>
                    <TableCell className="font-medium">{client.clientName}</TableCell>
                    <TableCell>{client.company}</TableCell>
                    <TableCell className="text-center">
                      {client.shopify.connected ? (
                        <Badge className="bg-green-500/20 text-green-400">
                          {client.shopify.storeName || "Connected"}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-slate-500">Not Connected</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {client.ga4.connected ? (
                        <Badge className="bg-green-500/20 text-green-400">
                          {client.ga4.propertyName || "Connected"}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-slate-500">Not Connected</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-slate-400">
                      {client.shopify.lastSync || client.ga4.lastSync
                        ? new Date(client.shopify.lastSync || client.ga4.lastSync).toLocaleDateString()
                        : "Never"
                      }
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function DataVerificationPanel() {
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [verificationData, setVerificationData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: clientsData } = useQuery({
    queryKey: ["/api/admin/clients"],
    queryFn: async () => {
      const res = await fetch("/api/admin/clients", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch clients");
      return res.json();
    },
  });

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ["/api/admin/integrations/verification-summary"],
    queryFn: async () => {
      const res = await fetch("/api/admin/integrations/verification-summary", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch summary");
      return res.json();
    },
  });

  const clients = clientsData?.clients || [];
  const summary = summaryData?.summary || [];

  const verifyClient = async () => {
    if (!selectedClientId) return;
    
    setIsLoading(true);
    setError(null);
    setVerificationData(null);
    
    try {
      const res = await fetch(`/api/admin/clients/${selectedClientId}/data-verification`, {
        credentials: "include"
      });
      const data = await res.json();
      
      if (!res.ok || !data.success) {
        setError(data.error || "Verification failed");
      } else {
        setVerificationData(data);
      }
    } catch (err: any) {
      setError(err.message || "Failed to verify data");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Integration Data Verification</h2>
          <p className="text-gray-400 text-sm mt-1">
            Verify that GA4 and Shopify data is flowing correctly into client audits
          </p>
        </div>
      </div>

      {/* Summary Table */}
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-lg">Client Integration Status</CardTitle>
        </CardHeader>
        <CardContent>
          {summaryLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-gray-800">
                  <TableHead className="text-gray-400">Client</TableHead>
                  <TableHead className="text-gray-400">Company</TableHead>
                  <TableHead className="text-gray-400">Shopify</TableHead>
                  <TableHead className="text-gray-400">GA4</TableHead>
                  <TableHead className="text-gray-400">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.map((item: any) => (
                  <TableRow key={item.clientId} className="border-gray-800">
                    <TableCell className="text-white font-medium">{item.clientName}</TableCell>
                    <TableCell className="text-gray-300">{item.company}</TableCell>
                    <TableCell>
                      {item.shopify.connected ? (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span className="text-green-400 text-sm">{item.shopify.storeName}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <XCircle className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-500 text-sm">Not connected</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {item.ga4.connected ? (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span className="text-green-400 text-sm">{item.ga4.propertyName?.substring(0, 25)}...</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <XCircle className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-500 text-sm">Not connected</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedClientId(String(item.clientId));
                          setTimeout(verifyClient, 100);
                        }}
                        className="border-gray-700 text-gray-300 hover:bg-gray-800"
                      >
                        Verify
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Detailed Verification */}
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-lg">Detailed Data Verification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Select value={selectedClientId} onValueChange={setSelectedClientId}>
              <SelectTrigger className="w-64 bg-gray-800 border-gray-700 text-white">
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                {clients.map((client: any) => (
                  <SelectItem key={client.id} value={String(client.id)} className="text-white">
                    {client.name} - {client.company}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button 
              onClick={verifyClient} 
              disabled={!selectedClientId || isLoading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Verify Data
                </>
              )}
            </Button>
          </div>

          {error && (
            <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg">
              <p className="text-red-400">{error}</p>
            </div>
          )}

          {verificationData && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              {/* Shopify Card */}
              <Card className={`border ${verificationData.shopify.connected ? 'border-green-800 bg-green-900/10' : 'border-gray-800 bg-gray-900/30'}`}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ShoppingBag className="w-5 h-5 text-green-500" />
                    <span className="text-white">Shopify Integration</span>
                    {verificationData.shopify.connected ? (
                      <Badge className="bg-green-600 text-white ml-2">Connected</Badge>
                    ) : (
                      <Badge className="bg-gray-600 text-white ml-2">Not Connected</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {verificationData.shopify.connected ? (
                    <>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-400">Store Name</p>
                          <p className="text-white font-medium">{verificationData.shopify.sampleData?.shopName || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Currency</p>
                          <p className="text-white font-medium">{verificationData.shopify.sampleData?.currency || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Products</p>
                          <p className="text-white font-medium">{verificationData.shopify.sampleData?.productCount?.toLocaleString() || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Orders (30 days)</p>
                          <p className="text-white font-medium">{verificationData.shopify.sampleData?.recentOrderCount?.toLocaleString() || 'N/A'}</p>
                        </div>
                      </div>
                      {verificationData.shopify.error && (
                        <div className="p-2 bg-red-900/30 rounded text-red-400 text-sm">
                          {verificationData.shopify.error}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-gray-400 text-sm">
                      No Shopify store connected to this client. Connect via the Clients tab.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* GA4 Card */}
              <Card className={`border ${verificationData.ga4.connected ? 'border-blue-800 bg-blue-900/10' : 'border-gray-800 bg-gray-900/30'}`}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <BarChart3 className="w-5 h-5 text-blue-500" />
                    <span className="text-white">GA4 Integration</span>
                    {verificationData.ga4.connected ? (
                      <Badge className="bg-blue-600 text-white ml-2">Connected</Badge>
                    ) : (
                      <Badge className="bg-gray-600 text-white ml-2">Not Connected</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {verificationData.ga4.connected ? (
                    <>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-400">Property</p>
                          <p className="text-white font-medium">{verificationData.ga4.property?.propertyName?.substring(0, 20) || 'N/A'}...</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Users (30 days)</p>
                          <p className="text-white font-medium">{verificationData.ga4.analytics?.totalUsers?.toLocaleString() || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Sessions</p>
                          <p className="text-white font-medium">{verificationData.ga4.analytics?.totalSessions?.toLocaleString() || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400">Conversions</p>
                          <p className="text-white font-medium">{verificationData.ga4.analytics?.conversions?.toLocaleString() || 'N/A'}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-gray-400">Revenue</p>
                          <p className="text-white font-medium text-lg">R{verificationData.ga4.analytics?.revenue?.toLocaleString() || '0'}</p>
                        </div>
                      </div>
                      {verificationData.ga4.error && (
                        <div className="p-2 bg-red-900/30 rounded text-red-400 text-sm">
                          {verificationData.ga4.error}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-gray-400 text-sm">
                      No GA4 property connected to this client. Connect via the Clients tab.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Audit Usage Details */}
          {verificationData?.auditUsage && (
            <Card className="border-gray-800 bg-gray-900/30 mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-lg">Data Usage in Audits</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-4">
                  <div className={`px-4 py-2 rounded-lg ${verificationData.auditUsage.shopifyDataUsed ? 'bg-green-900/30 border border-green-800' : 'bg-gray-800 border border-gray-700'}`}>
                    <span className={verificationData.auditUsage.shopifyDataUsed ? 'text-green-400' : 'text-gray-500'}>
                      Shopify: {verificationData.auditUsage.shopifyDataUsed ? 'Active' : 'Not in use'}
                    </span>
                  </div>
                  <div className={`px-4 py-2 rounded-lg ${verificationData.auditUsage.ga4DataUsed ? 'bg-blue-900/30 border border-blue-800' : 'bg-gray-800 border border-gray-700'}`}>
                    <span className={verificationData.auditUsage.ga4DataUsed ? 'text-blue-400' : 'text-gray-500'}>
                      GA4: {verificationData.auditUsage.ga4DataUsed ? 'Active' : 'Not in use'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  {verificationData.auditUsage.details.map((detail: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-300">{detail}</span>
                    </div>
                  ))}
                  {verificationData.auditUsage.details.length === 0 && (
                    <p className="text-gray-500 text-sm">No integration data currently in use for audits</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CodeReviewPanel() {
  const queryClient = useQueryClient();
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [selectedUploadId, setSelectedUploadId] = useState<number | null>(null);
  const [showDocs, setShowDocs] = useState(false);
  const [activeDocTab, setActiveDocTab] = useState("overview");

  const { data: clientsList } = useQuery({
    queryKey: ["/api/admin/clients"],
    queryFn: async () => {
      const res = await fetch("/api/admin/clients", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch clients");
      const data = await res.json();
      return data.clients as Client[];
    }
  });

  const { data: uploadsData, isLoading: uploadsLoading } = useQuery({
    queryKey: ["/api/admin/clients", selectedClientId, "code-uploads"],
    queryFn: async () => {
      if (!selectedClientId) return { uploads: [] };
      const res = await fetch(`/api/admin/clients/${selectedClientId}/code-uploads`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch uploads");
      return res.json();
    },
    enabled: !!selectedClientId
  });

  const { data: findingsData, isLoading: findingsLoading } = useQuery({
    queryKey: ["/api/admin/code-review/findings", selectedClientId, selectedUploadId],
    queryFn: async () => {
      let url = `/api/admin/code-review/findings?clientId=${selectedClientId}`;
      if (selectedUploadId) url += `&uploadId=${selectedUploadId}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch findings");
      return res.json();
    },
    enabled: !!selectedClientId
  });

  const { data: scoresData } = useQuery({
    queryKey: ["/api/admin/code-review/scores", selectedClientId, selectedUploadId],
    queryFn: async () => {
      let url = `/api/admin/code-review/scores?clientId=${selectedClientId}`;
      if (selectedUploadId) url += `&uploadId=${selectedUploadId}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch scores");
      return res.json();
    },
    enabled: !!selectedClientId
  });

  const analyzeMutation = useMutation({
    mutationFn: async (uploadId: number) => {
      setAnalyzingUploadId(uploadId);
      setAnalyzePhase("reading");
      const phaseTimer1 = setTimeout(() => setAnalyzePhase("scanning"), 1500);
      const phaseTimer2 = setTimeout(() => setAnalyzePhase("scoring"), 4000);
      const phaseTimer3 = setTimeout(() => setAnalyzePhase("saving"), 6000);
      const res = await fetch(`/api/admin/code-uploads/${uploadId}/analyze`, {
        method: "POST",
        credentials: "include"
      });
      clearTimeout(phaseTimer1);
      clearTimeout(phaseTimer2);
      clearTimeout(phaseTimer3);
      if (!res.ok) {
        setAnalyzePhase("error");
        throw new Error("Failed to analyze upload");
      }
      setAnalyzePhase("done");
      return res.json();
    },
    onSuccess: () => {
      setTimeout(() => { setAnalyzePhase("idle"); setAnalyzingUploadId(null); }, 3000);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/clients", selectedClientId, "code-uploads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/code-review/findings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/code-review/scores"] });
    },
    onError: () => {
      setAnalyzePhase("error");
      setTimeout(() => { setAnalyzePhase("idle"); setAnalyzingUploadId(null); }, 5000);
    }
  });

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [uploadEta, setUploadEta] = useState(0);
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "extracting" | "indexing" | "done" | "error">("idle");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadFileSize, setUploadFileSize] = useState(0);
  const [uploadStartTime, setUploadStartTime] = useState(0);
  const [analyzingUploadId, setAnalyzingUploadId] = useState<number | null>(null);
  const [analyzePhase, setAnalyzePhase] = useState<"idle" | "reading" | "scanning" | "scoring" | "saving" | "done" | "error">("idle");

  const uploadFileMutation = useMutation({
    mutationFn: async (file: File) => {
      setUploading(true);
      setUploadProgress(0);
      setUploadSpeed(0);
      setUploadEta(0);
      setUploadPhase("uploading");
      setUploadFileName(file.name);
      setUploadFileSize(file.size);
      const startTime = Date.now();
      setUploadStartTime(startTime);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("codeType", "theme");
      formData.append("platform", "shopify");

      return new Promise<any>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `/api/admin/clients/${selectedClientId}/code-uploads/file`);
        xhr.withCredentials = true;

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setUploadProgress(pct);
            const elapsed = (Date.now() - startTime) / 1000;
            if (elapsed > 0.5) {
              const speed = e.loaded / elapsed;
              setUploadSpeed(speed);
              const remaining = (e.total - e.loaded) / speed;
              setUploadEta(Math.ceil(remaining));
            }
          }
        };

        xhr.upload.onload = () => {
          setUploadProgress(100);
          setUploadPhase("extracting");
        };

        xhr.onreadystatechange = () => {
          if (xhr.readyState === 3) {
            setUploadPhase("indexing");
          }
          if (xhr.readyState === 4) {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                const data = JSON.parse(xhr.responseText);
                setUploadPhase("done");
                resolve(data);
              } catch {
                setUploadPhase("error");
                reject(new Error("Invalid response from server"));
              }
            } else if (xhr.status === 0) {
              setUploadPhase("error");
              reject(new Error("Network error during upload"));
            } else {
              setUploadPhase("error");
              try {
                const data = JSON.parse(xhr.responseText);
                reject(new Error(data.error || `Upload failed (${xhr.status})`));
              } catch {
                reject(new Error(`Upload failed with status ${xhr.status}`));
              }
            }
          }
        };

        xhr.onerror = () => {
          setUploadPhase("error");
          reject(new Error("Network error during upload"));
        };

        xhr.send(formData);
      });
    },
    onSuccess: () => {
      setUploading(false);
      setTimeout(() => setUploadPhase("idle"), 3000);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/clients", selectedClientId, "code-uploads"] });
    },
    onError: () => {
      setUploading(false);
      setUploadPhase("error");
      setTimeout(() => setUploadPhase("idle"), 5000);
    }
  });

  const updateFindingMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await fetch(`/api/admin/code-review/findings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to update finding");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/code-review/findings"] });
    }
  });

  const clients = clientsList || [];
  const uploads: CodeUpload[] = uploadsData?.uploads || [];
  const findings: CodeFinding[] = findingsData?.findings || [];
  const scores: CodeQualityScore[] = scoresData?.scores || [];
  const sortedScores = [...scores].sort((a: CodeQualityScore, b: CodeQualityScore) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const latestScore = sortedScores.length > 0 ? sortedScores[0] : null;

  const severityColors: Record<string, string> = {
    critical: "bg-red-600",
    high: "bg-orange-500",
    medium: "bg-yellow-500",
    low: "bg-blue-500",
    info: "bg-gray-500"
  };

  const codeAuditCategories = [
    {
      name: "Theme Code (Liquid)",
      icon: "🎨",
      items: [
        "Template structure and section architecture",
        "Liquid tag usage and performance (avoid complex nested loops)",
        "Schema settings and block definitions",
        "Deprecated API usage and Dawn theme compatibility",
        "Section rendering and lazy loading patterns",
        "Metafield integration and dynamic sources"
      ]
    },
    {
      name: "JavaScript",
      icon: "⚡",
      items: [
        "Third-party script loading and impact on Core Web Vitals",
        "Event listener management and memory leaks",
        "Async/defer patterns for non-critical scripts",
        "Error handling and fallback mechanisms",
        "Bundle size and code splitting opportunities",
        "DOM manipulation efficiency"
      ]
    },
    {
      name: "CSS & Styling",
      icon: "🎯",
      items: [
        "Critical CSS and render-blocking stylesheets",
        "Unused CSS detection and tree-shaking",
        "Responsive design and mobile-first patterns",
        "CSS custom properties and theming consistency",
        "Animation performance (GPU-accelerated transforms)",
        "Font loading strategy (preload, font-display)"
      ]
    },
    {
      name: "App Integrations",
      icon: "🔌",
      items: [
        "Installed app code injection quality",
        "App conflict detection (duplicate functionality)",
        "Script tag bloat from inactive or trial apps",
        "App-injected CSS overrides and specificity issues",
        "Third-party widget performance impact",
        "App API call efficiency and caching"
      ]
    },
    {
      name: "Security",
      icon: "🔒",
      items: [
        "Content Security Policy (CSP) headers",
        "Cross-site scripting (XSS) vulnerability patterns",
        "Exposed API keys or credentials in theme code",
        "HTTPS mixed content issues",
        "Input sanitisation in custom forms",
        "Third-party script integrity (SRI hashes)"
      ]
    },
    {
      name: "Performance",
      icon: "🚀",
      items: [
        "Image optimisation (WebP/AVIF, lazy loading, srcset)",
        "Preconnect and DNS prefetch for external domains",
        "JavaScript execution timeline and main thread blocking",
        "Shopify CDN utilisation and caching headers",
        "Render-blocking resource elimination",
        "Largest Contentful Paint (LCP) optimisation"
      ]
    }
  ];

  const scoringScale = [
    { score: 0, label: "Not Implemented", color: "text-red-500", desc: "Required practice is completely absent" },
    { score: 1, label: "Critical Issues", color: "text-red-400", desc: "Implementation exists but has severe problems" },
    { score: 2, label: "Needs Improvement", color: "text-yellow-500", desc: "Partial implementation with notable gaps" },
    { score: 3, label: "Good Practice", color: "text-green-400", desc: "Solid implementation following standards" },
    { score: 4, label: "Best Practice", color: "text-green-500", desc: "Exemplary implementation exceeding standards" }
  ];

  return (
    <div className="space-y-6" data-testid="code-review-panel">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Code className="w-6 h-6" />
            Code Quality Add-on
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Separate from the main 547-feature audit. Analyses the client's Shopify theme code, custom JavaScript, CSS, and app integrations.
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => setShowDocs(!showDocs)}
          data-testid="btn-toggle-docs"
        >
          <BookOpen className="w-4 h-4 mr-2" />
          {showDocs ? "Hide" : "Show"} Documentation
        </Button>
      </div>

      {showDocs && (
        <Card className="border-cyan-500/30 bg-cyan-950/10">
          <CardContent className="pt-6">
            <Tabs value={activeDocTab} onValueChange={setActiveDocTab}>
              <TabsList className="grid grid-cols-4 mb-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="what">What We Audit</TabsTrigger>
                <TabsTrigger value="how">How It Works</TabsTrigger>
                <TabsTrigger value="results">Results & Scoring</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">Code Quality Add-on Service</h3>
                  <p className="text-sm text-muted-foreground">
                    The Code Quality audit is a <span className="text-white font-medium">separate add-on service</span> that goes beyond the standard 547-feature e-commerce audit. While the main audit evaluates the store's front-end experience, integrations, and business practices, the Code Quality add-on dives into the actual source code powering the store.
                  </p>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="p-3 bg-card/50 rounded-lg border border-white/5">
                      <div className="text-sm font-medium text-cyan-400 mb-1">Main Audit (547 Features)</div>
                      <div className="text-xs text-muted-foreground">Store experience, UX, SEO, accessibility, marketing, conversions, trust signals across 32 sectors</div>
                    </div>
                    <div className="p-3 bg-card/50 rounded-lg border border-cyan-500/20">
                      <div className="text-sm font-medium text-cyan-400 mb-1">Code Quality Add-on</div>
                      <div className="text-xs text-muted-foreground">Theme Liquid code, JavaScript, CSS, app integrations, security vulnerabilities, performance bottlenecks</div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="what" className="space-y-4">
                <h3 className="text-lg font-semibold mb-3">What Code Gets Audited</h3>
                <div className="grid grid-cols-2 gap-4">
                  {codeAuditCategories.map((cat) => (
                    <div key={cat.name} className="p-4 bg-card/50 rounded-lg border border-white/5">
                      <div className="font-medium mb-2 flex items-center gap-2">
                        <span>{cat.icon}</span>
                        {cat.name}
                      </div>
                      <ul className="space-y-1">
                        {cat.items.map((item, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <span className="text-cyan-400 mt-0.5">-</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="how" className="space-y-4">
                <h3 className="text-lg font-semibold mb-3">How the Code Audit Works</h3>
                <div className="space-y-4">
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-sm shrink-0">1</div>
                    <div>
                      <div className="font-medium">Theme Export</div>
                      <p className="text-sm text-muted-foreground">
                        The client's Shopify theme code is exported via the Shopify Admin API (or manually downloaded as a .zip). This includes all Liquid templates, JavaScript files, CSS stylesheets, and asset files.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-sm shrink-0">2</div>
                    <div>
                      <div className="font-medium">Code Upload</div>
                      <p className="text-sm text-muted-foreground">
                        Upload the theme .zip file through this panel. The system extracts and indexes all files, identifying Liquid templates, sections, snippets, JS modules, and CSS files.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-sm shrink-0">3</div>
                    <div>
                      <div className="font-medium">Automated Analysis</div>
                      <p className="text-sm text-muted-foreground">
                        The analyser runs static code analysis across all files, checking for: deprecated Liquid tags, security vulnerabilities, performance anti-patterns, accessibility issues in templates, unused CSS, JavaScript bundle analysis, and app-injected code conflicts.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-sm shrink-0">4</div>
                    <div>
                      <div className="font-medium">Manual Expert Review</div>
                      <p className="text-sm text-muted-foreground">
                        A senior developer reviews the automated findings, verifies severity ratings, adds context-specific recommendations, and identifies architectural improvements that automated tools miss (e.g., section refactoring opportunities, custom code optimisation).
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-sm shrink-0">5</div>
                    <div>
                      <div className="font-medium">Report & Recommendations</div>
                      <p className="text-sm text-muted-foreground">
                        Each finding includes: severity level, affected file(s) with line numbers, code snippet showing the issue, a clear explanation of the risk/impact, and a specific fix recommendation with example code where applicable.
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="results" className="space-y-4">
                <h3 className="text-lg font-semibold mb-3">Scoring & Results</h3>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Each finding is scored on the standard 0-4 scale and categorised by severity (Critical, High, Medium, Low, Info).
                  </p>
                  <div className="space-y-2">
                    {scoringScale.map((s) => (
                      <div key={s.score} className="flex items-center gap-3 p-2 bg-card/50 rounded border border-white/5">
                        <div className={`text-xl font-bold w-8 text-center ${s.color}`}>{s.score}</div>
                        <div>
                          <div className="text-sm font-medium">{s.label}</div>
                          <div className="text-xs text-muted-foreground">{s.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 bg-card/50 rounded-lg border border-white/5">
                    <div className="font-medium mb-2">Quality Score Categories</div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2 bg-black/20 rounded">
                        <div className="text-cyan-400 font-medium">Security</div>
                        <div className="text-muted-foreground">XSS, CSP, exposed keys, input validation</div>
                      </div>
                      <div className="p-2 bg-black/20 rounded">
                        <div className="text-cyan-400 font-medium">Performance</div>
                        <div className="text-muted-foreground">Load speed, bundle size, render blocking</div>
                      </div>
                      <div className="p-2 bg-black/20 rounded">
                        <div className="text-cyan-400 font-medium">Accessibility</div>
                        <div className="text-muted-foreground">ARIA, semantic HTML, keyboard nav in templates</div>
                      </div>
                      <div className="p-2 bg-black/20 rounded">
                        <div className="text-cyan-400 font-medium">Maintainability</div>
                        <div className="text-muted-foreground">Code structure, DRY, naming, documentation</div>
                      </div>
                      <div className="p-2 bg-black/20 rounded">
                        <div className="text-cyan-400 font-medium">Best Practices</div>
                        <div className="text-muted-foreground">Shopify standards, Liquid patterns, modern APIs</div>
                      </div>
                      <div className="p-2 bg-black/20 rounded">
                        <div className="text-cyan-400 font-medium">Overall</div>
                        <div className="text-muted-foreground">Weighted aggregate across all categories</div>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      <Card className="border-white/10">
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Select Client</Label>
              <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                <SelectTrigger data-testid="select-client">
                  <SelectValue placeholder="Choose a client..." />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c: { id: number; name: string; company: string }) => (
                    <SelectItem key={c.id} value={c.id.toString()}>
                      {c.company || c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Code Upload</Label>
              <Select 
                value={selectedUploadId?.toString() || "all"} 
                onValueChange={(v) => setSelectedUploadId(v === "all" ? null : parseInt(v))}
                disabled={!selectedClientId}
              >
                <SelectTrigger data-testid="select-upload">
                  <SelectValue placeholder="All uploads" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All uploads</SelectItem>
                  {uploads.map((u: CodeUpload) => (
                    <SelectItem key={u.id} value={u.id.toString()}>
                      {u.fileName} ({u.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedClientId && (
        <>
          {latestScore && (
            <Card className="border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Quality Scores</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-6 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-400">{latestScore.overallScore}</div>
                    <div className="text-xs text-muted-foreground">Overall</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{latestScore.securityScore}</div>
                    <div className="text-xs text-muted-foreground">Security</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{latestScore.performanceScore}</div>
                    <div className="text-xs text-muted-foreground">Performance</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{latestScore.accessibilityScore}</div>
                    <div className="text-xs text-muted-foreground">Accessibility</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{latestScore.maintainabilityScore}</div>
                    <div className="text-xs text-muted-foreground">Maintainability</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{latestScore.bestPracticesScore}</div>
                    <div className="text-xs text-muted-foreground">Best Practices</div>
                  </div>
                </div>
                {latestScore.techStack && latestScore.techStack.length > 0 && (
                  <div className="mt-4 flex gap-2">
                    <span className="text-sm text-muted-foreground">Tech Stack:</span>
                    {latestScore.techStack.map((t: string) => (
                      <Badge key={t} variant="outline">{t}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="border-white/10">
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between">
                <span>Code Uploads</span>
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".zip"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        uploadFileMutation.mutate(file);
                        e.target.value = "";
                      }
                    }}
                    data-testid="input-file-upload"
                  />
                  <Button 
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    data-testid="btn-upload-theme"
                  >
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Plus className="w-4 h-4 mr-2" />
                    )}
                    {uploading ? "Uploading..." : "Upload Theme .zip"}
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {uploadPhase !== "idle" && (
                <div className="mb-4 p-4 rounded-lg border border-white/10 bg-card/80" data-testid="upload-progress-tracker">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${uploadPhase === "done" ? "bg-green-400" : uploadPhase === "error" ? "bg-red-400" : "bg-blue-400 animate-pulse"}`} />
                      <span className="text-sm font-medium">{uploadFileName}</span>
                      <span className="text-xs text-muted-foreground">({uploadFileSize >= 1024 * 1024 ? `${(uploadFileSize / 1024 / 1024).toFixed(1)} MB` : `${(uploadFileSize / 1024).toFixed(0)} KB`})</span>
                    </div>
                    {uploadPhase === "uploading" && uploadEta > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {uploadEta > 60 ? `~${Math.ceil(uploadEta / 60)}m remaining` : `~${uploadEta}s remaining`}
                      </span>
                    )}
                    {uploadPhase === "done" && (
                      <span className="text-xs text-green-400">Complete</span>
                    )}
                  </div>

                  <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden mb-3">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${uploadPhase === "done" ? "bg-green-500" : uploadPhase === "error" ? "bg-red-500" : "bg-blue-500"}`}
                      style={{ width: `${uploadPhase === "uploading" ? uploadProgress : uploadPhase === "extracting" ? 100 : uploadPhase === "indexing" ? 100 : uploadPhase === "done" ? 100 : uploadPhase === "error" ? uploadProgress : 0}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-6 text-xs">
                    <div className="flex items-center gap-4">
                      {[
                        { key: "uploading", label: "Upload", icon: "↑" },
                        { key: "extracting", label: "Extract", icon: "📦" },
                        { key: "indexing", label: "Index Files", icon: "📋" },
                        { key: "done", label: "Ready", icon: "✓" },
                      ].map((step, idx) => {
                        const phases = ["uploading", "extracting", "indexing", "done"];
                        const currentIdx = phases.indexOf(uploadPhase === "error" ? "uploading" : uploadPhase);
                        const stepIdx = phases.indexOf(step.key);
                        const isActive = stepIdx === currentIdx;
                        const isComplete = stepIdx < currentIdx || uploadPhase === "done";
                        return (
                          <div key={step.key} className="flex items-center gap-1">
                            {idx > 0 && <div className={`w-4 h-px ${isComplete ? "bg-green-400/50" : "bg-white/10"} mr-1`} />}
                            <span className={isComplete ? "text-green-400" : isActive ? "text-blue-400" : "text-muted-foreground/50"}>
                              {isComplete ? "✓" : step.icon}
                            </span>
                            <span className={isComplete ? "text-green-400" : isActive ? "text-blue-400 font-medium" : "text-muted-foreground/50"}>
                              {step.label}
                            </span>
                            {isActive && uploadPhase !== "done" && <Loader2 className="w-3 h-3 animate-spin text-blue-400 ml-1" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {uploadPhase === "uploading" && uploadSpeed > 0 && (
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{uploadProgress}%</span>
                      <span>{(uploadSpeed / 1024 / 1024).toFixed(1)} MB/s</span>
                      <span>{((uploadFileSize * uploadProgress / 100) / 1024 / 1024).toFixed(1)} / {(uploadFileSize / 1024 / 1024).toFixed(1)} MB</span>
                    </div>
                  )}
                </div>
              )}

              {uploadFileMutation.isError && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
                  {uploadFileMutation.error?.message || "Upload failed. Please try again."}
                </div>
              )}
              {uploadsLoading ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : uploads.length === 0 ? (
                <div className="text-center py-6 space-y-2">
                  <Code className="w-10 h-10 mx-auto text-muted-foreground/50" />
                  <p className="text-muted-foreground">No theme code uploaded yet for this client.</p>
                  <p className="text-xs text-muted-foreground">Export the client's Shopify theme and upload the .zip file to begin analysis.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {uploads.map((upload: CodeUpload) => (
                    <div 
                      key={upload.id} 
                      className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{upload.fileName}</div>
                          <div className="text-xs text-muted-foreground flex items-center gap-2">
                            <span>Uploaded {new Date(upload.createdAt).toLocaleDateString()}</span>
                            {upload.fileSize && <span>({upload.fileSize >= 1024 * 1024 ? `${(upload.fileSize / 1024 / 1024).toFixed(1)} MB` : `${(upload.fileSize / 1024).toFixed(0)} KB`})</span>}
                            {upload.fileCount != null && upload.fileCount > 0 && <span>{upload.fileCount} files</span>}
                            {upload.totalLines != null && upload.totalLines > 0 && <span>{upload.totalLines.toLocaleString()} lines</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {upload.codeType && <Badge variant="outline">{upload.codeType}</Badge>}
                        <Badge variant={upload.status === "completed" ? "default" : upload.status === "analyzing" ? "secondary" : upload.status === "failed" ? "destructive" : "outline"}>
                          {upload.status}
                        </Badge>
                        {upload.status === "pending" && (
                          <Button 
                            size="sm" 
                            onClick={() => analyzeMutation.mutate(upload.id)}
                            disabled={analyzeMutation.isPending}
                            data-testid={`btn-analyze-${upload.id}`}
                          >
                            {analyzeMutation.isPending && analyzingUploadId === upload.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <Play className="w-4 h-4 mr-1" />
                                Analyze
                              </>
                            )}
                          </Button>
                        )}
                        {analyzingUploadId === upload.id && analyzePhase !== "idle" && (
                          <div className="flex items-center gap-2" data-testid={`analyze-progress-${upload.id}`}>
                            {analyzePhase !== "done" && analyzePhase !== "error" && <Loader2 className="w-3 h-3 animate-spin text-blue-400" />}
                            {analyzePhase === "done" && <CheckCircle className="w-3 h-3 text-green-400" />}
                            {analyzePhase === "error" && <XCircle className="w-3 h-3 text-red-400" />}
                            <span className={`text-xs ${analyzePhase === "done" ? "text-green-400" : analyzePhase === "error" ? "text-red-400" : "text-blue-400"}`}>
                              {analyzePhase === "reading" && "Reading files..."}
                              {analyzePhase === "scanning" && "Scanning code..."}
                              {analyzePhase === "scoring" && "Calculating scores..."}
                              {analyzePhase === "saving" && "Saving results..."}
                              {analyzePhase === "done" && "Analysis complete"}
                              {analyzePhase === "error" && "Analysis failed"}
                            </span>
                          </div>
                        )}
                        {upload.metadata && (
                          <span className="text-xs text-muted-foreground">
                            {(upload.metadata as Record<string, number>).findingsCount || 0} findings
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-white/10">
            <CardHeader>
              <CardTitle className="text-lg">Findings ({findings.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {findingsLoading ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : findings.length === 0 ? (
                <div className="text-center py-6 space-y-2">
                  <CheckCircle className="w-10 h-10 mx-auto text-muted-foreground/50" />
                  <p className="text-muted-foreground">No findings yet. Upload and analyse theme code to detect issues.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {findings.map((finding: CodeFinding) => (
                    <div 
                      key={finding.id}
                      className="p-4 bg-card/50 rounded-lg border border-white/5 space-y-2"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Badge className={severityColors[finding.severity] || "bg-gray-500"}>
                            {finding.severity}
                          </Badge>
                          <Badge variant="outline">{finding.category}</Badge>
                          <span className="font-medium">{finding.title}</span>
                        </div>
                        <Select 
                          value={finding.status}
                          onValueChange={(status) => updateFindingMutation.mutate({ id: finding.id, status })}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="acknowledged">Acknowledged</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="fixed">Fixed</SelectItem>
                            <SelectItem value="wont_fix">Won't Fix</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <p className="text-sm text-muted-foreground">{finding.description}</p>
                      {finding.filePath && (
                        <div className="text-xs font-mono bg-black/30 p-2 rounded">
                          {finding.filePath}{finding.lineNumber ? `:${finding.lineNumber}` : ""}
                        </div>
                      )}
                      {finding.codeSnippet && (
                        <pre className="text-xs font-mono bg-black/30 p-2 rounded overflow-x-auto">
                          {finding.codeSnippet}
                        </pre>
                      )}
                      <div className="text-sm">
                        <span className="font-medium">Fix: </span>
                        <span className="text-muted-foreground">{finding.fixRecommendation}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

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

function DocumentsPanel() {
  const [selectedDoc, setSelectedDoc] = useState<DocRecord | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editContent, setEditContent] = useState("");
  const queryClient = useQueryClient();

  const { data: docs, isLoading } = useQuery({
    queryKey: ["/api/admin/documents"],
    queryFn: async () => {
      const res = await fetch("/api/admin/documents");
      const data = await res.json();
      return (data.documents || []) as DocRecord[];
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, content }: { id: number; content: string }) => {
      const res = await fetch(`/api/admin/documents/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, updatedBy: "admin" }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/documents"] });
      setEditMode(false);
      if (selectedDoc) {
        setSelectedDoc({ ...selectedDoc, content: editContent });
      }
    },
  });

  const copyToClipboard = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const downloadDoc = (doc: DocRecord) => {
    const blob = new Blob([doc.content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.title.replace(/[^a-zA-Z0-9\s-]/g, "").replace(/\s+/g, "_") + ".md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const categoryLabels: Record<string, string> = {
    sales_deck: "Sales Deck",
    marketing_brief: "Marketing Brief",
    brand_guidelines: "Brand Guidelines",
    strategy: "Strategy",
    other: "Other",
  };

  const categoryColors: Record<string, string> = {
    sales_deck: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
    marketing_brief: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    brand_guidelines: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    strategy: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    other: "bg-gray-500/20 text-gray-300 border-gray-500/30",
  };

  if (isLoading) {
    return <div className="text-center py-8 text-gray-400">Loading documents...</div>;
  }

  if (selectedDoc) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setSelectedDoc(null); setEditMode(false); }}
              className="border-white/20"
              data-testid="btn-back-documents"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Back
            </Button>
            <h3 className="text-lg font-semibold text-white">{selectedDoc.title}</h3>
            <span className={`px-2 py-0.5 rounded text-xs border ${categoryColors[selectedDoc.category] || categoryColors.other}`}>
              {categoryLabels[selectedDoc.category] || selectedDoc.category}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!editMode && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(selectedDoc.content)}
                  className="border-white/20"
                  data-testid="btn-copy-document"
                >
                  {copySuccess ? <Check className="w-4 h-4 mr-1 text-green-400" /> : <ClipboardCopy className="w-4 h-4 mr-1" />}
                  {copySuccess ? "Copied" : "Copy All"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadDoc(selectedDoc)}
                  className="border-white/20"
                  data-testid="btn-download-document"
                >
                  <Download className="w-4 h-4 mr-1" /> Download .md
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setEditMode(true); setEditContent(selectedDoc.content); }}
                  className="border-white/20"
                  data-testid="btn-edit-document"
                >
                  <Edit className="w-4 h-4 mr-1" /> Edit
                </Button>
              </>
            )}
            {editMode && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditMode(false)}
                  className="border-white/20"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => updateMutation.mutate({ id: selectedDoc.id, content: editContent })}
                  className="bg-cyan-600 hover:bg-cyan-700"
                  data-testid="btn-save-document"
                >
                  {updateMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </>
            )}
          </div>
        </div>

        {editMode ? (
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full h-[70vh] bg-gray-900 border border-white/10 rounded-lg p-4 text-white text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            data-testid="textarea-edit-document"
          />
        ) : (
          <div className="bg-gray-900 border border-white/10 rounded-lg p-6 max-h-[70vh] overflow-y-auto">
            <pre className="whitespace-pre-wrap text-sm text-gray-200 font-mono leading-relaxed">{selectedDoc.content}</pre>
          </div>
        )}

        <div className="text-xs text-gray-500">
          Version {selectedDoc.version || 1} | Last updated: {new Date(selectedDoc.updatedAt).toLocaleDateString()} | Created by: {selectedDoc.createdBy || "system"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Documents Library</h3>
          <p className="text-sm text-gray-400 mt-1">Sales deck content, marketing briefs, and brand guidelines for your team</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {docs?.map((doc) => (
          <div
            key={doc.id}
            className="bg-gray-900 border border-white/10 rounded-lg p-5 hover:border-cyan-500/40 transition-colors cursor-pointer group"
            onClick={() => setSelectedDoc(doc)}
            data-testid={`doc-card-${doc.id}`}
          >
            <div className="flex items-start justify-between mb-3">
              <FileText className="w-8 h-8 text-cyan-400 group-hover:text-cyan-300 transition-colors" />
              <span className={`px-2 py-0.5 rounded text-xs border ${categoryColors[doc.category] || categoryColors.other}`}>
                {categoryLabels[doc.category] || doc.category}
              </span>
            </div>
            <h4 className="font-semibold text-white mb-2 group-hover:text-cyan-300 transition-colors">{doc.title}</h4>
            <p className="text-sm text-gray-400 line-clamp-2">
              {doc.content.substring(0, 150).replace(/[#*\-|]/g, "").trim()}...
            </p>
            <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
              <span>v{doc.version || 1}</span>
              <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
            </div>
            <div className="mt-3 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 border-white/10 text-xs"
                onClick={(e) => { e.stopPropagation(); copyToClipboard(doc.content); }}
                data-testid={`btn-copy-doc-${doc.id}`}
              >
                {copySuccess ? "Copied!" : "Copy"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 border-white/10 text-xs"
                onClick={(e) => { e.stopPropagation(); downloadDoc(doc); }}
                data-testid={`btn-download-doc-${doc.id}`}
              >
                Download
              </Button>
            </div>
          </div>
        ))}
      </div>

      {(!docs || docs.length === 0) && (
        <div className="text-center py-12 text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No documents yet</p>
        </div>
      )}
    </div>
  );
}

function IntegrationTestingPanel() {
  const [testUrl, setTestUrl] = useState("");
  const [activeTest, setActiveTest] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, any>>({});

  const runTest = async (integration: string) => {
    if (!testUrl) return;
    setActiveTest(integration);
    try {
      const endpoint = integration === 'lighthouse' ? '/api/admin/lighthouse-test' :
                       integration === 'builtwith' ? '/api/admin/builtwith-test' :
                       '/api/admin/crawl-test';
      const res = await fetch(`${endpoint}?url=${encodeURIComponent(testUrl)}`, { credentials: "include" });
      const data = await res.json();
      setResults(prev => ({ ...prev, [integration]: data }));
    } catch (err: any) {
      setResults(prev => ({ ...prev, [integration]: { success: false, error: err.message } }));
    }
    setActiveTest(null);
  };

  const runAll = async () => {
    if (!testUrl) return;
    setActiveTest('all');
    await Promise.all([runTest('lighthouse'), runTest('builtwith'), runTest('crawl')]);
    setActiveTest(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1">
          <label className="text-sm font-medium text-muted-foreground mb-1 block">Target URL</label>
          <input
            data-testid="input-test-url"
            type="text"
            value={testUrl}
            onChange={(e) => setTestUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-sm text-white"
          />
        </div>
        <div className="flex gap-2">
          <button data-testid="button-test-lighthouse" onClick={() => runTest('lighthouse')} disabled={!testUrl || !!activeTest}
            className="px-4 py-2 bg-amber-600/80 hover:bg-amber-600 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
            {activeTest === 'lighthouse' ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : null}Lighthouse
          </button>
          <button data-testid="button-test-builtwith" onClick={() => runTest('builtwith')} disabled={!testUrl || !!activeTest}
            className="px-4 py-2 bg-blue-600/80 hover:bg-blue-600 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
            {activeTest === 'builtwith' ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : null}BuiltWith
          </button>
          <button data-testid="button-test-crawl" onClick={() => runTest('crawl')} disabled={!testUrl || !!activeTest}
            className="px-4 py-2 bg-emerald-600/80 hover:bg-emerald-600 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
            {activeTest === 'crawl' ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : null}Crawl
          </button>
          <button data-testid="button-test-all" onClick={runAll} disabled={!testUrl || !!activeTest}
            className="px-4 py-2 bg-purple-600/80 hover:bg-purple-600 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
            {activeTest === 'all' ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : null}Run All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {results.lighthouse && (
          <div className="bg-black/20 border border-amber-500/20 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-amber-400 text-sm">Lighthouse / PageSpeed</h4>
              <span className={`text-xs px-2 py-0.5 rounded ${results.lighthouse.success ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {results.lighthouse.success ? 'OK' : 'Error'}
              </span>
            </div>
            {results.lighthouse.success && results.lighthouse.data && (
              <>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(results.lighthouse.data.categories || {}).map(([key, cat]: [string, any]) => (
                    <div key={key} className="bg-black/30 rounded p-2 text-center">
                      <div className="text-lg font-bold" style={{color: (cat.score ?? 0) >= 0.9 ? '#4ade80' : (cat.score ?? 0) >= 0.5 ? '#fbbf24' : '#f87171'}}>
                        {cat.score !== null ? Math.round(cat.score * 100) : 'N/A'}
                      </div>
                      <div className="text-muted-foreground capitalize">{key.replace(/([A-Z])/g, ' $1')}</div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Features auto-scored: <span className="text-white font-medium">{results.lighthouse.data.featuresScored}</span> / {results.lighthouse.data.totalFeaturesCoverable}
                </p>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {(results.lighthouse.data.scores || []).map((s: any) => (
                    <div key={s.featureId} className="flex justify-between text-xs bg-black/20 rounded px-2 py-1">
                      <span className="text-muted-foreground">{s.featureId}</span>
                      <span className={s.score >= 3 ? 'text-green-400' : s.score >= 2 ? 'text-amber-400' : 'text-red-400'}>{s.score}/4</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {!results.lighthouse.success && <p className="text-xs text-red-400">{results.lighthouse.error}</p>}
          </div>
        )}

        {results.builtwith && (
          <div className="bg-black/20 border border-blue-500/20 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-blue-400 text-sm">BuiltWith</h4>
              <span className={`text-xs px-2 py-0.5 rounded ${results.builtwith.success ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {results.builtwith.success ? 'OK' : 'Error'}
              </span>
            </div>
            {results.builtwith.success && results.builtwith.data && (
              <>
                <p className="text-xs text-muted-foreground">
                  Technologies detected: <span className="text-white font-medium">{results.builtwith.data.totalTechnologies}</span>
                </p>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  {Object.entries(results.builtwith.data.summary || {}).filter(([k]) => k.startsWith('has')).map(([key, val]: [string, any]) => (
                    <div key={key} className="flex items-center gap-1">
                      <span className={val ? 'text-green-400' : 'text-red-400/60'}>{val ? '✓' : '✗'}</span>
                      <span className="text-muted-foreground">{key.replace('has', '').replace(/([A-Z])/g, ' $1').trim()}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Features scored: <span className="text-white font-medium">{results.builtwith.data.featuresScored}</span> / {results.builtwith.data.totalFeaturesCoverable}
                </p>
              </>
            )}
            {!results.builtwith.success && <p className="text-xs text-red-400">{results.builtwith.error}</p>}
          </div>
        )}

        {results.crawl && (
          <div className="bg-black/20 border border-emerald-500/20 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-emerald-400 text-sm">Frontend Crawler</h4>
              <span className={`text-xs px-2 py-0.5 rounded ${results.crawl.success ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {results.crawl.success ? 'OK' : 'Error'}
              </span>
            </div>
            {results.crawl.success && results.crawl.data && (
              <>
                <p className="text-xs text-muted-foreground">
                  Pages crawled: <span className="text-white font-medium">{results.crawl.data.pagesCrawled}</span>
                </p>
                <div className="space-y-1">
                  {(results.crawl.data.pages || []).map((p: any, i: number) => (
                    <div key={i} className="text-xs bg-black/20 rounded px-2 py-1 flex justify-between">
                      <span className="text-muted-foreground truncate max-w-[180px]">{p.url}</span>
                      <span className="text-emerald-400">{p.pageType}</span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  {Object.entries(results.crawl.data.siteWide || {}).filter(([k, v]) => typeof v === 'boolean').slice(0, 16).map(([key, val]: [string, any]) => (
                    <div key={key} className="flex items-center gap-1">
                      <span className={val ? 'text-green-400' : 'text-red-400/60'}>{val ? '✓' : '✗'}</span>
                      <span className="text-muted-foreground">{key.replace('has', '').replace(/([A-Z])/g, ' $1').trim()}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Features scored: <span className="text-white font-medium">{results.crawl.data.featuresScored}</span> / {results.crawl.data.totalFeaturesCoverable}
                </p>
              </>
            )}
            {!results.crawl.success && <p className="text-xs text-red-400">{results.crawl.error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function CoverageAnalysisPanel() {
  const [search, setSearch] = useState("");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [showShopify, setShowShopify] = useState(false);
  const [showGA4, setShowGA4] = useState(false);
  const [showNotScoreable, setShowNotScoreable] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [showSectorSummary, setShowSectorSummary] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/admin/coverage-analysis"],
    queryFn: async () => {
      const res = await fetch("/api/admin/coverage-analysis", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch coverage analysis");
      return res.json();
    },
  });

  const analysis = data?.data;

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sectors = analysis?.features
    ? [...new Set(analysis.features.map((f: any) => f.sectorName))].sort()
    : [];

  const filteredFeatures = analysis?.features?.filter((f: any) => {
    if (search) {
      const q = search.toLowerCase();
      if (!f.featureId.toLowerCase().includes(q) && !f.featureName.toLowerCase().includes(q)) return false;
    }
    if (sectorFilter !== "all" && f.sectorName !== sectorFilter) return false;
    if (showShopify && !f.shopify?.canAutoScore) return false;
    if (showGA4 && !f.ga4?.canAutoScore) return false;
    if (showNotScoreable && (f.shopify?.canAutoScore || f.ga4?.canAutoScore)) return false;
    if (statusFilter === "scored" && !f.shopify?.currentlyScored && !f.ga4?.currentlyScored) return false;
    if (statusFilter === "could_add" && !(
      (f.shopify?.canAutoScore && !f.shopify?.currentlyScored) ||
      (f.ga4?.canAutoScore && !f.ga4?.currentlyScored)
    )) return false;
    if (statusFilter === "cannot" && (f.shopify?.canAutoScore || f.ga4?.canAutoScore)) return false;
    return true;
  }) || [];

  const sectorBreakdown = sectors.map((sector: string) => {
    const sectorFeatures = analysis?.features?.filter((f: any) => f.sectorName === sector) || [];
    return {
      sector,
      total: sectorFeatures.length,
      shopifyScored: sectorFeatures.filter((f: any) => f.shopify?.currentlyScored).length,
      shopifyCan: sectorFeatures.filter((f: any) => f.shopify?.canAutoScore).length,
      ga4Scored: sectorFeatures.filter((f: any) => f.ga4?.currentlyScored).length,
      ga4Can: sectorFeatures.filter((f: any) => f.ga4?.canAutoScore).length,
    };
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading coverage analysis...</span>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <AlertCircle className="w-8 h-8 mx-auto mb-3 text-rose-400" />
        <p>Failed to load coverage analysis</p>
      </div>
    );
  }

  const shopifyPct = analysis.totalFeatures > 0 ? Math.round((analysis.shopify.currentlyScored / analysis.totalFeatures) * 100) : 0;
  const ga4Pct = analysis.totalFeatures > 0 ? Math.round((analysis.ga4.currentlyScored / analysis.totalFeatures) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Features</p>
                <p className="text-2xl font-bold" data-testid="text-total-features">{analysis.totalFeatures}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <ShoppingBag className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Shopify Auto-Score</p>
                <p className="text-lg font-bold" data-testid="text-shopify-stats">
                  {analysis.shopify.canAutoScore} can / {analysis.shopify.currentlyScored} scored
                </p>
                <div className="w-full bg-white/10 rounded-full h-1.5 mt-1">
                  <div className="bg-emerald-400 h-1.5 rounded-full" style={{ width: `${shopifyPct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{shopifyPct}% coverage</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <TrendingUp className="w-5 h-5 text-blue-400" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">GA4 Auto-Score</p>
                <p className="text-lg font-bold" data-testid="text-ga4-stats">
                  {analysis.ga4.canAutoScore} can / {analysis.ga4.currentlyScored} scored
                </p>
                <div className="w-full bg-white/10 rounded-full h-1.5 mt-1">
                  <div className="bg-blue-400 h-1.5 rounded-full" style={{ width: `${ga4Pct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{ga4Pct}% coverage</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/10">
          <CardContent className="pt-4">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs text-muted-foreground mb-1">New Integrations (Implemented)</p>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-amber-400" /> Lighthouse</span>
                <Badge className="bg-amber-500/20 text-amber-400" data-testid="text-lighthouse">{analysis.lighthouse?.totalFeatures ?? 27} features</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-blue-400" /> BuiltWith</span>
                <Badge className="bg-blue-500/20 text-blue-400" data-testid="text-builtwith">{analysis.builtWith?.totalFeatures ?? 18} features</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-emerald-400" /> Frontend Crawler</span>
                <Badge className="bg-emerald-500/20 text-emerald-400" data-testid="text-crawler">{analysis.frontendCrawler?.totalFeatures ?? 50} features</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5"><Pencil className="w-3.5 h-3.5 text-orange-400" /> Manual Only</span>
                <Badge className="bg-orange-500/20 text-orange-400" data-testid="text-manual-only">{analysis.manualOnly}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-white/10">
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              placeholder="Search by ID or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
              data-testid="input-coverage-search"
            />
            <Select value={sectorFilter} onValueChange={setSectorFilter}>
              <SelectTrigger className="w-48" data-testid="select-sector-filter">
                <SelectValue placeholder="All Sectors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sectors</SelectItem>
                {sectors.map((s: string) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44" data-testid="select-status-filter">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="scored">Currently Scored</SelectItem>
                <SelectItem value="could_add">Could Add</SelectItem>
                <SelectItem value="cannot">Cannot Score</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-4 ml-auto">
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <Checkbox checked={showShopify} onCheckedChange={(v) => setShowShopify(!!v)} data-testid="toggle-shopify" />
                Shopify
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <Checkbox checked={showGA4} onCheckedChange={(v) => setShowGA4(!!v)} data-testid="toggle-ga4" />
                GA4
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <Checkbox checked={showNotScoreable} onCheckedChange={(v) => setShowNotScoreable(!!v)} data-testid="toggle-not-scoreable" />
                Not Scoreable
              </label>
            </div>
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            Showing {filteredFeatures.length} of {analysis.totalFeatures} features
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10">
        <ScrollArea className="h-[600px]">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="w-8"></TableHead>
                <TableHead className="w-24">ID</TableHead>
                <TableHead>Feature</TableHead>
                <TableHead className="w-32">Sector</TableHead>
                <TableHead className="w-20 text-center">Shopify</TableHead>
                <TableHead className="w-20 text-center">GA4</TableHead>
                <TableHead className="w-28">Alt Method</TableHead>
                <TableHead className="w-24 text-center">Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredFeatures.map((f: any) => {
                const isExpanded = expandedRows.has(f.featureId);
                const shopifyConf = f.shopify?.confidence || "low";
                const ga4Conf = f.ga4?.confidence || "low";
                const maxConf = shopifyConf === "high" || ga4Conf === "high" ? "high" : shopifyConf === "medium" || ga4Conf === "medium" ? "medium" : "low";

                return (
                  <React.Fragment key={f.featureId}>
                    <TableRow
                      className="border-white/5 cursor-pointer hover:bg-white/5"
                      onClick={() => toggleRow(f.featureId)}
                      data-testid={`row-feature-${f.featureId}`}
                    >
                      <TableCell className="p-2">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">{f.featureId}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{f.featureName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{f.sectorName}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {f.shopify?.currentlyScored ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400 mx-auto" />
                        ) : f.shopify?.canAutoScore ? (
                          <Circle className="w-4 h-4 text-amber-400 mx-auto" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 mx-auto" />
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {f.ga4?.currentlyScored ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400 mx-auto" />
                        ) : f.ga4?.canAutoScore ? (
                          <Circle className="w-4 h-4 text-amber-400 mx-auto" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 mx-auto" />
                        )}
                      </TableCell>
                      <TableCell>
                        {f.alternativeMethod && (
                          <Badge className={
                            f.alternativeMethod.toLowerCase().includes("code scanner") || f.alternativeMethod.toLowerCase().includes("code_scanner") ? "bg-cyan-500/20 text-cyan-400" :
                            f.alternativeMethod.toLowerCase().includes("pagespeed") ? "bg-violet-500/20 text-violet-400" :
                            f.alternativeMethod.toLowerCase().includes("frontend crawl") || f.alternativeMethod.toLowerCase().includes("frontend_crawl") ? "bg-sky-500/20 text-sky-400" :
                            "bg-orange-500/20 text-orange-400"
                          }>
                            {f.alternativeMethod}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={
                          maxConf === "high" ? "bg-emerald-500/20 text-emerald-400" :
                          maxConf === "medium" ? "bg-amber-500/20 text-amber-400" :
                          "bg-rose-500/20 text-rose-400"
                        }>
                          {maxConf}
                        </Badge>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="border-white/5 bg-white/[0.02]">
                        <TableCell colSpan={8} className="p-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <p className="text-xs font-medium text-emerald-400 flex items-center gap-1">
                                <ShoppingBag className="w-3.5 h-3.5" /> Shopify
                              </p>
                              <div className="bg-black/20 rounded p-3 space-y-1.5 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Can Auto-Score:</span>
                                  <span>{f.shopify?.canAutoScore ? "Yes" : "No"}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Currently Scored:</span>
                                  <span>{f.shopify?.currentlyScored ? "Yes" : "No"}</span>
                                </div>
                                {f.shopify?.dataSource && (
                                  <div>
                                    <span className="text-muted-foreground">Data Source:</span>
                                    <code className="ml-2 bg-white/10 px-1.5 py-0.5 rounded text-xs">{f.shopify.dataSource}</code>
                                  </div>
                                )}
                                {f.shopify?.reason && (
                                  <div>
                                    <span className="text-muted-foreground">Reason:</span>
                                    <p className="mt-0.5 text-white/70">{f.shopify.reason}</p>
                                  </div>
                                )}
                                {f.shopify?.confidence && (
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Confidence:</span>
                                    <Badge className={
                                      f.shopify.confidence === "high" ? "bg-emerald-500/20 text-emerald-400" :
                                      f.shopify.confidence === "medium" ? "bg-amber-500/20 text-amber-400" :
                                      "bg-rose-500/20 text-rose-400"
                                    }>{f.shopify.confidence}</Badge>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p className="text-xs font-medium text-blue-400 flex items-center gap-1">
                                <TrendingUp className="w-3.5 h-3.5" /> GA4
                              </p>
                              <div className="bg-black/20 rounded p-3 space-y-1.5 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Can Auto-Score:</span>
                                  <span>{f.ga4?.canAutoScore ? "Yes" : "No"}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Currently Scored:</span>
                                  <span>{f.ga4?.currentlyScored ? "Yes" : "No"}</span>
                                </div>
                                {f.ga4?.dataSource && (
                                  <div>
                                    <span className="text-muted-foreground">Data Source:</span>
                                    <code className="ml-2 bg-white/10 px-1.5 py-0.5 rounded text-xs">{f.ga4.dataSource}</code>
                                  </div>
                                )}
                                {f.ga4?.reason && (
                                  <div>
                                    <span className="text-muted-foreground">Reason:</span>
                                    <p className="mt-0.5 text-white/70">{f.ga4.reason}</p>
                                  </div>
                                )}
                                {f.ga4?.confidence && (
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Confidence:</span>
                                    <Badge className={
                                      f.ga4.confidence === "high" ? "bg-emerald-500/20 text-emerald-400" :
                                      f.ga4.confidence === "medium" ? "bg-amber-500/20 text-amber-400" :
                                      "bg-rose-500/20 text-rose-400"
                                    }>{f.ga4.confidence}</Badge>
                                  </div>
                                )}
                              </div>
                            </div>
                            {!f.shopify?.canAutoScore && !f.ga4?.canAutoScore && f.alternativeMethod && (
                              <div className="col-span-2 mt-2 space-y-2">
                                <p className="text-xs font-medium text-amber-400 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" /> Alternative Detection Source
                                </p>
                                <div className="bg-black/20 rounded p-3 text-xs">
                                  <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Detection Method:</span>
                                    <Badge className={
                                      f.alternativeMethod.toLowerCase().includes("code scanner") || f.alternativeMethod.toLowerCase().includes("code_scanner") ? "bg-cyan-500/20 text-cyan-400" :
                                      f.alternativeMethod.toLowerCase().includes("pagespeed") ? "bg-violet-500/20 text-violet-400" :
                                      f.alternativeMethod.toLowerCase().includes("frontend crawl") || f.alternativeMethod.toLowerCase().includes("frontend_crawl") ? "bg-sky-500/20 text-sky-400" :
                                      "bg-orange-500/20 text-orange-400"
                                    }>{f.alternativeMethod}</Badge>
                                  </div>
                                  <p className="mt-2 text-white/70">This feature cannot be auto-scored via Shopify Admin API or GA4 Data API. It requires <span className="text-white font-medium">{f.alternativeMethod}</span> for detection and scoring.</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>

      <Card className="border-white/10">
        <CardHeader
          className="cursor-pointer"
          onClick={() => setShowSectorSummary(!showSectorSummary)}
          data-testid="toggle-sector-summary"
        >
          <CardTitle className="text-sm flex items-center gap-2">
            {showSectorSummary ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            Sector Summary
          </CardTitle>
        </CardHeader>
        {showSectorSummary && (
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead>Sector</TableHead>
                  <TableHead className="text-center">Total</TableHead>
                  <TableHead className="text-center">Shopify Scored</TableHead>
                  <TableHead className="text-center">Shopify Can</TableHead>
                  <TableHead className="text-center">GA4 Scored</TableHead>
                  <TableHead className="text-center">GA4 Can</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sectorBreakdown.map((s: any) => (
                  <TableRow key={s.sector} className="border-white/5" data-testid={`row-sector-${s.sector}`}>
                    <TableCell><Badge variant="outline">{s.sector}</Badge></TableCell>
                    <TableCell className="text-center">{s.total}</TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-emerald-500/20 text-emerald-400">{s.shopifyScored}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-amber-500/20 text-amber-400">{s.shopifyCan}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-emerald-500/20 text-emerald-400">{s.ga4Scored}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-amber-500/20 text-amber-400">{s.ga4Can}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

function UserManagementPanel() {
  const [users, setUsers] = useState<Array<{id: string; username: string; role: string; email: string | null; createdAt: string}>>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("admin");
  const [newEmail, setNewEmail] = useState("");
  const [resetPasswordId, setResetPasswordId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (data.success) setUsers(data.users);
    } catch (e) {
      console.error("Failed to fetch users:", e);
    }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async () => {
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: newUsername, password: newPassword, role: newRole, email: newEmail || null }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccess(`User "${newUsername}" created successfully`);
        setNewUsername("");
        setNewPassword("");
        setNewEmail("");
        setShowCreate(false);
        fetchUsers();
      } else {
        setError(data.error || "Failed to create user");
      }
    } catch (e) {
      setError("Failed to create user");
    }
  };

  const handleResetPassword = async () => {
    setError("");
    setSuccess("");
    if (!resetPasswordId) return;
    try {
      const res = await fetch(`/api/admin/users/${resetPasswordId}/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: resetPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccess("Password updated successfully");
        setResetPasswordId(null);
        setResetPassword("");
      } else {
        setError(data.error || "Failed to update password");
      }
    } catch (e) {
      setError("Failed to update password");
    }
  };

  const handleDelete = async (id: string, username: string) => {
    if (!confirm(`Are you sure you want to delete user "${username}"?`)) return;
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setSuccess(`User "${username}" deleted`);
        fetchUsers();
      } else {
        setError(data.error || "Failed to delete user");
      }
    } catch (e) {
      setError("Failed to delete user");
    }
  };

  if (loading) return <div className="flex items-center justify-center p-8"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm" data-testid="text-user-error">{error}</div>}
      {success && <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-green-400 text-sm" data-testid="text-user-success">{success}</div>}
      
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">All Users ({users.length})</h3>
        <Button onClick={() => setShowCreate(!showCreate)} data-testid="btn-create-user">
          <UserPlus className="w-4 h-4 mr-2" /> Create User
        </Button>
      </div>

      {showCreate && (
        <Card className="border-primary/30">
          <CardContent className="pt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Username / Email</Label>
                <Input value={newUsername} onChange={e => setNewUsername(e.target.value)} placeholder="user@example.com" data-testid="input-new-username" />
              </div>
              <div>
                <Label>Password</Label>
                <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" data-testid="input-new-password" />
              </div>
              <div>
                <Label>Role</Label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger data-testid="select-new-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="client">Client</SelectItem>
                    <SelectItem value="auditor">Auditor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Email (optional)</Label>
                <Input value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="email@domain.com" data-testid="input-new-email" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreate} disabled={!newUsername || !newPassword} data-testid="btn-submit-create">
                <Plus className="w-4 h-4 mr-2" /> Create
              </Button>
              <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {resetPasswordId && (
        <Card className="border-yellow-500/30">
          <CardContent className="pt-4 space-y-3">
            <h4 className="font-medium">Reset Password for: {users.find(u => u.id === resetPasswordId)?.username}</h4>
            <div className="flex gap-3">
              <Input type="password" value={resetPassword} onChange={e => setResetPassword(e.target.value)} placeholder="New password (min 6 chars)" className="max-w-xs" data-testid="input-reset-password" />
              <Button onClick={handleResetPassword} disabled={resetPassword.length < 6} data-testid="btn-submit-reset">
                <Key className="w-4 h-4 mr-2" /> Update Password
              </Button>
              <Button variant="outline" onClick={() => { setResetPasswordId(null); setResetPassword(""); }}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map(user => (
                <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                  <TableCell className="font-medium">{user.username}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === "admin" ? "default" : user.role === "client" ? "secondary" : "outline"}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.email || "—"}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button size="sm" variant="outline" onClick={() => { setResetPasswordId(user.id); setResetPassword(""); }} data-testid={`btn-reset-pwd-${user.id}`}>
                      <Key className="w-3 h-3 mr-1" /> Reset Password
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(user.id, user.username)} data-testid={`btn-delete-user-${user.id}`}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function DataSourceFeedbackForm() {
  const queryClient = useQueryClient();
  const [dsFeatureId, setDsFeatureId] = useState("");
  const [dsFeatureName, setDsFeatureName] = useState("");
  const [dsSector, setDsSector] = useState("");
  const [dsWrongSource, setDsWrongSource] = useState("");
  const [dsCorrectSource, setDsCorrectSource] = useState("");
  const [dsReasoning, setDsReasoning] = useState("");

  const submitDsFeedback = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/brain/data-source-feedback", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          featureId: dsFeatureId,
          sectorName: dsSector,
          featureName: dsFeatureName,
          wrongSource: dsWrongSource,
          correctSource: dsCorrectSource,
          reasoning: dsReasoning,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to save" }));
        throw new Error(err.message || "Failed to save data source feedback");
      }
      return res.json();
    },
    onSuccess: () => {
      setDsFeatureId(""); setDsFeatureName(""); setDsSector("");
      setDsWrongSource(""); setDsCorrectSource(""); setDsReasoning("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brain/knowledge"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brain/stats"] });
    },
  });

  const sourceOptions = [
    { value: "shopify_admin_api", label: "Shopify Admin API" },
    { value: "ga4", label: "Google Analytics 4" },
    { value: "lighthouse", label: "Lighthouse / PageSpeed" },
    { value: "builtwith", label: "BuiltWith" },
    { value: "frontend_crawler", label: "Frontend Crawler" },
    { value: "ai_analysis", label: "AI Analysis" },
    { value: "manual_review", label: "Manual Review" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label>Feature ID</Label>
          <Input placeholder="e.g., CHK_001" value={dsFeatureId} onChange={(e) => setDsFeatureId(e.target.value)} data-testid="input-ds-feature-id" />
        </div>
        <div>
          <Label>Feature Name</Label>
          <Input placeholder="e.g., Guest Checkout" value={dsFeatureName} onChange={(e) => setDsFeatureName(e.target.value)} data-testid="input-ds-feature-name" />
        </div>
        <div>
          <Label>Sector</Label>
          <Input placeholder="e.g., Checkout Process" value={dsSector} onChange={(e) => setDsSector(e.target.value)} data-testid="input-ds-sector" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Wrong Source (what was used)</Label>
          <Select value={dsWrongSource} onValueChange={setDsWrongSource}>
            <SelectTrigger data-testid="select-ds-wrong-source"><SelectValue placeholder="Select wrong source" /></SelectTrigger>
            <SelectContent>
              {sourceOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Correct Source (what should be used)</Label>
          <Select value={dsCorrectSource} onValueChange={setDsCorrectSource}>
            <SelectTrigger data-testid="select-ds-correct-source"><SelectValue placeholder="Select correct source" /></SelectTrigger>
            <SelectContent>
              {sourceOptions.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label>Why is this the correct source?</Label>
        <Textarea
          placeholder="e.g., Checkout features cannot be crawled on Shopify — data must come from Shopify Admin API..."
          value={dsReasoning}
          onChange={(e) => setDsReasoning(e.target.value)}
          rows={3}
          data-testid="textarea-ds-reasoning"
        />
      </div>
      <Button
        onClick={() => submitDsFeedback.mutate()}
        disabled={!dsFeatureId || !dsCorrectSource || !dsReasoning || submitDsFeedback.isPending}
        data-testid="btn-submit-ds-feedback"
      >
        {submitDsFeedback.isPending ? (
          <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
        ) : (
          <><BrainCircuit className="w-4 h-4 mr-2" /> Teach Data Source Rule</>
        )}
      </Button>
      {submitDsFeedback.isSuccess && (
        <p className="text-sm text-green-400">Data source correction stored. Brain will apply this to all future audits.</p>
      )}
      {submitDsFeedback.isError && (
        <p className="text-sm text-red-400">Error: {(submitDsFeedback.error as Error)?.message || "Failed to save feedback"}</p>
      )}
    </div>
  );
}

function AIBrainPanel() {
  const queryClient = useQueryClient();
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackFeatureId, setFeedbackFeatureId] = useState("");
  const [feedbackSector, setFeedbackSector] = useState("");
  const [feedbackType, setFeedbackType] = useState<string>("correction");
  const [selectedReview, setSelectedReview] = useState<any>(null);

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/admin/brain/stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/brain/stats", { credentials: "include" });
      return res.json();
    },
  });

  const { data: knowledgeData, isLoading: knowledgeLoading } = useQuery({
    queryKey: ["/api/admin/brain/knowledge"],
    queryFn: async () => {
      const res = await fetch("/api/admin/brain/knowledge", { credentials: "include" });
      return res.json();
    },
  });

  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ["/api/admin/brain/reviews"],
    queryFn: async () => {
      const res = await fetch("/api/admin/brain/reviews", { credentials: "include" });
      return res.json();
    },
  });

  const deleteKnowledge = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/brain/knowledge/${id}`, { method: "DELETE", credentials: "include" });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/admin/brain/knowledge"] }),
  });

  const submitFeedback = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/brain/feedback", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          featureId: feedbackFeatureId || null,
          sectorName: feedbackSector || null,
          feedback: feedbackText,
          knowledgeType: feedbackType,
        }),
      });
      return res.json();
    },
    onSuccess: () => {
      setFeedbackText("");
      setFeedbackFeatureId("");
      setFeedbackSector("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brain/knowledge"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brain/stats"] });
    },
  });

  const stats = statsData?.data;
  const knowledge = knowledgeData?.data || [];
  const reviews = reviewsData?.data || [];

  const priorityColors: Record<string, string> = {
    high: "bg-red-500/20 text-red-400 border-red-500/30",
    medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    low: "bg-green-500/20 text-green-400 border-green-500/30",
  };

  const knowledgeTypeColors: Record<string, string> = {
    scoring_rule: "bg-blue-500/20 text-blue-400",
    data_source_preference: "bg-purple-500/20 text-purple-400",
    correction: "bg-orange-500/20 text-orange-400",
    pattern: "bg-cyan-500/20 text-cyan-400",
    recommendation_template: "bg-green-500/20 text-green-400",
    integration_insight: "bg-pink-500/20 text-pink-400",
  };

  return (
    <div className="space-y-6" data-testid="ai-brain-panel">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <BrainCircuit className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Knowledge Base</p>
                <p className="text-2xl font-bold" data-testid="text-knowledge-count">{statsLoading ? "..." : stats?.totalKnowledge || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Eye className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Audits Reviewed</p>
                <p className="text-2xl font-bold" data-testid="text-reviews-count">{statsLoading ? "..." : stats?.totalReviews || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/20">
                <Lightbulb className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Recommendations</p>
                <p className="text-2xl font-bold" data-testid="text-recs-count">{statsLoading ? "..." : stats?.totalRecommendations || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <Sparkles className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Avg. Confidence</p>
                <p className="text-2xl font-bold" data-testid="text-confidence">{statsLoading ? "..." : `${stats?.avgConfidence || 0}%`}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/20">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Source Mismatches</p>
                <p className="text-2xl font-bold" data-testid="text-mismatches">{statsLoading ? "..." : stats?.totalDataSourceMismatches || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-cyan-500/10 to-teal-500/10 border-cyan-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/20">
                <CheckCircle className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Source Corrections</p>
                <p className="text-2xl font-bold" data-testid="text-corrections">{statsLoading ? "..." : stats?.totalDataSourceCorrections || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="reviews" className="w-full">
        <TabsList className="bg-card/50">
          <TabsTrigger value="reviews" data-testid="tab-brain-reviews">Reviews</TabsTrigger>
          <TabsTrigger value="verification" data-testid="tab-brain-verification">Data Source Verification</TabsTrigger>
          <TabsTrigger value="knowledge" data-testid="tab-brain-knowledge">Knowledge Base</TabsTrigger>
          <TabsTrigger value="feedback" data-testid="tab-brain-feedback">Teach Brain</TabsTrigger>
        </TabsList>

        <TabsContent value="reviews" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Brain Audit Reviews
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reviewsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BrainCircuit className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No brain reviews yet. Run an audit to see the brain in action.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review: any) => (
                    <div
                      key={review.id}
                      className="p-4 rounded-lg border border-white/10 bg-card/30 hover:bg-card/50 transition-colors cursor-pointer"
                      onClick={() => setSelectedReview(selectedReview?.id === review.id ? null : review)}
                      data-testid={`review-card-${review.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className={review.status === "completed" ? "border-green-500/30 text-green-400" : review.status === "running" ? "border-blue-500/30 text-blue-400" : "border-red-500/30 text-red-400"}>
                            {review.status}
                          </Badge>
                          <span className="text-sm font-medium">Audit #{review.auditId}</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{review.totalReviewed || 0} reviewed</span>
                          <span>{review.scoresAdjusted || 0} adjusted</span>
                          <span>{review.recommendationsGenerated || 0} recs</span>
                          <span>{review.learningsExtracted || 0} learnings</span>
                          {(review.dataSourceMismatches > 0) && <span className="text-orange-400">{review.dataSourceMismatches} source issues</span>}
                          {(review.dataSourceChanges > 0) && <span className="text-cyan-400">{review.dataSourceChanges} corrected</span>}
                          {review.costUsd && <span>${parseFloat(review.costUsd).toFixed(4)}</span>}
                        </div>
                      </div>

                      {review.priorityBreakdown && (
                        <div className="flex gap-2 mt-2">
                          <Badge className={priorityColors.high}>{review.priorityBreakdown.high || 0} High</Badge>
                          <Badge className={priorityColors.medium}>{review.priorityBreakdown.medium || 0} Medium</Badge>
                          <Badge className={priorityColors.low}>{review.priorityBreakdown.low || 0} Low</Badge>
                        </div>
                      )}

                      {selectedReview?.id === review.id && (
                        <div className="mt-4 space-y-4">
                          {review.executiveSummary && (
                            <div className="p-3 rounded bg-card/50 text-sm">
                              <p className="font-medium mb-1 text-purple-400">Executive Summary</p>
                              <p className="text-muted-foreground whitespace-pre-wrap">{review.executiveSummary}</p>
                            </div>
                          )}

                          {review.topRecommendations && review.topRecommendations.length > 0 && (
                            <div>
                              <p className="font-medium mb-2 text-sm">Top Recommendations</p>
                              <div className="space-y-2">
                                {review.topRecommendations.slice(0, 10).map((rec: any, idx: number) => (
                                  <div key={idx} className="p-3 rounded border border-white/5 bg-card/30 text-sm">
                                    <div className="flex items-center gap-2 mb-1">
                                      <Badge className={priorityColors[rec.priority] || priorityColors.medium}>{rec.priority}</Badge>
                                      <span className="font-medium">{rec.featureName}</span>
                                      <span className="text-xs text-muted-foreground">{rec.sector}</span>
                                    </div>
                                    <p className="text-muted-foreground">{rec.recommendation}</p>
                                    {rec.implementation && (
                                      <p className="text-xs text-muted-foreground mt-1">
                                        <span className="text-blue-400">Implementation:</span> {rec.implementation}
                                      </p>
                                    )}
                                    <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                                      <span>Source: <span className="text-purple-400">{rec.bestDataSource}</span></span>
                                      {rec.estimatedImpact && <span>Impact: {rec.estimatedImpact}</span>}
                                      {rec.suggestedScore !== undefined && rec.suggestedScore !== null && (
                                        <span>Score: {rec.currentScore} → {rec.suggestedScore}</span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="verification" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Data Source Verification Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reviewsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BrainCircuit className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No reviews yet. Run an audit to see data source verification.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.filter((r: any) => r.status === "completed" && r.dataSourceVerification?.length > 0).map((review: any) => (
                    <div key={review.id} className="space-y-2">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-medium">Audit #{review.auditId}</span>
                        <Badge variant="outline" className="text-orange-400 border-orange-500/30">{review.dataSourceMismatches || 0} mismatches</Badge>
                        <Badge variant="outline" className="text-cyan-400 border-cyan-500/30">{review.dataSourceChanges || 0} corrected</Badge>
                      </div>
                      {(review.dataSourceVerification || []).filter((v: any) => !v.isCorrect).map((v: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-lg border border-orange-500/20 bg-orange-500/5 text-sm" data-testid={`verification-${v.featureId}`}>
                          <div className="flex items-center gap-2 mb-1">
                            <XCircle className="w-4 h-4 text-orange-400" />
                            <span className="font-medium">{v.featureName || v.featureId}</span>
                            <span className="text-xs text-muted-foreground">{v.sector}</span>
                            <Badge variant="outline" className="text-xs">{v.confidence}% confident</Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs mt-1">
                            <span className="text-red-400">Was: {v.currentSource}</span>
                            <span className="text-muted-foreground">→</span>
                            <span className="text-green-400">Should be: {v.recommendedSource}</span>
                            {v.correctionApplied && <Badge className="bg-green-500/20 text-green-400 text-xs">Applied</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">{v.reasoning}</p>
                        </div>
                      ))}
                      {(review.dataSourceVerification || []).filter((v: any) => v.isCorrect).length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          <CheckCircle className="w-3 h-3 inline mr-1 text-green-400" />
                          {(review.dataSourceVerification || []).filter((v: any) => v.isCorrect).length} features verified with correct data sources
                        </p>
                      )}
                    </div>
                  ))}
                  {reviews.filter((r: any) => r.status === "completed" && r.dataSourceVerification?.length > 0).length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No data source verification data yet. Run a brain review on an audit.</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="w-5 h-5" />
                Correct a Data Source
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Tell the brain when a feature is using the wrong data source. This correction is stored permanently and applied to all future audits.
              </p>
              <DataSourceFeedbackForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="knowledge" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Knowledge Base ({knowledge.length} entries)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {knowledgeLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : knowledge.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Lightbulb className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No knowledge yet. The brain learns from each audit it reviews.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {knowledge.map((k: any) => (
                    <div key={k.id} className="p-3 rounded-lg border border-white/10 bg-card/30 flex items-start gap-3" data-testid={`knowledge-entry-${k.id}`}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={knowledgeTypeColors[k.knowledgeType] || "bg-gray-500/20 text-gray-400"}>
                            {k.knowledgeType?.replace(/_/g, " ")}
                          </Badge>
                          <span className="text-sm font-medium truncate">{k.title}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {k.sectorName && <span>Sector: {k.sectorName}</span>}
                          {k.featureId && <span>Feature: {k.featureId}</span>}
                          <span>Confidence: {k.confidence}%</span>
                          <span>Applied: {k.appliedCount}x</span>
                          {k.sourceAuditId && <span>From audit #{k.sourceAuditId}</span>}
                        </div>
                        {k.content && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">
                            {k.content.rule || k.content.correction || k.content.pattern || k.content.reasoning || ""}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300 shrink-0"
                        onClick={() => deleteKnowledge.mutate(k.id)}
                        data-testid={`btn-delete-knowledge-${k.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="w-5 h-5" />
                Teach the Brain
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Provide corrections or rules that the brain should learn and apply to future audits.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Knowledge Type</Label>
                  <Select value={feedbackType} onValueChange={setFeedbackType}>
                    <SelectTrigger data-testid="select-feedback-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="correction">Correction</SelectItem>
                      <SelectItem value="scoring_rule">Scoring Rule</SelectItem>
                      <SelectItem value="data_source_preference">Data Source Preference</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Feature ID (optional)</Label>
                  <Input
                    placeholder="e.g., UX_001"
                    value={feedbackFeatureId}
                    onChange={(e) => setFeedbackFeatureId(e.target.value)}
                    data-testid="input-feedback-feature"
                  />
                </div>
                <div>
                  <Label>Sector (optional)</Label>
                  <Input
                    placeholder="e.g., UX & Design"
                    value={feedbackSector}
                    onChange={(e) => setFeedbackSector(e.target.value)}
                    data-testid="input-feedback-sector"
                  />
                </div>
              </div>

              <div>
                <Label>Your feedback / rule / correction</Label>
                <Textarea
                  placeholder="e.g., Feature UX_001 should always score 5/5 on Shopify stores with Oberlo installed because..."
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  rows={4}
                  data-testid="textarea-feedback"
                />
              </div>

              <Button
                onClick={() => submitFeedback.mutate()}
                disabled={!feedbackText || submitFeedback.isPending}
                data-testid="btn-submit-feedback"
              >
                {submitFeedback.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                ) : (
                  <><BrainCircuit className="w-4 h-4 mr-2" /> Teach Brain</>
                )}
              </Button>

              {submitFeedback.isSuccess && (
                <p className="text-sm text-green-400">Feedback stored in brain knowledge base.</p>
              )}
            </CardContent>
          </Card>

          {stats?.topSectors && stats.topSectors.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Top Learning Sectors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {stats.topSectors.map((s: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded bg-card/30">
                      <span className="text-sm">{s.sector}</span>
                      <Badge variant="outline">{s.count} learnings</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function AdminPage() {
  const [, setLocation] = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activeSection, setActiveSectionState] = useState(() => {
    const hash = window.location.hash.replace("#", "");
    return hash || "leads";
  });
  const setActiveSection = (section: string) => {
    setActiveSectionState(section);
    window.location.hash = section;
  };
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    pipeline: true,
    audit_workflow: true,
    configuration: true,
    automation: true,
    resources: true,
    system: true,
  });

  useEffect(() => {
    fetch("/api/admin/session")
      .then((res) => res.json())
      .then((data) => setIsAuthenticated(data.authenticated))
      .catch(() => setIsAuthenticated(false));
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setIsAuthenticated(false);
  };

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLogin onLogin={() => setIsAuthenticated(true)} />;
  }

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({ ...prev, [group]: !prev[group] }));
  };

  const navGroups = [
    {
      id: "pipeline",
      label: "Pipeline",
      icon: TrendingUp,
      items: [
        { id: "leads", label: "Leads", icon: Mail },
        { id: "clients", label: "Clients", icon: Users },
      ],
    },
    {
      id: "audit_workflow",
      label: "Audit Workflow",
      icon: FileSearch,
      items: [
        { id: "audits", label: "Audits", icon: FileSearch },
        { id: "sector-wizard", label: "Sector Wizard", icon: ClipboardCheck },
        { id: "reviewers", label: "Reviewers", icon: UserCheck },
        { id: "issue-queue", label: "Issue Queue", icon: AlertTriangle },
        { id: "data-verification", label: "Data Verify", icon: Database },
        { id: "code-review", label: "Code Quality", icon: Code },
      ],
    },
    {
      id: "configuration",
      label: "Configuration",
      icon: Settings,
      items: [
        { id: "master-config", label: "Master Config", icon: Settings },
        { id: "coverage", label: "Coverage", icon: BarChart3 },
      ],
    },
    {
      id: "automation",
      label: "Automation",
      icon: Zap,
      items: [
        { id: "auto-scoring", label: "Auto-Scoring", icon: Zap },
        { id: "integrations", label: "Integrations", icon: Plug },
        { id: "test-validator", label: "Test Validator", icon: FlaskConical },
        { id: "testing", label: "Integration Testing", icon: Search },
      ],
    },
    {
      id: "intelligence",
      label: "Intelligence",
      icon: BrainCircuit,
      items: [
        { id: "ai-brain", label: "AI Brain", icon: BrainCircuit },
        { id: "audit-analyzer", label: "Audit Analyzer", icon: FileSearch },
      ],
    },
    {
      id: "resources",
      label: "Resources",
      icon: BookOpen,
      items: [
        { id: "documents", label: "Documents", icon: FileText },
      ],
    },
    {
      id: "system",
      label: "System",
      icon: Shield,
      items: [
        { id: "user-management", label: "Users", icon: Users },
      ],
    },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case "leads": return <LeadsTable />;
      case "clients": return <ClientsTable />;
      case "audits": return <AuditsTable />;
      case "master-config": return <MasterConfigPanel />;
      case "issue-queue": return <IssueQueuePanel />;
      case "test-validator": return <TestValidatorPanel />;
      case "sector-wizard": return <SectorWizardPanel />;
      case "reviewers": return <ReviewersPanel />;
      case "code-review": return <CodeReviewPanel />;
      case "data-verification": return <DataVerificationPanel />;
      case "auto-scoring": return <AutoScoringPanel />;
      case "integrations": return <IntegrationsPanel />;
      case "coverage": return <CoverageAnalysisPanel />;
      case "testing": return <IntegrationTestingPanel />;
      case "documents": return <DocumentsPanel />;
      case "user-management": return <UserManagementPanel />;
      case "ai-brain": return <AIBrainPanel />;
      case "audit-analyzer": return <CompetitiveAuditPanel />;
      default: return <LeadsTable />;
    }
  };

  const activeItem = navGroups.flatMap(g => g.items).find(i => i.id === activeSection);
  const activeLabel = activeItem?.label || "Dashboard";

  const pageDescriptions: Record<string, string> = {
    leads: "Incoming prospects who've submitted their details. Track status, follow up, and convert them into clients.",
    clients: "Active clients with connected stores. Manage their profiles, store connections, and audit assignments.",
    audits: "View and manage all client audits. Run new audits, track progress by sector, and review completed findings.",
    "sector-wizard": "Step through each sector of an audit, review findings one by one, sign off completed sectors, and track overall audit progress.",
    reviewers: "Manage your review team members, track their work output, and process payments for completed reviews.",
    "issue-queue": "Track detection issues like false positives or missed features. Flag problems, investigate, and resolve them to improve accuracy.",
    "data-verification": "Verify that automated audit findings are accurate. Compare detected results against actual evidence before delivering to clients.",
    "code-review": "Code Quality Add-on: Analyse Shopify theme code (Liquid, JS, CSS), custom code, and app integrations for security, performance, and best practices.",
    "master-config": "Configure all audit features across every sector. Set detection methods, scoring guidelines, and impact assessments for each feature.",
    coverage: "See how much of the audit is automated vs manual. Track coverage percentages by integration source and sector.",
    "auto-scoring": "Auto-scoring runs automatically when you create an audit. All 5 integrations (Shopify, GA4, Lighthouse, BuiltWith, Crawler) generate scores in the background. Use this page to monitor status or re-run scores.",
    integrations: "Connect client stores to Shopify Admin API and Google Analytics 4. Required before auto-scoring can run.",
    "test-validator": "Test audit features against real URLs to verify detection accuracy. Run validation checks before deploying to live audits.",
    testing: "Test individual integration endpoints (Shopify, GA4, Lighthouse, etc.) against a URL to verify they return valid data.",
    documents: "Sales deck content, marketing briefs, and brand guidelines. Copy, download, or edit documents for your team.",
    "user-management": "Create, manage, and reset passwords for admin and client users.",
    "audit-analyzer": "Upload a third-party audit report and we'll verify every claim using our own technology — Lighthouse, BuiltWith, Frontend Crawler, and AI analysis.",
  };

  const activeDescription = pageDescriptions[activeSection] || "";

  return (
    <div className="min-h-screen bg-background flex">
      <aside
        className={`${sidebarCollapsed ? "w-16" : "w-60"} border-r border-white/10 bg-card/30 backdrop-blur flex flex-col fixed top-0 left-0 h-screen z-40 transition-all duration-200`}
      >
        <div className={`h-16 border-b border-white/10 flex items-center ${sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"}`}>
          {!sidebarCollapsed && (
            <h1 className="text-lg font-display font-bold truncate">
              <span className="text-primary">Blueprint</span> Admin
            </h1>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-md hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            data-testid="btn-toggle-sidebar"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 space-y-1">
          {navGroups.map((group) => (
            <div key={group.id}>
              {!sidebarCollapsed ? (
                <button
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-300 transition-colors"
                  data-testid={`nav-group-${group.id}`}
                >
                  <span>{group.label}</span>
                  {expandedGroups[group.id] ? (
                    <ChevronDown className="w-3 h-3" />
                  ) : (
                    <ChevronRight className="w-3 h-3" />
                  )}
                </button>
              ) : (
                <div className="px-2 py-2">
                  <div className="h-px bg-white/10" />
                </div>
              )}

              {(sidebarCollapsed || expandedGroups[group.id]) && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveSection(item.id)}
                        className={`w-full flex items-center gap-3 transition-colors ${
                          sidebarCollapsed ? "justify-center px-2 py-2.5" : "px-4 py-2"
                        } ${
                          isActive
                            ? "bg-primary/15 text-primary border-r-2 border-primary"
                            : "text-gray-400 hover:text-white hover:bg-white/5"
                        }`}
                        title={sidebarCollapsed ? item.label : undefined}
                        data-testid={`tab-${item.id === "testing" ? "testing" : item.id}`}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        {!sidebarCollapsed && (
                          <span className="text-sm truncate">{item.label}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-white/10 p-3 space-y-2">
            <Button variant="ghost" size="sm" className="w-full justify-start text-gray-400 hover:text-white" onClick={() => setLocation("/")}>
              <Globe className="w-4 h-4 mr-2" />
              View Site
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start text-gray-400 hover:text-white" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        )}
        {sidebarCollapsed && (
          <div className="border-t border-white/10 p-2 space-y-1 flex flex-col items-center">
            <button onClick={() => setLocation("/")} className="p-2 rounded-md hover:bg-white/10 text-gray-400 hover:text-white" title="View Site">
              <Globe className="w-4 h-4" />
            </button>
            <button onClick={handleLogout} className="p-2 rounded-md hover:bg-white/10 text-gray-400 hover:text-white" title="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>

      <div className={`flex-1 ${sidebarCollapsed ? "ml-16" : "ml-60"} transition-all duration-200`}>
        <header className="border-b border-white/10 bg-card/50 backdrop-blur sticky top-0 z-30 px-6 py-3">
          <h2 className="text-lg font-semibold text-white">{activeLabel}</h2>
          {activeDescription && (
            <p className="text-sm text-gray-400 mt-0.5">{activeDescription}</p>
          )}
        </header>

        <main className="p-6">
          <Card className="border-white/10">
            <CardContent className="pt-6">
              {renderContent()}
            </CardContent>
          </Card>
        </main>
      </div>
      <Chatbot />
    </div>
  );
}
