import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User roles
export const userRoleEnum = z.enum(["admin", "client"]);
export type UserRole = z.infer<typeof userRoleEnum>;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").$type<UserRole>().default("client").notNull(),
  email: text("email"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  email: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Lead status
export const leadStatusEnum = z.enum(["new", "contacted", "qualified", "converted"]);
export type LeadStatus = z.infer<typeof leadStatusEnum>;

// Lead Capture - When someone requests an audit
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  phone: text("phone"),
  websiteUrl: text("website_url"),
  currentRevenue: integer("current_revenue"),
  simulationSnapshot: jsonb("simulation_snapshot").$type<{
    pillars: Array<{ name: string; score: number; category: string }>;
    marginalGain: number;
    effectiveGrowthPercentage: number;
    moneyLeftOnTable: number;
    optimizedRevenue: number;
  }>(),
  status: text("status").$type<LeadStatus>().default("new").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
});

export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leads.$inferSelect;

// Clients - Converted leads or manually added clients
export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  name: text("name").notNull(),
  company: text("company").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  linkedLeadId: integer("linked_lead_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
});

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

// Audit status
export const auditStatusEnum = z.enum(["pending", "running", "completed", "failed"]);
export type AuditStatus = z.infer<typeof auditStatusEnum>;

// Audit mode
export const auditModeEnum = z.enum(["quick", "standard", "deep"]);
export type AuditMode = z.infer<typeof auditModeEnum>;

// Audits - Store website audit results for clients
export const audits = pgTable("audits", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  targetUrl: text("target_url").notNull(),
  mode: text("mode").$type<AuditMode>().default("standard").notNull(),
  status: text("status").$type<AuditStatus>().default("pending").notNull(),
  overallScore: integer("overall_score"),
  grade: text("grade"),
  platform: text("platform"),
  region: text("region"),
  featuresChecked: integer("features_checked"),
  featuresPassed: integer("features_passed"),
  issuesCritical: integer("issues_critical"),
  issuesWarning: integer("issues_warning"),
  sectorScores: jsonb("sector_scores").$type<Record<string, number>>(),
  technologies: jsonb("technologies").$type<Record<string, string[]>>(),
  topRecommendations: jsonb("top_recommendations").$type<Array<{
    title: string;
    description: string;
    sector: string;
    impact: string;
    expected_impact?: Record<string, string>;
    best_tools?: string[];
  }>>(),
  fullResults: jsonb("full_results"),
  htmlReportPath: text("html_report_path"),
  jsonReportPath: text("json_report_path"),
  errorMessage: text("error_message"),
  triggeredBy: varchar("triggered_by"),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  progressLogs: text("progress_logs").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAuditSchema = createInsertSchema(audits).omit({
  id: true,
  createdAt: true,
});

export type InsertAudit = z.infer<typeof insertAuditSchema>;
export type Audit = typeof audits.$inferSelect;

// Finding review status pipeline: pending → scanned → needs_review → in_review → approved/rejected
export const findingStatusEnum = z.enum([
  "pending",       // Not yet processed
  "scanned",       // Auto scan completed, awaiting initial review
  "needs_review",  // Flagged for human review (T2/T3 or access issues)
  "in_review",     // Currently being reviewed by a human
  "approved",      // Review complete - finding verified
  "rejected"       // Review complete - finding invalidated
]);
export type FindingStatus = z.infer<typeof findingStatusEnum>;

// Status pipeline order for progress tracking
export const FINDING_STATUS_ORDER = ["pending", "scanned", "needs_review", "in_review", "approved", "rejected"] as const;

// Auto status enum - granular test result status to distinguish real results from access issues
export const autoStatusEnum = z.enum([
  "pending",       // Not yet tested
  "detected",      // Feature detected (passed)
  "not_detected",  // Feature not detected (failed)
  "partial",       // Partial detection - needs human review
  "manual_only",   // Requires manual review only (T3-HUMAN tier)
  "blocked",       // Bot protection blocked access (generic)
  "no_access",     // Could not access website/page
  "timeout",       // Request timed out
  "rate_limited",  // Rate limited by server (429 or similar)
  "bot_detected",  // Bot detection triggered (Cloudflare, CAPTCHA, etc)
  "dns_error",     // DNS resolution failed
  "error",         // Test encountered an error
  "skipped"        // Test was skipped (dependency failed)
]);
export type AutoStatus = z.infer<typeof autoStatusEnum>;

// Helper to identify access issues vs actual test results
export const accessIssueStatuses: AutoStatus[] = ["blocked", "no_access", "timeout", "rate_limited", "bot_detected", "dns_error", "error", "skipped"];
export const actualResultStatuses: AutoStatus[] = ["detected", "not_detected", "partial", "manual_only"];

// Evidence source enum - tracks where evidence came from
export const evidenceSourceEnum = z.enum(["dom_detection", "api_response", "screenshot_analysis", "manual_input", "html_content", "network_request", "javascript_check"]);
export type EvidenceSource = z.infer<typeof evidenceSourceEnum>;

// Audit Findings - Individual check results with evidence
export const auditFindings = pgTable("audit_findings", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull(),
  featureId: text("feature_id").notNull(),
  featureName: text("feature_name").notNull(),
  sector: text("sector").notNull(),
  sectorId: integer("sector_id").notNull(),
  passed: integer("passed").notNull(),
  score: integer("score").default(0),
  maxScore: integer("max_score").default(100),
  impact: text("impact").default("medium"),
  tier: text("tier").default("T1-AUTO"),
  details: text("details"),
  evidence: text("evidence"),
  evidenceSource: text("evidence_source").$type<EvidenceSource>().default("dom_detection"),
  screenshotPath: text("screenshot_path"),
  recommendation: text("recommendation"),
  detectedTools: jsonb("detected_tools").$type<string[]>(),
  autoStatus: text("auto_status").$type<AutoStatus>().default("pending"),
  manualStatus: text("manual_status").$type<FindingStatus>().default("pending"),
  requiresHuman: integer("requires_human").default(0),
  // Priority matrix fields
  timeToImplement: text("time_to_implement").$type<"days" | "weeks" | "months">().default("weeks"),
  cost: text("cost").$type<"low" | "medium" | "high">().default("medium"),
  priorityScore: integer("priority_score").default(5),
  priorityCategory: text("priority_category").$type<"quick_win" | "should_do" | "strategic" | "backlog">().default("should_do"),
  reviewerNotes: text("reviewer_notes"),
  reviewedBy: varchar("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  manualScore: integer("manual_score"),
  manualOverride: integer("manual_override").default(0),
  overrideReason: text("override_reason"),
  annotations: jsonb("annotations").$type<AnnotationData[]>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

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

export const insertAuditFindingSchema = createInsertSchema(auditFindings).omit({
  id: true,
  createdAt: true,
});

export type InsertAuditFinding = z.infer<typeof insertAuditFindingSchema>;
export type AuditFinding = typeof auditFindings.$inferSelect;

// Screenshot mode enum
export const screenshotModeEnum = z.enum(["none", "auto", "manual"]);
export type ScreenshotMode = z.infer<typeof screenshotModeEnum>;

// Review mode enum
export const reviewModeEnum = z.enum(["auto", "human"]);
export type ReviewMode = z.infer<typeof reviewModeEnum>;

// Validation status enum
export const validationStatusEnum = z.enum(["pending", "passed", "failed", "needs_fix", "in_progress"]);
export type ValidationStatus = z.infer<typeof validationStatusEnum>;

// Validation Profiles - Default settings per metric type
export const validationProfiles = pgTable("validation_profiles", {
  id: serial("id").primaryKey(),
  featureId: text("feature_id").notNull().unique(),
  featureName: text("feature_name").notNull(),
  sector: text("sector").notNull(),
  proofRequired: integer("proof_required").default(0),
  screenshotMode: text("screenshot_mode").$type<ScreenshotMode>().default("auto"),
  reviewMode: text("review_mode").$type<ReviewMode>().default("auto"),
  defaultObjective: text("default_objective"),
  defaultExpectedResult: text("default_expected_result"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertValidationProfileSchema = createInsertSchema(validationProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertValidationProfile = z.infer<typeof insertValidationProfileSchema>;
export type ValidationProfile = typeof validationProfiles.$inferSelect;

// Finding Validation State - Per finding instance settings and status
export const findingValidationState = pgTable("finding_validation_state", {
  id: serial("id").primaryKey(),
  findingId: integer("finding_id").notNull(),
  proofRequired: integer("proof_required").default(0),
  screenshotMode: text("screenshot_mode").$type<ScreenshotMode>().default("auto"),
  reviewMode: text("review_mode").$type<ReviewMode>().default("auto"),
  status: text("status").$type<ValidationStatus>().default("pending"),
  iterationCount: integer("iteration_count").default(0),
  lastRunAt: timestamp("last_run_at"),
  proofDelivered: integer("proof_delivered").default(0),
  objective: text("objective"),
  expectedResult: text("expected_result"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertFindingValidationStateSchema = createInsertSchema(findingValidationState).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFindingValidationState = z.infer<typeof insertFindingValidationStateSchema>;
export type FindingValidationState = typeof findingValidationState.$inferSelect;

// Validation Iterations - History of reruns with evidence
export const validationIterations = pgTable("validation_iterations", {
  id: serial("id").primaryKey(),
  findingId: integer("finding_id").notNull(),
  iterationNumber: integer("iteration_number").notNull(),
  passed: integer("passed").default(0),
  score: integer("score").default(0),
  previousScore: integer("previous_score").default(0),
  evidence: text("evidence"),
  screenshotPath: text("screenshot_path"),
  details: text("details"),
  objective: text("objective"),
  expectedResult: text("expected_result"),
  adjustmentsMade: text("adjustments_made"),
  runDuration: integer("run_duration"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertValidationIterationSchema = createInsertSchema(validationIterations).omit({
  id: true,
  createdAt: true,
});

export type InsertValidationIteration = z.infer<typeof insertValidationIterationSchema>;
export type ValidationIteration = typeof validationIterations.$inferSelect;

// Improvement Sessions - Chat logs with objective/expected for remediation
export const improvementSessions = pgTable("improvement_sessions", {
  id: serial("id").primaryKey(),
  findingId: integer("finding_id").notNull(),
  objective: text("objective").notNull(),
  expectedResult: text("expected_result").notNull(),
  status: text("status").$type<ValidationStatus>().default("in_progress"),
  chatHistory: jsonb("chat_history").$type<Array<{
    role: "user" | "assistant" | "system";
    content: string;
    timestamp: string;
  }>>().default([]),
  adjustments: jsonb("adjustments").$type<Array<{
    type: string;
    description: string;
    applied: boolean;
  }>>().default([]),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertImprovementSessionSchema = createInsertSchema(improvementSessions).omit({
  id: true,
  createdAt: true,
});

export type InsertImprovementSession = z.infer<typeof insertImprovementSessionSchema>;
export type ImprovementSession = typeof improvementSessions.$inferSelect;

// =============================================================================
// MASTER AUDIT CONFIGURATION TABLES
// =============================================================================

// Tier enum for feature automation level
export const featureTierEnum = z.enum(["T1-AUTO", "T2-FLAG", "T3-HUMAN"]);
export type FeatureTier = z.infer<typeof featureTierEnum>;

// Weight/impact enum
export const featureWeightEnum = z.enum(["critical", "high", "medium", "low"]);
export type FeatureWeight = z.infer<typeof featureWeightEnum>;

// Master Sectors - The 31 audit sectors
export const masterSectors = pgTable("master_sectors", {
  id: serial("id").primaryKey(),
  sectorId: integer("sector_id").notNull().unique(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  weight: text("weight").default("1.0"),
  whyCritical: text("why_critical"),
  typicalImpact: text("typical_impact"),
  featureCount: integer("feature_count").default(0),
  isActive: integer("is_active").default(1),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertMasterSectorSchema = createInsertSchema(masterSectors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMasterSector = z.infer<typeof insertMasterSectorSchema>;
export type MasterSector = typeof masterSectors.$inferSelect;

// Scoring band for manual review rubrics
export type ScoringBand = {
  score: number;
  label: string;
  criteria: string;
  evidenceRequired: string;
};

// Manual review protocol for outsourced data collection
export type ManualReviewProtocol = {
  dataCollection: {
    targetPages: string[];
    navigationSteps: string[];
    evidenceArtifacts: string[];
    dataPoints: string[];
  };
  scoring: {
    scale: string;
    bands: ScoringBand[];
  };
  flags?: {
    requiresLogin?: boolean;
    requiresCheckout?: boolean;
    geoRequirements?: string;
  };
};

// Scoring guidelines for the feature
export type ScoringGuidelines = {
  maxScore: number;
  scoringScale: string;
  fullPointsCriteria: string;
  partialPointsCriteria: string;
  zeroPointsCriteria: string;
  bands: ScoringBand[];
  exampleEvidence: string;
};

// Master Features - The 522 audit features/checks
export const masterFeatures = pgTable("master_features", {
  id: serial("id").primaryKey(),
  featureId: text("feature_id").notNull().unique(),
  sectorId: integer("sector_id").notNull(),
  name: text("name").notNull(),
  definition: text("definition"),
  whyItMatters: text("why_it_matters"),
  typicalBenchmark: jsonb("typical_benchmark").$type<Record<string, string>>(),
  expectedImpact: jsonb("expected_impact").$type<Record<string, string>>(),
  bestTools: jsonb("best_tools").$type<string[]>(),
  detectionMethod: jsonb("detection_method").$type<{
    type: string;
    check?: string;
    selectors?: string[];
    technologies?: string[];
    indicators?: string[];
  }>(),
  tier: text("tier").$type<FeatureTier>().default("T1-AUTO"),
  maxScore: integer("max_score").default(10),
  weight: text("weight").$type<FeatureWeight>().default("medium"),
  requiresHumanReview: integer("requires_human_review").default(0),
  evidenceRequired: integer("evidence_required").default(1),
  screenshotRequired: integer("screenshot_required").default(0),
  scoringGuidelines: jsonb("scoring_guidelines").$type<ScoringGuidelines>(),
  manualReviewProtocol: jsonb("manual_review_protocol").$type<ManualReviewProtocol>(),
  isActive: integer("is_active").default(1),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertMasterFeatureSchema = createInsertSchema(masterFeatures).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMasterFeature = z.infer<typeof insertMasterFeatureSchema>;
export type MasterFeature = typeof masterFeatures.$inferSelect;

// Detection Issue Status enum for the issue queue pipeline
export const detectionIssueStatusEnum = z.enum([
  "flagged",        // User flagged as not working
  "confirmed",      // Confirmed as a real detection issue
  "fix_pending",    // Being worked on by developer
  "fixed",          // Detection logic updated
  "retest",         // Ready for re-testing
  "resolved",       // Issue resolved and verified
  "wont_fix"        // Not fixable or by design
]);
export type DetectionIssueStatus = z.infer<typeof detectionIssueStatusEnum>;

// Detection Issues - Track flagged findings that need detection fixes
export const detectionIssues = pgTable("detection_issues", {
  id: serial("id").primaryKey(),
  findingId: integer("finding_id"),
  featureId: text("feature_id").notNull(),
  auditId: integer("audit_id"),
  targetUrl: text("target_url"),
  issueType: text("issue_type").$type<"false_positive" | "false_negative" | "no_data" | "inaccurate" | "timeout" | "other">().notNull(),
  status: text("status").$type<DetectionIssueStatus>().default("flagged").notNull(),
  description: text("description").notNull(),
  expectedResult: text("expected_result"),
  actualResult: text("actual_result"),
  evidenceUrl: text("evidence_url"),
  priority: text("priority").$type<"low" | "medium" | "high" | "critical">().default("medium"),
  assignedTo: text("assigned_to"),
  fixNotes: text("fix_notes"),
  resolvedAt: timestamp("resolved_at"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDetectionIssueSchema = createInsertSchema(detectionIssues).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  resolvedAt: true,
});

export type InsertDetectionIssue = z.infer<typeof insertDetectionIssueSchema>;
export type DetectionIssue = typeof detectionIssues.$inferSelect;

// =============================================================================
// TEST VALIDATION SYSTEM - Validate all 522 tests work correctly
// =============================================================================

// Validation run status
export const validationRunStatusEnum = z.enum([
  "pending",      // Queued but not started
  "running",      // Currently executing
  "completed",    // Finished successfully
  "failed",       // Run failed with error
  "cancelled"     // User cancelled
]);
export type ValidationRunStatus = z.infer<typeof validationRunStatusEnum>;

// Execution status for individual test results
export const executionStatusEnum = z.enum([
  "pending",      // Not yet run
  "running",      // Currently executing
  "success",      // Test executed without errors
  "error",        // Test threw an exception
  "timeout",      // Test timed out
  "skipped"       // Test was skipped
]);
export type ExecutionStatus = z.infer<typeof executionStatusEnum>;

// Result status - whether we got a meaningful result
export const resultStatusEnum = z.enum([
  "pending",      // Not yet determined
  "found",        // Result found (pass or fail)
  "not_found",    // Could not determine result
  "blocked",      // Access blocked (bot detection, etc)
  "error"         // Error during result determination
]);
export type ResultStatus = z.infer<typeof resultStatusEnum>;

// Evidence status - whether evidence was captured
export const evidenceStatusEnum = z.enum([
  "pending",      // Not yet captured
  "captured",     // Screenshot and/or data captured
  "partial",      // Some evidence missing
  "missing",      // No evidence captured
  "not_required"  // Evidence not required for this test
]);
export type EvidenceStatus = z.infer<typeof evidenceStatusEnum>;

// Accuracy flag for tracking validated tests
export const accuracyFlagEnum = z.enum([
  "unknown",      // Not yet validated
  "validated",    // Confirmed working correctly
  "needs_fix",    // Test needs refinement
  "investigating" // Under investigation
]);
export type AccuracyFlag = z.infer<typeof accuracyFlagEnum>;

// Validation Runs - Track batch validation test runs
export const validationRuns = pgTable("validation_runs", {
  id: serial("id").primaryKey(),
  targetUrl: text("target_url").notNull(),
  mode: text("mode").$type<"quick" | "standard" | "thorough">().default("standard"),
  status: text("status").$type<ValidationRunStatus>().default("pending").notNull(),
  triggeredBy: text("triggered_by"),
  totalFeatures: integer("total_features").default(0),
  featuresCompleted: integer("features_completed").default(0),
  featuresSuccessful: integer("features_successful").default(0),
  featuresFailed: integer("features_failed").default(0),
  featuresWithEvidence: integer("features_with_evidence").default(0),
  validatedCount: integer("validated_count").default(0),
  coveragePercent: integer("coverage_percent").default(0),
  errorMessage: text("error_message"),
  sectorFilter: jsonb("sector_filter").$type<string[]>(),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertValidationRunSchema = createInsertSchema(validationRuns).omit({
  id: true,
  createdAt: true,
});

export type InsertValidationRun = z.infer<typeof insertValidationRunSchema>;
export type ValidationRun = typeof validationRuns.$inferSelect;

// Validation Run Results - Individual test results in a validation run
export const validationRunResults = pgTable("validation_run_results", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull(),
  featureId: text("feature_id").notNull(),
  featureName: text("feature_name"),
  sectorId: integer("sector_id"),
  sectorName: text("sector_name"),
  tier: text("tier").$type<FeatureTier>(),
  executionStatus: text("execution_status").$type<ExecutionStatus>().default("pending").notNull(),
  resultStatus: text("result_status").$type<ResultStatus>().default("pending").notNull(),
  evidenceStatus: text("evidence_status").$type<EvidenceStatus>().default("pending").notNull(),
  testPassed: integer("test_passed"),
  score: integer("score"),
  maxScore: integer("max_score"),
  screenshotPath: text("screenshot_path"),
  evidenceData: jsonb("evidence_data").$type<Record<string, any>>(),
  errorMessage: text("error_message"),
  errorStack: text("error_stack"),
  executionTimeMs: integer("execution_time_ms"),
  accuracyFlag: text("accuracy_flag").$type<AccuracyFlag>().default("unknown").notNull(),
  iterationCount: integer("iteration_count").default(0),
  lastTestedAt: timestamp("last_tested_at"),
  refinementNotes: text("refinement_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertValidationRunResultSchema = createInsertSchema(validationRunResults).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertValidationRunResult = z.infer<typeof insertValidationRunResultSchema>;
export type ValidationRunResult = typeof validationRunResults.$inferSelect;

// Test Refinements - Track changes made to fix tests
export const testRefinements = pgTable("test_refinements", {
  id: serial("id").primaryKey(),
  featureId: text("feature_id").notNull(),
  validationResultId: integer("validation_result_id"),
  refinementType: text("refinement_type").$type<"selector" | "timing" | "logic" | "threshold" | "other">().notNull(),
  beforeValue: text("before_value"),
  afterValue: text("after_value"),
  hypothesis: text("hypothesis"),
  result: text("result").$type<"success" | "failure" | "partial" | "pending">().default("pending"),
  notes: text("notes"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTestRefinementSchema = createInsertSchema(testRefinements).omit({
  id: true,
  createdAt: true,
});

export type InsertTestRefinement = z.infer<typeof insertTestRefinementSchema>;
export type TestRefinement = typeof testRefinements.$inferSelect;
