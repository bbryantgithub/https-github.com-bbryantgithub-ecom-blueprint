import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, timestamp, integer, bigint, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User roles - admin, client, auditor (for sector review)
export const userRoleEnum = z.enum(["admin", "client", "auditor"]);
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

// Reviewer profiles - extended info for auditors who do manual reviews
export const reviewers = pgTable("reviewers", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  displayName: text("display_name").notNull(),
  email: text("email"),
  location: text("location"),
  ratePerItem: integer("rate_per_item").default(0), // Rate in cents (e.g., 50 = R0.50 per item)
  isActive: integer("is_active").default(1).notNull(),
  totalItemsReviewed: integer("total_items_reviewed").default(0),
  totalEarnings: integer("total_earnings").default(0), // In cents
  lastActiveAt: timestamp("last_active_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertReviewerSchema = createInsertSchema(reviewers).omit({
  id: true,
  totalItemsReviewed: true,
  totalEarnings: true,
  lastActiveAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertReviewer = z.infer<typeof insertReviewerSchema>;
export type Reviewer = typeof reviewers.$inferSelect;

// Reviewer work logs - track each completed review for payment
// Note: auditId and findingId are integers but not FK constrained to avoid circular deps
export const reviewerWorkLogs = pgTable("reviewer_work_logs", {
  id: serial("id").primaryKey(),
  reviewerId: integer("reviewer_id").references(() => reviewers.id).notNull(),
  auditId: integer("audit_id"),
  findingId: integer("finding_id"),
  clientId: integer("client_id"),
  clientName: text("client_name"),
  featureId: text("feature_id"),
  featureName: text("feature_name"),
  sectorName: text("sector_name"),
  actionType: text("action_type").$type<"review" | "annotate" | "score" | "approve" | "reject">().notNull(),
  rateApplied: integer("rate_applied").default(0), // Rate at time of work in cents
  completedAt: timestamp("completed_at").defaultNow().notNull(),
  paymentStatus: text("payment_status").$type<"pending" | "paid" | "cancelled">().default("pending"),
  paymentDate: timestamp("payment_date"),
  paymentBatchId: text("payment_batch_id"),
});

export const insertReviewerWorkLogSchema = createInsertSchema(reviewerWorkLogs).omit({
  id: true,
  completedAt: true,
  paymentStatus: true,
  paymentDate: true,
  paymentBatchId: true,
});

export type InsertReviewerWorkLog = z.infer<typeof insertReviewerWorkLogSchema>;
export type ReviewerWorkLog = typeof reviewerWorkLogs.$inferSelect;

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

// Client Shopify Store Connections - OAuth tokens and store data
export const clientShopifyStores = pgTable("client_shopify_stores", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").references(() => clients.id).notNull(),
  shopDomain: text("shop_domain").notNull(), // e.g., "store-name.myshopify.com"
  accessToken: text("access_token"), // Encrypted Shopify access token
  scopes: text("scopes"), // Granted OAuth scopes
  shopName: text("shop_name"),
  shopEmail: text("shop_email"),
  shopOwner: text("shop_owner"),
  shopPlan: text("shop_plan"), // e.g., "shopify_plus", "basic", "advanced"
  shopCurrency: text("shop_currency"),
  shopTimezone: text("shop_timezone"),
  isConnected: integer("is_connected").default(0),
  lastSyncAt: timestamp("last_sync_at"),
  tokenExpiresAt: timestamp("token_expires_at"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertClientShopifyStoreSchema = createInsertSchema(clientShopifyStores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertClientShopifyStore = z.infer<typeof insertClientShopifyStoreSchema>;
export type ClientShopifyStore = typeof clientShopifyStores.$inferSelect;

// Client GA4 Property Connections - Analytics data access
export const clientGa4Properties = pgTable("client_ga4_properties", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").references(() => clients.id).notNull(),
  propertyId: text("property_id").notNull(), // GA4 Property ID (numeric string)
  propertyName: text("property_name"),
  accountId: text("account_id"),
  accountName: text("account_name"),
  serviceAccountEmail: text("service_account_email"), // Service account used for access
  serviceAccountKeyId: text("service_account_key_id"), // Reference to stored credentials
  timezone: text("timezone"),
  currency: text("currency"),
  industryCategory: text("industry_category"),
  isConnected: integer("is_connected").default(0),
  lastSyncAt: timestamp("last_sync_at"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertClientGa4PropertySchema = createInsertSchema(clientGa4Properties).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertClientGa4Property = z.infer<typeof insertClientGa4PropertySchema>;
export type ClientGa4Property = typeof clientGa4Properties.$inferSelect;

// Google OAuth Tokens - Store OAuth tokens for GA4 access with auto-refresh
export const googleOAuthTokens = pgTable("google_oauth_tokens", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(), // Unix timestamp in milliseconds
  userId: text("user_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGoogleOAuthTokenSchema = createInsertSchema(googleOAuthTokens).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertGoogleOAuthToken = z.infer<typeof insertGoogleOAuthTokenSchema>;
export type GoogleOAuthToken = typeof googleOAuthTokens.$inferSelect;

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
  platformTier: text("platform_tier"), // e.g., "shopify_plus", "magento_commerce"
  platformVersion: text("platform_version"), // e.g., "2.4.6"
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
  previousAuditId: integer("previous_audit_id"),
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
  integrationSource: text("integration_source"),
  screenshotPath: text("screenshot_path"),
  recommendation: text("recommendation"),
  detectedTools: jsonb("detected_tools").$type<string[]>(),
  autoStatus: text("auto_status").$type<AutoStatus>().default("pending"),
  manualStatus: text("manual_status").$type<FindingStatus>().default("pending"),
  requiresHuman: integer("requires_human").default(0),
  // Priority matrix fields
  timeToImplement: text("time_to_implement").$type<"days" | "weeks" | "months">().default("weeks"),
  timeEstimateHours: integer("time_estimate_hours"), // Specific hours estimate for roadmap
  cost: text("cost").$type<"low" | "medium" | "high">().default("medium"),
  costEstimateZar: integer("cost_estimate_zar"), // Specific cost in ZAR for client quote
  priorityScore: integer("priority_score").default(5),
  priorityCategory: text("priority_category").$type<"quick_win" | "should_do" | "strategic" | "backlog">().default("should_do"),
  // AI confidence for automated detection (0-100)
  aiConfidenceScore: integer("ai_confidence_score"), // How confident the AI is in this detection
  aiConfidenceReason: text("ai_confidence_reason"), // Why confidence is high/low
  // Fix instructions for client roadmap
  howToFix: text("how_to_fix"), // Detailed instructions on how to fix this issue
  fixCategory: text("fix_category").$type<"dev_only" | "cms_config" | "design_ux" | "content" | "external_tool" | "strategy">(),
  reviewerNotes: text("reviewer_notes"),
  reviewedBy: varchar("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  reviewerId: integer("reviewer_id"), // References reviewers.id for payment tracking
  reviewerName: text("reviewer_name"), // Denormalized for easy display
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

// =============================================================================
// SECTOR OWNERSHIP & SIGN-OFF SYSTEM
// =============================================================================

// Sector Assignment - Maps sectors to owners
export const sectorAssignments = pgTable("sector_assignments", {
  id: serial("id").primaryKey(),
  sectorId: integer("sector_id").notNull(),
  userId: varchar("user_id").references(() => users.id), // References users.id
  permission: text("permission").$type<SectorPermission>().default("owner"),
  isActive: integer("is_active").default(1),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  assignedBy: varchar("assigned_by").references(() => users.id),
});

export const insertSectorAssignmentSchema = createInsertSchema(sectorAssignments).omit({
  id: true,
});

export type InsertSectorAssignment = z.infer<typeof insertSectorAssignmentSchema>;
export type SectorAssignment = typeof sectorAssignments.$inferSelect;

// Sign-off workflow status
export const signOffStatusEnum = z.enum([
  "draft",          // Initial state, work in progress
  "in_progress",    // Owner actively reviewing
  "submitted",      // Owner submitted for QA review
  "qa_review",      // QA team reviewing
  "qa_failed",      // QA found issues, returned to owner
  "signed_off",     // Approved and complete
  "returned"        // Returned with issues
]);
export type SignOffStatus = z.infer<typeof signOffStatusEnum>;

// Sector Sign-offs - Track sign-off status per sector per audit
export const sectorSignoffs = pgTable("sector_signoffs", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull(),
  sectorId: integer("sector_id").notNull(),
  ownerId: text("owner_id").notNull(),
  status: text("status").$type<SignOffStatus>().default("draft").notNull(),
  evidenceCoverage: integer("evidence_coverage").default(0), // Percentage 0-100
  passRateShopify: integer("pass_rate_shopify"), // Platform-specific pass rates
  passRateMagento: integer("pass_rate_magento"),
  passRateWoocommerce: integer("pass_rate_woocommerce"),
  passRateBigcommerce: integer("pass_rate_bigcommerce"),
  passRateCustom: integer("pass_rate_custom"),
  openIssueCount: integer("open_issue_count").default(0),
  reviewNotes: text("review_notes"),
  qaReviewerId: text("qa_reviewer_id"),
  qaReviewNotes: text("qa_review_notes"),
  submittedAt: timestamp("submitted_at"),
  signedOffAt: timestamp("signed_off_at"),
  returnedAt: timestamp("returned_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSectorSignoffSchema = createInsertSchema(sectorSignoffs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSectorSignoff = z.infer<typeof insertSectorSignoffSchema>;
export type SectorSignoff = typeof sectorSignoffs.$inferSelect;

// Feature Platform Scores - Track pass/fail per feature per platform
export const featurePlatformScores = pgTable("feature_platform_scores", {
  id: serial("id").primaryKey(),
  featureId: text("feature_id").notNull(),
  platform: text("platform").notNull(), // shopify, magento, woocommerce, bigcommerce, custom
  testsRun: integer("tests_run").default(0),
  testsPassed: integer("tests_passed").default(0),
  passRate: integer("pass_rate").default(0), // Percentage 0-100
  lastTestedAt: timestamp("last_tested_at"),
  lastValidationRunId: integer("last_validation_run_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertFeaturePlatformScoreSchema = createInsertSchema(featurePlatformScores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFeaturePlatformScore = z.infer<typeof insertFeaturePlatformScoreSchema>;
export type FeaturePlatformScore = typeof featurePlatformScores.$inferSelect;

// Feature Validation Review Status
export const featureValidationStatusEnum = z.enum([
  "pending",
  "accurate",
  "inaccurate",
  "error",
  "no_data",
  "wrong_data",
  "wrong_element",
  "needs_refinement"
]);
export type FeatureValidationStatus = z.infer<typeof featureValidationStatusEnum>;

// Feature Validation Reviews - Track review status per feature
export const featureValidationReviews = pgTable("feature_validation_reviews", {
  id: serial("id").primaryKey(),
  featureId: text("feature_id").notNull(),
  sectorId: integer("sector_id").notNull(),
  validationRunId: integer("validation_run_id"),
  reviewerId: text("reviewer_id"),
  status: text("status").$type<FeatureValidationStatus>().default("pending").notNull(),
  notes: text("notes"),
  evidenceFlags: jsonb("evidence_flags"),
  linkedIssueId: integer("linked_issue_id"),
  isLocked: integer("is_locked").default(0).notNull(),
  lockedAt: timestamp("locked_at"),
  lockedBy: text("locked_by"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertFeatureValidationReviewSchema = createInsertSchema(featureValidationReviews).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFeatureValidationReview = z.infer<typeof insertFeatureValidationReviewSchema>;
export type FeatureValidationReview = typeof featureValidationReviews.$inferSelect;

// Feature Review History - Track changes to feature validation reviews
export const featureReviewHistory = pgTable("feature_review_history", {
  id: serial("id").primaryKey(),
  featureValidationId: integer("feature_validation_id").notNull(),
  actorId: text("actor_id"),
  action: text("action").notNull(),
  fromStatus: text("from_status"),
  toStatus: text("to_status"),
  payload: jsonb("payload"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFeatureReviewHistorySchema = createInsertSchema(featureReviewHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertFeatureReviewHistory = z.infer<typeof insertFeatureReviewHistorySchema>;
export type FeatureReviewHistory = typeof featureReviewHistory.$inferSelect;

export const featureVerifications = pgTable("feature_verifications", {
  id: serial("id").primaryKey(),
  featureId: text("feature_id").notNull(),
  auditId: integer("audit_id").notNull(),
  findingId: integer("finding_id").notNull(),
  targetUrl: text("target_url"),
  verifiedCorrect: integer("verified_correct").notNull().default(1),
  verifiedBy: text("verified_by"),
  verifiedAt: timestamp("verified_at").defaultNow().notNull(),
});

export type FeatureVerification = typeof featureVerifications.$inferSelect;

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
  classification: text("classification").$type<IssueClassification>(),
  pipelineStage: text("pipeline_stage").$type<IssuePipelineStage>().default("flagged"),
  status: text("status").$type<DetectionIssueStatus>().default("flagged").notNull(),
  description: text("description").notNull(),
  expectedResult: text("expected_result"),
  actualResult: text("actual_result"),
  evidenceUrl: text("evidence_url"),
  priority: text("priority").$type<"low" | "medium" | "high" | "critical">().default("medium"),
  assignedTo: text("assigned_to"),
  detectorReference: text("detector_reference"),
  fixNotes: text("fix_notes"),
  retestCount: integer("retest_count").default(0),
  lastRetestAt: timestamp("last_retest_at"),
  resolvedAt: timestamp("resolved_at"),
  createdBy: text("created_by"),
  linkedValidationReviewId: integer("linked_validation_review_id"),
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

// Platform type for test sites
export const platformTypeEnum = z.enum([
  "shopify", "magento", "woocommerce", "bigcommerce", "salesforce", 
  "prestashop", "opencart", "custom", "unknown"
]);
export type PlatformType = z.infer<typeof platformTypeEnum>;

// Platform tier/version - specific versions within each platform
export const platformTierEnum = z.enum([
  // Shopify tiers
  "shopify_basic", "shopify_shopify", "shopify_advanced", "shopify_plus",
  // Magento tiers  
  "magento_open_source", "magento_commerce", "magento_commerce_cloud",
  // WooCommerce (versions)
  "woocommerce_standard", "woocommerce_enterprise",
  // BigCommerce tiers
  "bigcommerce_standard", "bigcommerce_plus", "bigcommerce_pro", "bigcommerce_enterprise",
  // Generic
  "unknown"
]);
export type PlatformTier = z.infer<typeof platformTierEnum>;

// Test Target Sites - Multiple sites to validate detection across platforms
export const testTargetSites = pgTable("test_target_sites", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  platform: text("platform").$type<PlatformType>().default("unknown").notNull(),
  platformTier: text("platform_tier").$type<PlatformTier>().default("unknown"),
  platformVersion: text("platform_version"), // e.g., "2.4.6" for Magento
  region: text("region").default("ZA"),
  requiresAuth: integer("requires_auth").default(0),
  authNotes: text("auth_notes"),
  isActive: integer("is_active").default(1),
  lastTestedAt: timestamp("last_tested_at"),
  lastPassRate: integer("last_pass_rate"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTestTargetSiteSchema = createInsertSchema(testTargetSites).omit({
  id: true,
  createdAt: true,
});

export type InsertTestTargetSite = z.infer<typeof insertTestTargetSiteSchema>;
export type TestTargetSite = typeof testTargetSites.$inferSelect;

// Validation Runs - Track batch validation test runs
export const validationRuns = pgTable("validation_runs", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id"),
  targetUrl: text("target_url").notNull(),
  platform: text("platform").$type<PlatformType>(),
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
  siteId: integer("site_id"),
  siteName: text("site_name"),
  platform: text("platform"),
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

// =============================================================================
// SECTOR SIGN-OFF WIZARD SYSTEM
// =============================================================================

// Sector assignment permissions
export const sectorPermissionEnum = z.enum(["owner", "reviewer", "observer"]);
export type SectorPermission = z.infer<typeof sectorPermissionEnum>;

// Bug classification for detection issues
export const issueClassificationEnum = z.enum([
  "selector_issue",   // Wrong CSS/XPath selector
  "pattern_issue",    // Regex or string pattern incorrect
  "timing_issue",     // Element loads async, detector runs too early
  "anti_bot",         // Site blocks automated detection
  "logic_error",      // Detection logic fundamentally flawed
  "missing_fallback", // Primary method fails, no backup
  "scope_wrong"       // Checking wrong page/section
]);
export type IssueClassification = z.infer<typeof issueClassificationEnum>;

// Extended issue pipeline stages
export const issuePipelineStageEnum = z.enum([
  "flagged",          // User flagged as not working
  "assigned",         // Assigned to developer
  "in_progress",      // Developer working on fix
  "fix_implemented",  // Fix code written
  "pending_retest",   // Ready for re-testing
  "retesting",        // Re-test in progress
  "verified",         // Fix verified working
  "closed",           // Issue resolved
  "wont_fix",         // Not fixable or by design
  "duplicate",        // Duplicate of another issue
  "by_design"         // Working as intended
]);
export type IssuePipelineStage = z.infer<typeof issuePipelineStageEnum>;


// Detection Issue Events - Track issue lifecycle transitions
export const detectionIssueEvents = pgTable("detection_issue_events", {
  id: serial("id").primaryKey(),
  issueId: integer("issue_id").notNull().references(() => detectionIssues.id),
  actorId: varchar("actor_id").references(() => users.id),
  fromStage: text("from_stage").$type<IssuePipelineStage>(),
  toStage: text("to_stage").$type<IssuePipelineStage>().notNull(),
  notes: text("notes"),
  retestRunId: integer("retest_run_id"),
  retestResult: text("retest_result").$type<"pass" | "fail" | "error">(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDetectionIssueEventSchema = createInsertSchema(detectionIssueEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertDetectionIssueEvent = z.infer<typeof insertDetectionIssueEventSchema>;
export type DetectionIssueEvent = typeof detectionIssueEvents.$inferSelect;

// =============================================================================
// SECTOR VALIDATION SESSIONS - Bradley's manual review workflow
// =============================================================================

// Validation session status
export const validationSessionStatusEnum = z.enum([
  "not_started",   // Session not yet begun
  "in_progress",   // Currently reviewing
  "paused",        // Paused for later
  "completed",     // All features reviewed
  "signed_off"     // Final sign-off complete
]);
export type ValidationSessionStatus = z.infer<typeof validationSessionStatusEnum>;

// Sector Validation Sessions - Track Bradley's review per sector per client
export const sectorValidationSessions = pgTable("sector_validation_sessions", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull(), // Which audit this validates
  sectorId: integer("sector_id").notNull(), // Which sector
  sectorName: text("sector_name").notNull(),
  validatorId: varchar("validator_id").references(() => users.id), // Who is validating (Bradley)
  status: text("status").$type<ValidationSessionStatus>().default("not_started").notNull(),
  // Test site info for cross-platform validation
  testSiteId: integer("test_site_id"),
  platform: text("platform").$type<PlatformType>(),
  platformTier: text("platform_tier").$type<PlatformTier>(),
  // Progress tracking
  totalFeatures: integer("total_features").default(0),
  featuresReviewed: integer("features_reviewed").default(0),
  featuresValidated: integer("features_validated").default(0), // Confirmed working
  featuresFlagged: integer("features_flagged").default(0), // Needs test fix
  featuresNeedsManual: integer("features_needs_manual").default(0), // Requires human review in production
  // Scoring validation
  weightingValidated: integer("weighting_validated").default(0), // 0 or 1
  scoringValidated: integer("scoring_validated").default(0), // 0 or 1
  // Overall sector metrics
  averageAiConfidence: integer("average_ai_confidence"), // Average confidence across sector
  automatedCoverage: integer("automated_coverage"), // % of features that can be automated
  manualRequired: integer("manual_required"), // % that needs human review
  // Review notes
  validationNotes: text("validation_notes"),
  issuesFound: text("issues_found"),
  improvementSuggestions: text("improvement_suggestions"),
  // Sign-off
  signedOffAt: timestamp("signed_off_at"),
  signedOffBy: varchar("signed_off_by"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSectorValidationSessionSchema = createInsertSchema(sectorValidationSessions).omit({
  id: true,
  createdAt: true,
});

export type InsertSectorValidationSession = z.infer<typeof insertSectorValidationSessionSchema>;
export type SectorValidationSession = typeof sectorValidationSessions.$inferSelect;

// =============================================================================
// CLIENT AUDIT REPORT - Roadmap items for client-facing output
// =============================================================================

// Roadmap item for client presentation
export const auditRoadmapItems = pgTable("audit_roadmap_items", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull(),
  findingId: integer("finding_id"), // Link to specific finding
  sectorId: integer("sector_id").notNull(),
  sectorName: text("sector_name").notNull(),
  // What needs fixing
  title: text("title").notNull(),
  description: text("description").notNull(),
  currentState: text("current_state"), // What we found
  desiredState: text("desired_state"), // What good looks like
  // How to fix
  howToFix: text("how_to_fix").notNull(), // Step-by-step instructions
  fixCategory: text("fix_category").$type<"dev_only" | "cms_config" | "design_ux" | "content" | "external_tool" | "strategy">().notNull(),
  toolsNeeded: jsonb("tools_needed").$type<string[]>(), // Recommended tools
  // How long
  timeEstimateHours: integer("time_estimate_hours").notNull(),
  timeCategory: text("time_category").$type<"quick_win" | "short_term" | "medium_term" | "long_term">().notNull(),
  // How much (in ZAR)
  costEstimateZar: integer("cost_estimate_zar").notNull(),
  costCategory: text("cost_category").$type<"minimal" | "low" | "medium" | "high" | "enterprise">().notNull(),
  // Priority
  impactScore: integer("impact_score").default(5), // 1-10
  effortScore: integer("effort_score").default(5), // 1-10
  priorityRank: integer("priority_rank"), // Order in roadmap
  // Phase
  implementationPhase: integer("implementation_phase").default(1), // Week 1-6
  // Status
  clientApproved: integer("client_approved").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAuditRoadmapItemSchema = createInsertSchema(auditRoadmapItems).omit({
  id: true,
  createdAt: true,
});

export type InsertAuditRoadmapItem = z.infer<typeof insertAuditRoadmapItemSchema>;
export type AuditRoadmapItem = typeof auditRoadmapItems.$inferSelect;

// =============================================================================
// CODE SCANNER - Platform detection and tech stack analysis
// =============================================================================

export const codeScanStatusEnum = z.enum(["pending", "running", "completed", "failed"]);
export type CodeScanStatus = z.infer<typeof codeScanStatusEnum>;

export const codeScans = pgTable("code_scans", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id"),
  url: text("url").notNull(),
  status: text("status").$type<CodeScanStatus>().default("pending").notNull(),
  // Platform detection
  platform: text("platform"), // shopify, woocommerce, magento, bigcommerce, custom
  platformConfidence: integer("platform_confidence"), // 0-100
  platformVersion: text("platform_version"),
  platformTier: text("platform_tier"), // basic, plus, enterprise, etc.
  // Theme info
  themeName: text("theme_name"),
  themeIsCustom: integer("theme_is_custom").default(0),
  themeFramework: text("theme_framework"), // liquid, php, react, etc.
  // Full results as JSON
  techStack: jsonb("tech_stack").$type<Array<{name: string; category: string; version?: string}>>(),
  appsDetected: jsonb("apps_detected").$type<Array<{name: string; type: string; isCustom: boolean}>>(),
  codeIssues: jsonb("code_issues").$type<Array<{severity: string; category: string; title: string; description: string; recommendation: string}>>(),
  rawData: jsonb("raw_data").$type<Record<string, any>>(),
  // Summary metrics
  healthScore: integer("health_score"), // 0-100
  totalIssues: integer("total_issues").default(0),
  criticalIssues: integer("critical_issues").default(0),
  highIssues: integer("high_issues").default(0),
  // Timestamps
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCodeScanSchema = createInsertSchema(codeScans).omit({
  id: true,
  startedAt: true,
  completedAt: true,
  createdAt: true,
});

export type InsertCodeScan = z.infer<typeof insertCodeScanSchema>;
export type CodeScan = typeof codeScans.$inferSelect;

// =============================================================================
// CLIENT CODE REPOSITORIES - GitHub/GitLab integration for code review
// =============================================================================

export const repoProviderEnum = z.enum(["github", "gitlab", "bitbucket", "manual"]);
export type RepoProvider = z.infer<typeof repoProviderEnum>;

export const clientCodeRepos = pgTable("client_code_repos", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  auditId: integer("audit_id"), // Link to specific audit
  provider: text("provider").$type<RepoProvider>().default("github").notNull(),
  repoUrl: text("repo_url"), // Full repo URL
  repoOwner: text("repo_owner"), // e.g., "mycompany"
  repoName: text("repo_name"), // e.g., "shopify-theme"
  branch: text("branch").default("main"),
  accessToken: text("access_token"), // Encrypted token for private repos
  lastSyncAt: timestamp("last_sync_at"),
  lastCommitHash: text("last_commit_hash"),
  isActive: integer("is_active").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertClientCodeRepoSchema = createInsertSchema(clientCodeRepos).omit({
  id: true,
  lastSyncAt: true,
  lastCommitHash: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertClientCodeRepo = z.infer<typeof insertClientCodeRepoSchema>;
export type ClientCodeRepo = typeof clientCodeRepos.$inferSelect;

// =============================================================================
// CLIENT CODE UPLOADS - ZIP file uploads for code review
// =============================================================================

export const uploadStatusEnum = z.enum(["pending", "extracting", "analyzing", "completed", "failed"]);
export type UploadStatus = z.infer<typeof uploadStatusEnum>;

export const clientCodeUploads = pgTable("client_code_uploads", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  auditId: integer("audit_id"), // Link to specific audit
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size"), // In bytes
  fileHash: text("file_hash"), // SHA256 for dedup
  storagePath: text("storage_path"), // Path in object storage
  extractedPath: text("extracted_path"), // Where files were extracted
  status: text("status").$type<UploadStatus>().default("pending").notNull(),
  fileCount: integer("file_count").default(0),
  totalLines: integer("total_lines").default(0),
  // Metadata about uploaded code
  codeType: text("code_type"), // theme, plugin, full-site, etc.
  platform: text("platform"), // shopify, woocommerce, magento, etc.
  uploadedBy: varchar("uploaded_by"), // User ID
  notes: text("notes"),
  errorMessage: text("error_message"),
  analyzedAt: timestamp("analyzed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertClientCodeUploadSchema = createInsertSchema(clientCodeUploads).omit({
  id: true,
  extractedPath: true,
  status: true,
  fileCount: true,
  totalLines: true,
  errorMessage: true,
  analyzedAt: true,
  createdAt: true,
});

export type InsertClientCodeUpload = z.infer<typeof insertClientCodeUploadSchema>;
export type ClientCodeUpload = typeof clientCodeUploads.$inferSelect;

// =============================================================================
// CODE REVIEW FINDINGS - Issues found during code analysis
// =============================================================================

export const codeIssueSeverityEnum = z.enum(["critical", "high", "medium", "low", "info"]);
export type CodeIssueSeverity = z.infer<typeof codeIssueSeverityEnum>;

export const codeIssueCategoryEnum = z.enum([
  "security", "performance", "accessibility", "seo", 
  "maintainability", "best_practice", "deprecated", "error_handling"
]);
export type CodeIssueCategory = z.infer<typeof codeIssueCategoryEnum>;

export const codeReviewFindings = pgTable("code_review_findings", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  auditId: integer("audit_id"),
  repoId: integer("repo_id"), // Reference to clientCodeRepos
  uploadId: integer("upload_id"), // Reference to clientCodeUploads
  // File info
  filePath: text("file_path").notNull(),
  lineStart: integer("line_start"),
  lineEnd: integer("line_end"),
  codeSnippet: text("code_snippet"), // Affected code
  // Issue details
  severity: text("severity").$type<CodeIssueSeverity>().notNull(),
  category: text("category").$type<CodeIssueCategory>().notNull(),
  ruleId: text("rule_id"), // e.g., "SEC-001", "PERF-023"
  title: text("title").notNull(),
  description: text("description").notNull(),
  recommendation: text("recommendation"),
  fixExample: text("fix_example"), // Suggested code fix
  // Scoring
  impactScore: integer("impact_score").default(0), // 0-10
  effortScore: integer("effort_score").default(0), // 0-10 (effort to fix)
  // Review status
  status: text("status").$type<"open" | "acknowledged" | "fixed" | "wont_fix" | "false_positive">().default("open"),
  reviewedBy: varchar("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCodeReviewFindingSchema = createInsertSchema(codeReviewFindings).omit({
  id: true,
  status: true,
  reviewedBy: true,
  reviewedAt: true,
  reviewNotes: true,
  createdAt: true,
});

export type InsertCodeReviewFinding = z.infer<typeof insertCodeReviewFindingSchema>;
export type CodeReviewFinding = typeof codeReviewFindings.$inferSelect;

// =============================================================================
// CODE QUALITY SCORES - Aggregated scores per file/directory
// =============================================================================

export const codeQualityScores = pgTable("code_quality_scores", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  auditId: integer("audit_id"),
  repoId: integer("repo_id"),
  uploadId: integer("upload_id"),
  // Scope
  scopeType: text("scope_type").$type<"file" | "directory" | "overall">().notNull(),
  scopePath: text("scope_path"), // File or directory path, null for overall
  // Scores (0-100)
  securityScore: integer("security_score").default(100),
  performanceScore: integer("performance_score").default(100),
  accessibilityScore: integer("accessibility_score").default(100),
  maintainabilityScore: integer("maintainability_score").default(100),
  bestPracticesScore: integer("best_practices_score").default(100),
  overallScore: integer("overall_score").default(100),
  // Metrics
  totalIssues: integer("total_issues").default(0),
  criticalCount: integer("critical_count").default(0),
  highCount: integer("high_count").default(0),
  mediumCount: integer("medium_count").default(0),
  lowCount: integer("low_count").default(0),
  linesOfCode: integer("lines_of_code").default(0),
  complexity: integer("complexity").default(0), // Cyclomatic complexity
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCodeQualityScoreSchema = createInsertSchema(codeQualityScores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCodeQualityScore = z.infer<typeof insertCodeQualityScoreSchema>;
export type CodeQualityScore = typeof codeQualityScores.$inferSelect;

// Chatbot conversations for audit support
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  clientId: integer("client_id").references(() => clients.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // 'user' or 'assistant'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").$type<"sales_deck" | "marketing_brief" | "brand_guidelines" | "strategy" | "other">().notNull(),
  content: text("content").notNull(),
  version: integer("version").default(1),
  createdBy: text("created_by"),
  updatedBy: text("updated_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

// =============================================================================
// SECTOR AGENT BRAIN - AI INSIGHTS PER SECTOR
// =============================================================================

export const sectorAgentInsights = pgTable("sector_agent_insights", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull(),
  sectorName: text("sector_name").notNull(),
  sectorScore: integer("sector_score"),
  totalFeatures: integer("total_features").default(0),
  passedFeatures: integer("passed_features").default(0),
  failedFeatures: integer("failed_features").default(0),
  strengths: jsonb("strengths").$type<string[]>().default([]),
  weaknesses: jsonb("weaknesses").$type<string[]>().default([]),
  aovInsights: jsonb("aov_insights").$type<SectorInsight[]>().default([]),
  croInsights: jsonb("cro_insights").$type<SectorInsight[]>().default([]),
  revenueInsights: jsonb("revenue_insights").$type<SectorInsight[]>().default([]),
  trafficInsights: jsonb("traffic_insights").$type<SectorInsight[]>().default([]),
  crossSectorLinks: jsonb("cross_sector_links").$type<CrossSectorLink[]>().default([]),
  executiveSummary: text("executive_summary"),
  priorityActions: jsonb("priority_actions").$type<PriorityAction[]>().default([]),
  aiProvider: text("ai_provider"),
  tokensUsed: integer("tokens_used").default(0),
  costUsd: text("cost_usd").default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type SectorInsight = {
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  estimatedLift: string;
  relatedFeatures: string[];
  implementation: string;
};

export type CrossSectorLink = {
  targetSector: string;
  relationship: string;
  combinedOpportunity: string;
  impactArea: "aov" | "cro" | "revenue" | "traffic";
  estimatedCombinedLift: string;
};

export type PriorityAction = {
  rank: number;
  action: string;
  sector: string;
  impactAreas: ("aov" | "cro" | "revenue" | "traffic")[];
  effort: "low" | "medium" | "high";
  expectedOutcome: string;
};

export const insertSectorAgentInsightSchema = createInsertSchema(sectorAgentInsights).omit({
  id: true,
  createdAt: true,
});

export type InsertSectorAgentInsight = z.infer<typeof insertSectorAgentInsightSchema>;
export type SectorAgentInsight = typeof sectorAgentInsights.$inferSelect;

// Cross-sector summary report for the full audit
export const auditInsightReports = pgTable("audit_insight_reports", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull(),
  overallHealthScore: integer("overall_health_score"),
  topAovOpportunities: jsonb("top_aov_opportunities").$type<PriorityAction[]>().default([]),
  topCroOpportunities: jsonb("top_cro_opportunities").$type<PriorityAction[]>().default([]),
  topRevenueOpportunities: jsonb("top_revenue_opportunities").$type<PriorityAction[]>().default([]),
  topTrafficOpportunities: jsonb("top_traffic_opportunities").$type<PriorityAction[]>().default([]),
  crossSectorSynergies: jsonb("cross_sector_synergies").$type<CrossSectorLink[]>().default([]),
  executiveBrief: text("executive_brief"),
  sectorsAnalyzed: integer("sectors_analyzed").default(0),
  totalTokensUsed: integer("total_tokens_used").default(0),
  totalCostUsd: text("total_cost_usd").default("0"),
  status: text("status").$type<"pending" | "running" | "completed" | "failed">().default("pending"),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAuditInsightReportSchema = createInsertSchema(auditInsightReports).omit({
  id: true,
  createdAt: true,
});

export type InsertAuditInsightReport = z.infer<typeof insertAuditInsightReportSchema>;
export type AuditInsightReport = typeof auditInsightReports.$inferSelect;

// =============================================================================
// API USAGE / BILLING TRACKING
// =============================================================================

export const apiUsageLogs = pgTable("api_usage_logs", {
  id: serial("id").primaryKey(),
  integration: text("integration").notNull(),
  endpoint: text("endpoint").notNull(),
  model: text("model"),
  inputTokens: integer("input_tokens").default(0).notNull(),
  outputTokens: integer("output_tokens").default(0).notNull(),
  totalTokens: integer("total_tokens").default(0).notNull(),
  costUsd: text("cost_usd").default("0").notNull(),
  auditId: integer("audit_id"),
  clientId: integer("client_id"),
  batchSize: integer("batch_size").default(1),
  success: integer("success").default(1).notNull(),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertApiUsageLogSchema = createInsertSchema(apiUsageLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertApiUsageLog = z.infer<typeof insertApiUsageLogSchema>;
export type ApiUsageLog = typeof apiUsageLogs.$inferSelect;

// =============================================================================
// AI AUDIT BRAIN - KNOWLEDGE & LEARNING SYSTEM
// =============================================================================

export const brainKnowledge = pgTable("brain_knowledge", {
  id: serial("id").primaryKey(),
  featureId: text("feature_id"),
  sectorName: text("sector_name"),
  knowledgeType: text("knowledge_type").$type<
    "scoring_rule" | "data_source_preference" | "correction" | "pattern" | "recommendation_template" | "integration_insight"
  >().notNull(),
  title: text("title").notNull(),
  content: jsonb("content").$type<{
    rule?: string;
    preferredSource?: string;
    reasoning?: string;
    beforeScore?: number;
    afterScore?: number;
    correction?: string;
    pattern?: string;
    priority?: "high" | "medium" | "low";
    recommendationTemplate?: string;
    integrationData?: Record<string, any>;
  }>().notNull(),
  sourceAuditId: integer("source_audit_id"),
  confidence: integer("confidence").default(50).notNull(),
  appliedCount: integer("applied_count").default(0).notNull(),
  successRate: integer("success_rate").default(100),
  isActive: integer("is_active").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertBrainKnowledgeSchema = createInsertSchema(brainKnowledge).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBrainKnowledge = z.infer<typeof insertBrainKnowledgeSchema>;
export type BrainKnowledge = typeof brainKnowledge.$inferSelect;

export const brainAuditReviews = pgTable("brain_audit_reviews", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull(),
  status: text("status").$type<"pending" | "running" | "completed" | "failed">().default("pending").notNull(),
  totalReviewed: integer("total_reviewed").default(0),
  scoresAdjusted: integer("scores_adjusted").default(0),
  recommendationsGenerated: integer("recommendations_generated").default(0),
  learningsExtracted: integer("learnings_extracted").default(0),
  dataSourceChanges: integer("data_source_changes").default(0),
  dataSourceMismatches: integer("data_source_mismatches").default(0),
  dataSourceVerification: jsonb("data_source_verification").$type<Array<{
    featureId: string;
    featureName: string;
    sector: string;
    currentSource: string;
    recommendedSource: string;
    isCorrect: boolean;
    confidence: number;
    reasoning: string;
    correctionApplied: boolean;
  }>>(),
  priorityBreakdown: jsonb("priority_breakdown").$type<{
    high: number;
    medium: number;
    low: number;
  }>(),
  executiveSummary: text("executive_summary"),
  topRecommendations: jsonb("top_recommendations").$type<Array<{
    featureId: string;
    featureName: string;
    sector: string;
    priority: "high" | "medium" | "low";
    currentScore: number;
    suggestedScore?: number;
    recommendation: string;
    implementation: string;
    estimatedImpact: string;
    bestDataSource: string;
    reasoning: string;
  }>>(),
  costUsd: text("cost_usd").default("0"),
  totalTokens: integer("total_tokens").default(0),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBrainAuditReviewSchema = createInsertSchema(brainAuditReviews).omit({
  id: true,
  createdAt: true,
});

export type InsertBrainAuditReview = z.infer<typeof insertBrainAuditReviewSchema>;
export type BrainAuditReview = typeof brainAuditReviews.$inferSelect;

export const competitiveAudits = pgTable("competitive_audits", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").references(() => clients.id),
  clientName: text("client_name").notNull(),
  targetUrl: text("target_url").notNull(),
  sourceCompany: text("source_company").notNull(),
  uploadedFilePath: text("uploaded_file_path"),
  originalFileName: text("original_file_name"),
  status: text("status").$type<"pending" | "extracting" | "scanning" | "analyzing" | "completed" | "failed">().default("pending").notNull(),
  statusMessage: text("status_message"),
  extractedClaims: jsonb("extracted_claims").$type<any[]>(),
  ourFindings: jsonb("our_findings").$type<any[]>(),
  comparisonResults: jsonb("comparison_results").$type<any[]>(),
  summary: jsonb("summary").$type<{
    totalClaims: number;
    verified: number;
    disputed: number;
    partiallyTrue: number;
    notAssessed: number;
    implementRecommended: number;
    skipRecommended: number;
    modifyRecommended: number;
    executiveSummary: string;
    overallAccuracy: number;
  }>(),
  totalClaims: integer("total_claims").default(0),
  claimsVerified: integer("claims_verified").default(0),
  claimsDisputed: integer("claims_disputed").default(0),
  claimsMissed: integer("claims_missed").default(0),
  costUsd: text("cost_usd"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const insertCompetitiveAuditSchema = createInsertSchema(competitiveAudits).omit({
  id: true,
  createdAt: true,
});

export type InsertCompetitiveAudit = z.infer<typeof insertCompetitiveAuditSchema>;
export type CompetitiveAudit = typeof competitiveAudits.$inferSelect;
