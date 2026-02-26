import type { AutoStatus, EvidenceSource } from "@shared/schema";

export type Lead = {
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

export type Client = {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string | null;
  linkedLeadId: number | null;
  notes: string | null;
  createdAt: string;
};

export type Audit = {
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

export type AnnotationData = {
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

export type AuditFinding = {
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

export type ValidationState = {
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

export type ValidationIteration = {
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

export type ImprovementSession = {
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
