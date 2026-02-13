import { users, leads, clients, audits, auditFindings, validationProfiles, findingValidationState, validationIterations, improvementSessions, masterSectors, masterFeatures, detectionIssues, validationRuns, validationRunResults, testRefinements, sectorAssignments, sectorSignoffs, featurePlatformScores, featureValidationReviews, featureReviewHistory, detectionIssueEvents, testTargetSites, sectorValidationSessions, auditRoadmapItems, reviewers, reviewerWorkLogs, clientShopifyStores, clientGa4Properties, googleOAuthTokens, featureVerifications, documents, type User, type InsertUser, type Lead, type InsertLead, type Client, type InsertClient, type LeadStatus, type Audit, type InsertAudit, type AuditStatus, type AuditFinding, type InsertAuditFinding, type FindingStatus, type ValidationProfile, type InsertValidationProfile, type FindingValidationState, type InsertFindingValidationState, type ValidationIteration, type InsertValidationIteration, type ImprovementSession, type InsertImprovementSession, type ValidationStatus, type ScreenshotMode, type ReviewMode, type MasterSector, type InsertMasterSector, type MasterFeature, type InsertMasterFeature, type DetectionIssue, type InsertDetectionIssue, type DetectionIssueStatus, type ValidationRun, type InsertValidationRun, type ValidationRunResult, type InsertValidationRunResult, type TestRefinement, type InsertTestRefinement, type ValidationRunStatus, type ExecutionStatus, type ResultStatus, type EvidenceStatus, type AccuracyFlag, type SectorAssignment, type InsertSectorAssignment, type SectorSignoff, type InsertSectorSignoff, type SignOffStatus, type FeaturePlatformScore, type InsertFeaturePlatformScore, type FeatureValidationReview, type InsertFeatureValidationReview, type FeatureValidationStatus, type FeatureReviewHistory, type InsertFeatureReviewHistory, type DetectionIssueEvent, type InsertDetectionIssueEvent, type IssuePipelineStage, type TestTargetSite, type InsertTestTargetSite, type PlatformType, type SectorValidationSession, type Document, type InsertDocument, type InsertSectorValidationSession, type AuditRoadmapItem, type InsertAuditRoadmapItem, type Reviewer, type InsertReviewer, type ReviewerWorkLog, type InsertReviewerWorkLog, type ClientShopifyStore, type InsertClientShopifyStore, type ClientGa4Property, type InsertClientGa4Property, type GoogleOAuthToken, type InsertGoogleOAuthToken } from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc, inArray } from "drizzle-orm";

// Re-export db for direct access in routes
export { db };

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  hasAnyAdmin(): Promise<boolean>;
  
  // Lead operations
  createLead(lead: InsertLead): Promise<Lead>;
  getAllLeads(): Promise<Lead[]>;
  getLead(id: number): Promise<Lead | undefined>;
  updateLeadStatus(id: number, status: LeadStatus): Promise<Lead | undefined>;
  updateLeadNotes(id: number, notes: string): Promise<Lead | undefined>;
  
  // Client operations
  createClient(client: InsertClient): Promise<Client>;
  getAllClients(): Promise<Client[]>;
  getClient(id: number): Promise<Client | undefined>;
  getClientByUserId(userId: string): Promise<Client | undefined>;
  updateClient(id: number, data: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: number): Promise<boolean>;
  
  // Lead to Client conversion
  convertLeadToClient(leadId: number): Promise<Client | undefined>;
  
  // Audit operations
  createAudit(audit: InsertAudit): Promise<Audit>;
  getAudit(id: number): Promise<Audit | undefined>;
  getAuditsByClient(clientId: number): Promise<Audit[]>;
  getAllAudits(): Promise<Audit[]>;
  updateAudit(id: number, data: Partial<Omit<Audit, 'id' | 'createdAt'>>): Promise<Audit | undefined>;
  deleteAudit(id: number): Promise<boolean>;
  
  // Audit Findings operations
  createAuditFinding(finding: InsertAuditFinding): Promise<AuditFinding>;
  createAuditFindings(findings: InsertAuditFinding[]): Promise<AuditFinding[]>;
  getAuditFindings(auditId: number): Promise<AuditFinding[]>;
  getAuditFinding(id: number): Promise<AuditFinding | undefined>;
  updateFindingStatus(id: number, status: FindingStatus, reviewerNotes?: string, reviewedBy?: string): Promise<AuditFinding | undefined>;
  updateFindingAnnotations(id: number, data: {
    annotations?: any[];
    manualScore?: number;
    manualOverride?: number;
    overrideReason?: string;
    reviewerNotes?: string;
    manualStatus?: FindingStatus;
    reviewedBy?: string;
    reviewedAt?: Date;
    reviewerId?: number;
    reviewerName?: string;
  }): Promise<AuditFinding | undefined>;
  updateAuditFinding(id: number, data: Partial<InsertAuditFinding>): Promise<AuditFinding | undefined>;
  updateFindingFromRetest(id: number, data: {
    score?: number;
    autoStatus?: string;
    evidence?: string | null;
    screenshotPath?: string | null;
    details?: string | null;
    manualStatus?: string;
  }): Promise<AuditFinding | undefined>;
  
  // Validation Profile operations
  createValidationProfile(profile: InsertValidationProfile): Promise<ValidationProfile>;
  getValidationProfile(featureId: string): Promise<ValidationProfile | undefined>;
  getAllValidationProfiles(): Promise<ValidationProfile[]>;
  updateValidationProfile(id: number, data: Partial<InsertValidationProfile>): Promise<ValidationProfile | undefined>;
  
  // Finding Validation State operations
  createFindingValidationState(state: InsertFindingValidationState): Promise<FindingValidationState>;
  getFindingValidationState(findingId: number): Promise<FindingValidationState | undefined>;
  updateFindingValidationState(id: number, data: Partial<InsertFindingValidationState>): Promise<FindingValidationState | undefined>;
  
  // Validation Iteration operations
  createValidationIteration(iteration: InsertValidationIteration): Promise<ValidationIteration>;
  getValidationIterations(findingId: number): Promise<ValidationIteration[]>;
  
  // Improvement Session operations
  createImprovementSession(session: InsertImprovementSession): Promise<ImprovementSession>;
  getImprovementSession(id: number): Promise<ImprovementSession | undefined>;
  getImprovementSessionsByFinding(findingId: number): Promise<ImprovementSession[]>;
  updateImprovementSession(id: number, data: Partial<InsertImprovementSession>): Promise<ImprovementSession | undefined>;
  addChatMessage(sessionId: number, role: "user" | "assistant" | "system", content: string): Promise<ImprovementSession | undefined>;
  
  // Master Sector operations
  createMasterSector(sector: InsertMasterSector): Promise<MasterSector>;
  getAllMasterSectors(): Promise<MasterSector[]>;
  getMasterSector(id: number): Promise<MasterSector | undefined>;
  getMasterSectorBySectorId(sectorId: number): Promise<MasterSector | undefined>;
  updateMasterSector(id: number, data: Partial<InsertMasterSector>): Promise<MasterSector | undefined>;
  deleteMasterSector(id: number): Promise<boolean>;
  
  // Master Feature operations
  createMasterFeature(feature: InsertMasterFeature): Promise<MasterFeature>;
  createMasterFeatures(features: InsertMasterFeature[]): Promise<MasterFeature[]>;
  getAllMasterFeatures(): Promise<MasterFeature[]>;
  getMasterFeaturesBySector(sectorId: number): Promise<MasterFeature[]>;
  getMasterFeature(id: number): Promise<MasterFeature | undefined>;
  getMasterFeatureByFeatureId(featureId: string): Promise<MasterFeature | undefined>;
  updateMasterFeature(id: number, data: Partial<InsertMasterFeature>): Promise<MasterFeature | undefined>;
  deleteMasterFeature(id: number): Promise<boolean>;
  getMasterFeatureStats(): Promise<{ totalFeatures: number; bySector: Record<number, number>; byTier: Record<string, number> }>;
  getSampleFindingByFeatureId(featureId: string): Promise<AuditFinding | null>;
  
  // Detection Issue operations
  createDetectionIssue(issue: InsertDetectionIssue): Promise<DetectionIssue>;
  getAllDetectionIssues(): Promise<DetectionIssue[]>;
  getDetectionIssue(id: number): Promise<DetectionIssue | undefined>;
  getDetectionIssuesByStatus(status: DetectionIssueStatus): Promise<DetectionIssue[]>;
  updateDetectionIssue(id: number, data: Partial<InsertDetectionIssue>): Promise<DetectionIssue | undefined>;
  updateDetectionIssueStatus(id: number, status: DetectionIssueStatus, fixNotes?: string): Promise<DetectionIssue | undefined>;
  getDetectionIssueStats(): Promise<Record<DetectionIssueStatus, number>>;
  
  // Test Target Site operations
  createTestTargetSite(site: InsertTestTargetSite): Promise<TestTargetSite>;
  getAllTestTargetSites(): Promise<TestTargetSite[]>;
  getActiveTestTargetSites(): Promise<TestTargetSite[]>;
  getTestTargetSite(id: number): Promise<TestTargetSite | undefined>;
  updateTestTargetSite(id: number, data: Partial<InsertTestTargetSite>): Promise<TestTargetSite | undefined>;
  deleteTestTargetSite(id: number): Promise<boolean>;
  
  // Validation Run operations
  createValidationRun(run: InsertValidationRun): Promise<ValidationRun>;
  getValidationRun(id: number): Promise<ValidationRun | undefined>;
  getAllValidationRuns(): Promise<ValidationRun[]>;
  updateValidationRun(id: number, data: Partial<InsertValidationRun>): Promise<ValidationRun | undefined>;
  deleteValidationRun(id: number): Promise<boolean>;
  deleteValidationRunResults(runId: number): Promise<void>;
  
  // Validation Run Result operations
  createValidationRunResult(result: InsertValidationRunResult): Promise<ValidationRunResult>;
  createValidationRunResults(results: InsertValidationRunResult[]): Promise<ValidationRunResult[]>;
  getValidationRunResults(runId: number): Promise<ValidationRunResult[]>;
  getValidationRunResult(id: number): Promise<ValidationRunResult | undefined>;
  updateValidationRunResult(id: number, data: Partial<InsertValidationRunResult>): Promise<ValidationRunResult | undefined>;
  getValidationStats(runId: number): Promise<{
    total: number;
    executed: number;
    successful: number;
    failed: number;
    withEvidence: number;
    validated: number;
    needsFix: number;
  }>;
  
  // Test Refinement operations
  createTestRefinement(refinement: InsertTestRefinement): Promise<TestRefinement>;
  getTestRefinements(featureId: string): Promise<TestRefinement[]>;
  
  // =============================================================================
  // SECTOR SIGN-OFF WIZARD OPERATIONS
  // =============================================================================
  
  // Sector Assignment operations
  createSectorAssignment(assignment: InsertSectorAssignment): Promise<SectorAssignment>;
  getSectorAssignmentsByUser(userId: string): Promise<SectorAssignment[]>;
  getSectorAssignmentsBySector(sectorId: number): Promise<SectorAssignment[]>;
  getAllSectorAssignments(): Promise<SectorAssignment[]>;
  updateSectorAssignment(id: number, data: Partial<InsertSectorAssignment>): Promise<SectorAssignment | undefined>;
  deleteSectorAssignment(id: number): Promise<boolean>;
  
  // Sector Sign-off operations
  createSectorSignoff(signoff: InsertSectorSignoff): Promise<SectorSignoff>;
  getSectorSignoff(sectorId: number, auditId?: number): Promise<SectorSignoff | undefined>;
  getSectorSignoffsByAudit(auditId: number): Promise<SectorSignoff[]>;
  getAllSectorSignoffs(): Promise<SectorSignoff[]>;
  updateSectorSignoff(id: number, data: Partial<InsertSectorSignoff>): Promise<SectorSignoff | undefined>;
  reopenSectorSignoff(id: number, userId: string, reason: string): Promise<SectorSignoff | undefined>;
  canSignOffSector(sectorId: number, auditId?: number): Promise<{ canSignOff: boolean; blockers: string[] }>;
  getSectorReviewProgress(sectorId: number, validationRunId?: number): Promise<{
    total: number;
    reviewed: number;
    accurate: number;
    issues: number;
    pending: number;
  }>;
  
  // Feature Validation Review operations
  createFeatureValidationReview(review: InsertFeatureValidationReview): Promise<FeatureValidationReview>;
  getFeatureValidationReviews(sectorId: number, validationRunId?: number): Promise<FeatureValidationReview[]>;
  getFeatureValidationReview(id: number): Promise<FeatureValidationReview | undefined>;
  getFeatureValidationReviewByFeature(featureId: string, sectorId: number): Promise<FeatureValidationReview | undefined>;
  updateFeatureValidationReview(id: number, data: Partial<InsertFeatureValidationReview>): Promise<FeatureValidationReview | undefined>;
  
  // Feature Review History operations
  createFeatureReviewHistory(history: InsertFeatureReviewHistory): Promise<FeatureReviewHistory>;
  getFeatureReviewHistory(featureValidationId: number): Promise<FeatureReviewHistory[]>;
  
  // Feature Platform Scores operations
  getFeaturePlatformScores(featureId: string): Promise<FeaturePlatformScore[]>;
  upsertFeaturePlatformScore(data: InsertFeaturePlatformScore): Promise<FeaturePlatformScore>;
  
  // Detection Issue Event operations
  createDetectionIssueEvent(event: InsertDetectionIssueEvent): Promise<DetectionIssueEvent>;
  getDetectionIssueEvents(issueId: number): Promise<DetectionIssueEvent[]>;
  updateDetectionIssuePipelineStage(issueId: number, stage: IssuePipelineStage, actorId: string, notes?: string): Promise<DetectionIssue | undefined>;
  getOpenIssuesBySector(sectorId: number): Promise<DetectionIssue[]>;
  
  // =============================================================================
  // BRADLEY'S VALIDATION FRAMEWORK
  // =============================================================================
  
  // Sector Validation Session operations
  createSectorValidationSession(session: InsertSectorValidationSession): Promise<SectorValidationSession>;
  getSectorValidationSession(id: number): Promise<SectorValidationSession | undefined>;
  getSectorValidationSessionsByAudit(auditId: number): Promise<SectorValidationSession[]>;
  getSectorValidationSessionsByValidator(validatorId: string): Promise<SectorValidationSession[]>;
  updateSectorValidationSession(id: number, data: Partial<InsertSectorValidationSession>): Promise<SectorValidationSession | undefined>;
  signOffSectorValidation(id: number, validatorId: string, notes?: string): Promise<SectorValidationSession | undefined>;
  
  // Audit Roadmap Item operations
  createAuditRoadmapItem(item: InsertAuditRoadmapItem): Promise<AuditRoadmapItem>;
  createAuditRoadmapItems(items: InsertAuditRoadmapItem[]): Promise<AuditRoadmapItem[]>;
  getAuditRoadmapItems(auditId: number): Promise<AuditRoadmapItem[]>;
  getAuditRoadmapItemsBySector(auditId: number, sectorId: number): Promise<AuditRoadmapItem[]>;
  updateAuditRoadmapItem(id: number, data: Partial<InsertAuditRoadmapItem>): Promise<AuditRoadmapItem | undefined>;
  deleteAuditRoadmapItem(id: number): Promise<boolean>;
  
  // Client Shopify Store operations
  createShopifyStore(store: InsertClientShopifyStore): Promise<ClientShopifyStore>;
  getShopifyStore(id: number): Promise<ClientShopifyStore | undefined>;
  getShopifyStoreByDomain(shopDomain: string): Promise<ClientShopifyStore | undefined>;
  getShopifyStoresByClient(clientId: number): Promise<ClientShopifyStore[]>;
  updateShopifyStore(id: number, data: Partial<InsertClientShopifyStore>): Promise<ClientShopifyStore | undefined>;
  deleteShopifyStore(id: number): Promise<boolean>;
  getAllShopifyStores(): Promise<ClientShopifyStore[]>;
  
  // Client GA4 Property operations
  createGa4Property(property: InsertClientGa4Property): Promise<ClientGa4Property>;
  getGa4Property(id: number): Promise<ClientGa4Property | undefined>;
  getGa4PropertyByPropertyId(propertyId: string): Promise<ClientGa4Property | undefined>;
  getGa4PropertiesByClient(clientId: number): Promise<ClientGa4Property[]>;
  updateGa4Property(id: number, data: Partial<InsertClientGa4Property>): Promise<ClientGa4Property | undefined>;
  deleteGa4Property(id: number): Promise<boolean>;
  getAllGa4Properties(): Promise<ClientGa4Property[]>;
  
  // Google OAuth Token operations
  saveGoogleOAuthToken(token: InsertGoogleOAuthToken): Promise<GoogleOAuthToken>;
  getGoogleOAuthToken(email: string): Promise<GoogleOAuthToken | undefined>;
  updateGoogleOAuthToken(email: string, data: Partial<InsertGoogleOAuthToken>): Promise<GoogleOAuthToken | undefined>;
  deleteGoogleOAuthToken(email: string): Promise<boolean>;
  getAllGoogleOAuthTokens(): Promise<GoogleOAuthToken[]>;

  getFeatureVerificationCount(featureId: string): Promise<{ total: number; correct: number; incorrect: number; auditIds: number[] }>;
  getFeatureVerificationCounts(featureIds: string[]): Promise<Record<string, { total: number; correct: number; auditIds: number[] }>>;
  createFeatureVerification(data: { featureId: string; auditId: number; findingId: number; targetUrl?: string; verifiedCorrect: number; verifiedBy?: string }): Promise<void>;

  getAllDocuments(): Promise<Document[]>;
  getDocument(id: number): Promise<Document | undefined>;
  getDocumentsByCategory(category: string): Promise<Document[]>;
  createDocument(doc: InsertDocument): Promise<Document>;
  updateDocument(id: number, data: Partial<InsertDocument>): Promise<Document | undefined>;
  deleteDocument(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async hasAnyAdmin(): Promise<boolean> {
    const [admin] = await db.select().from(users).where(eq(users.role, "admin")).limit(1);
    return !!admin;
  }

  // Lead operations
  async createLead(insertLead: InsertLead): Promise<Lead> {
    const [lead] = await db
      .insert(leads)
      .values(insertLead)
      .returning();
    return lead;
  }

  async getAllLeads(): Promise<Lead[]> {
    return db.select().from(leads).orderBy(desc(leads.createdAt));
  }

  async getLead(id: number): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead || undefined;
  }

  async updateLeadStatus(id: number, status: LeadStatus): Promise<Lead | undefined> {
    const [lead] = await db
      .update(leads)
      .set({ status })
      .where(eq(leads.id, id))
      .returning();
    return lead || undefined;
  }

  async updateLeadNotes(id: number, notes: string): Promise<Lead | undefined> {
    const [lead] = await db
      .update(leads)
      .set({ notes })
      .where(eq(leads.id, id))
      .returning();
    return lead || undefined;
  }

  // Client operations
  async createClient(insertClient: InsertClient): Promise<Client> {
    const [client] = await db
      .insert(clients)
      .values(insertClient)
      .returning();
    return client;
  }

  async getAllClients(): Promise<Client[]> {
    return db.select().from(clients).orderBy(desc(clients.createdAt));
  }

  async getClient(id: number): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client || undefined;
  }

  async getClientByUserId(userId: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.userId, userId));
    return client || undefined;
  }

  async updateClient(id: number, data: Partial<InsertClient>): Promise<Client | undefined> {
    const [client] = await db
      .update(clients)
      .set(data)
      .where(eq(clients.id, id))
      .returning();
    return client || undefined;
  }

  async deleteClient(id: number): Promise<boolean> {
    const result = await db.delete(clients).where(eq(clients.id, id));
    return true;
  }

  // Lead to Client conversion
  async convertLeadToClient(leadId: number): Promise<Client | undefined> {
    const lead = await this.getLead(leadId);
    if (!lead) return undefined;

    // Create client from lead
    const [client] = await db
      .insert(clients)
      .values({
        name: lead.name,
        company: lead.company || "Unknown",
        email: lead.email,
        phone: lead.phone,
        linkedLeadId: lead.id,
      })
      .returning();

    // Update lead status to converted
    await this.updateLeadStatus(leadId, "converted");

    return client;
  }

  // Audit operations
  async createAudit(insertAudit: InsertAudit): Promise<Audit> {
    const [audit] = await db
      .insert(audits)
      .values(insertAudit)
      .returning();
    return audit;
  }

  async getAudit(id: number): Promise<Audit | undefined> {
    const [audit] = await db.select().from(audits).where(eq(audits.id, id));
    return audit || undefined;
  }

  async getAuditsByClient(clientId: number): Promise<Audit[]> {
    return db.select().from(audits).where(eq(audits.clientId, clientId)).orderBy(desc(audits.createdAt));
  }

  async getAllAudits(): Promise<Audit[]> {
    return db.select().from(audits).orderBy(desc(audits.createdAt));
  }

  async updateAudit(id: number, data: Partial<Omit<Audit, 'id' | 'createdAt'>>): Promise<Audit | undefined> {
    const [audit] = await db
      .update(audits)
      .set(data)
      .where(eq(audits.id, id))
      .returning();
    return audit || undefined;
  }

  async deleteAudit(id: number): Promise<boolean> {
    // First delete all findings for this audit
    await db.delete(auditFindings).where(eq(auditFindings.auditId, id));
    // Then delete the audit itself
    const result = await db.delete(audits).where(eq(audits.id, id)).returning();
    return result.length > 0;
  }

  // Audit Findings operations
  async createAuditFinding(finding: InsertAuditFinding): Promise<AuditFinding> {
    const [result] = await db
      .insert(auditFindings)
      .values(finding)
      .returning();
    return result;
  }

  async createAuditFindings(findings: InsertAuditFinding[]): Promise<AuditFinding[]> {
    if (findings.length === 0) return [];
    const seen = new Set<string>();
    const deduped = findings.filter(f => {
      const key = `${f.auditId}-${f.featureId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return db
      .insert(auditFindings)
      .values(deduped)
      .returning();
  }

  async getAuditFindings(auditId: number): Promise<AuditFinding[]> {
    return db.select().from(auditFindings).where(eq(auditFindings.auditId, auditId)).orderBy(auditFindings.sectorId, auditFindings.featureId);
  }

  async getAuditFinding(id: number): Promise<AuditFinding | undefined> {
    const [finding] = await db.select().from(auditFindings).where(eq(auditFindings.id, id));
    return finding || undefined;
  }

  async updateFindingStatus(id: number, status: FindingStatus, reviewerNotes?: string, reviewedBy?: string): Promise<AuditFinding | undefined> {
    const [finding] = await db
      .update(auditFindings)
      .set({ 
        manualStatus: status, 
        reviewerNotes: reviewerNotes || null,
        reviewedBy: reviewedBy || null,
        reviewedAt: new Date()
      })
      .where(eq(auditFindings.id, id))
      .returning();
    return finding || undefined;
  }

  async updateFindingAnnotations(id: number, data: {
    annotations?: any[];
    manualScore?: number;
    manualOverride?: number;
    overrideReason?: string;
    reviewerNotes?: string;
    manualStatus?: FindingStatus;
    reviewedBy?: string;
    reviewedAt?: Date;
    reviewerId?: number;
    reviewerName?: string;
  }): Promise<AuditFinding | undefined> {
    const updateData: any = {};
    
    if (data.annotations !== undefined) updateData.annotations = data.annotations;
    if (data.manualScore !== undefined) updateData.manualScore = data.manualScore;
    if (data.manualOverride !== undefined) updateData.manualOverride = data.manualOverride;
    if (data.overrideReason !== undefined) updateData.overrideReason = data.overrideReason;
    if (data.reviewerNotes !== undefined) updateData.reviewerNotes = data.reviewerNotes;
    if (data.manualStatus !== undefined) updateData.manualStatus = data.manualStatus;
    if (data.reviewedBy !== undefined) updateData.reviewedBy = data.reviewedBy;
    if (data.reviewedAt !== undefined) updateData.reviewedAt = data.reviewedAt;
    if (data.reviewerId !== undefined) updateData.reviewerId = data.reviewerId;
    if (data.reviewerName !== undefined) updateData.reviewerName = data.reviewerName;

    const [finding] = await db
      .update(auditFindings)
      .set(updateData)
      .where(eq(auditFindings.id, id))
      .returning();
    return finding || undefined;
  }

  async updateAuditFinding(id: number, data: Partial<InsertAuditFinding>): Promise<AuditFinding | undefined> {
    const updateData: Record<string, any> = { ...data };
    const [finding] = await db
      .update(auditFindings)
      .set(updateData)
      .where(eq(auditFindings.id, id))
      .returning();
    return finding || undefined;
  }

  async updateFindingFromRetest(id: number, data: {
    score?: number;
    autoStatus?: string;
    evidence?: string | null;
    screenshotPath?: string | null;
    details?: string | null;
    manualStatus?: string;
  }): Promise<AuditFinding | undefined> {
    const updateData: any = { updatedAt: new Date() };
    
    if (data.score !== undefined) updateData.score = data.score;
    if (data.autoStatus !== undefined) updateData.autoStatus = data.autoStatus;
    if (data.evidence !== undefined) updateData.evidence = data.evidence;
    if (data.screenshotPath !== undefined) updateData.screenshotPath = data.screenshotPath;
    if (data.details !== undefined) updateData.details = data.details;
    if (data.manualStatus !== undefined) updateData.manualStatus = data.manualStatus;

    const [finding] = await db
      .update(auditFindings)
      .set(updateData)
      .where(eq(auditFindings.id, id))
      .returning();
    return finding || undefined;
  }

  // Validation Profile operations
  async createValidationProfile(profile: InsertValidationProfile): Promise<ValidationProfile> {
    const [result] = await db
      .insert(validationProfiles)
      .values(profile as any)
      .returning();
    return result;
  }

  async getValidationProfile(featureId: string): Promise<ValidationProfile | undefined> {
    const [profile] = await db.select().from(validationProfiles).where(eq(validationProfiles.featureId, featureId));
    return profile || undefined;
  }

  async getAllValidationProfiles(): Promise<ValidationProfile[]> {
    return db.select().from(validationProfiles).orderBy(validationProfiles.sector, validationProfiles.featureId);
  }

  async updateValidationProfile(id: number, data: Partial<InsertValidationProfile>): Promise<ValidationProfile | undefined> {
    const [profile] = await db
      .update(validationProfiles)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(validationProfiles.id, id))
      .returning();
    return profile || undefined;
  }

  // Finding Validation State operations
  async createFindingValidationState(state: InsertFindingValidationState): Promise<FindingValidationState> {
    const [result] = await db
      .insert(findingValidationState)
      .values(state as any)
      .returning();
    return result;
  }

  async getFindingValidationState(findingId: number): Promise<FindingValidationState | undefined> {
    const [state] = await db.select().from(findingValidationState).where(eq(findingValidationState.findingId, findingId));
    return state || undefined;
  }

  async updateFindingValidationState(id: number, data: Partial<InsertFindingValidationState>): Promise<FindingValidationState | undefined> {
    const [state] = await db
      .update(findingValidationState)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(findingValidationState.id, id))
      .returning();
    return state || undefined;
  }

  // Validation Iteration operations
  async createValidationIteration(iteration: InsertValidationIteration): Promise<ValidationIteration> {
    const [result] = await db
      .insert(validationIterations)
      .values(iteration as any)
      .returning();
    return result;
  }

  async getValidationIterations(findingId: number): Promise<ValidationIteration[]> {
    return db.select().from(validationIterations)
      .where(eq(validationIterations.findingId, findingId))
      .orderBy(desc(validationIterations.iterationNumber));
  }

  // Improvement Session operations
  async createImprovementSession(session: InsertImprovementSession): Promise<ImprovementSession> {
    const [result] = await db
      .insert(improvementSessions)
      .values(session as any)
      .returning();
    return result;
  }

  async getImprovementSession(id: number): Promise<ImprovementSession | undefined> {
    const [session] = await db.select().from(improvementSessions).where(eq(improvementSessions.id, id));
    return session || undefined;
  }

  async getImprovementSessionsByFinding(findingId: number): Promise<ImprovementSession[]> {
    return db.select().from(improvementSessions)
      .where(eq(improvementSessions.findingId, findingId))
      .orderBy(desc(improvementSessions.createdAt));
  }

  async updateImprovementSession(id: number, data: Partial<InsertImprovementSession>): Promise<ImprovementSession | undefined> {
    const [session] = await db
      .update(improvementSessions)
      .set(data as any)
      .where(eq(improvementSessions.id, id))
      .returning();
    return session || undefined;
  }

  async addChatMessage(sessionId: number, role: "user" | "assistant" | "system", content: string): Promise<ImprovementSession | undefined> {
    const session = await this.getImprovementSession(sessionId);
    if (!session) return undefined;
    
    const currentHistory = session.chatHistory || [];
    const newMessage = {
      role,
      content,
      timestamp: new Date().toISOString()
    };
    
    const [updated] = await db
      .update(improvementSessions)
      .set({ chatHistory: [...currentHistory, newMessage] } as any)
      .where(eq(improvementSessions.id, sessionId))
      .returning();
    return updated || undefined;
  }

  // Master Sector operations
  async createMasterSector(sector: InsertMasterSector): Promise<MasterSector> {
    const [result] = await db
      .insert(masterSectors)
      .values(sector as any)
      .returning();
    return result;
  }

  async getAllMasterSectors(): Promise<MasterSector[]> {
    return db.select().from(masterSectors).orderBy(masterSectors.sortOrder);
  }

  async getMasterSector(id: number): Promise<MasterSector | undefined> {
    const [sector] = await db.select().from(masterSectors).where(eq(masterSectors.id, id));
    return sector || undefined;
  }

  async getMasterSectorBySectorId(sectorId: number): Promise<MasterSector | undefined> {
    const [sector] = await db.select().from(masterSectors).where(eq(masterSectors.sectorId, sectorId));
    return sector || undefined;
  }

  async updateMasterSector(id: number, data: Partial<InsertMasterSector>): Promise<MasterSector | undefined> {
    const [sector] = await db
      .update(masterSectors)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(masterSectors.id, id))
      .returning();
    return sector || undefined;
  }

  async deleteMasterSector(id: number): Promise<boolean> {
    const result = await db.delete(masterSectors).where(eq(masterSectors.id, id));
    return true;
  }

  // Master Feature operations
  async createMasterFeature(feature: InsertMasterFeature): Promise<MasterFeature> {
    const [result] = await db
      .insert(masterFeatures)
      .values(feature as any)
      .returning();
    return result;
  }

  async createMasterFeatures(features: InsertMasterFeature[]): Promise<MasterFeature[]> {
    if (features.length === 0) return [];
    const results = await db
      .insert(masterFeatures)
      .values(features as any[])
      .returning();
    return results;
  }

  async getAllMasterFeatures(): Promise<MasterFeature[]> {
    return db.select().from(masterFeatures).orderBy(masterFeatures.sectorId, masterFeatures.sortOrder);
  }

  async getMasterFeaturesBySector(sectorId: number): Promise<MasterFeature[]> {
    return db.select().from(masterFeatures)
      .where(eq(masterFeatures.sectorId, sectorId))
      .orderBy(masterFeatures.sortOrder);
  }

  async getMasterFeature(id: number): Promise<MasterFeature | undefined> {
    const [feature] = await db.select().from(masterFeatures).where(eq(masterFeatures.id, id));
    return feature || undefined;
  }

  async getMasterFeatureByFeatureId(featureId: string): Promise<MasterFeature | undefined> {
    const [feature] = await db.select().from(masterFeatures).where(eq(masterFeatures.featureId, featureId));
    return feature || undefined;
  }

  async updateMasterFeature(id: number, data: Partial<InsertMasterFeature>): Promise<MasterFeature | undefined> {
    const [feature] = await db
      .update(masterFeatures)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(masterFeatures.id, id))
      .returning();
    return feature || undefined;
  }

  async deleteMasterFeature(id: number): Promise<boolean> {
    await db.delete(masterFeatures).where(eq(masterFeatures.id, id));
    return true;
  }

  async getMasterFeatureStats(): Promise<{ totalFeatures: number; bySector: Record<number, number>; byTier: Record<string, number> }> {
    const allFeatures = await this.getAllMasterFeatures();
    const bySector: Record<number, number> = {};
    const byTier: Record<string, number> = {};
    
    for (const f of allFeatures) {
      bySector[f.sectorId] = (bySector[f.sectorId] || 0) + 1;
      const tier = f.tier || "T1-AUTO";
      byTier[tier] = (byTier[tier] || 0) + 1;
    }
    
    return {
      totalFeatures: allFeatures.length,
      bySector,
      byTier
    };
  }

  async getSampleFindingByFeatureId(featureId: string): Promise<AuditFinding | null> {
    // First try to find a finding with a screenshot
    const [findingWithScreenshot] = await db
      .select()
      .from(auditFindings)
      .where(sql`${auditFindings.featureId} = ${featureId} AND ${auditFindings.screenshotPath} IS NOT NULL AND ${auditFindings.screenshotPath} != ''`)
      .limit(1);
    
    if (findingWithScreenshot) {
      return findingWithScreenshot;
    }
    
    // Fallback to any finding for this feature
    const [finding] = await db
      .select()
      .from(auditFindings)
      .where(eq(auditFindings.featureId, featureId))
      .limit(1);
    return finding || null;
  }

  // Detection Issue operations
  async createDetectionIssue(issue: InsertDetectionIssue): Promise<DetectionIssue> {
    const [created] = await db.insert(detectionIssues).values(issue).returning();
    return created;
  }

  async getAllDetectionIssues(): Promise<DetectionIssue[]> {
    return await db.select().from(detectionIssues).orderBy(desc(detectionIssues.createdAt));
  }

  async getDetectionIssue(id: number): Promise<DetectionIssue | undefined> {
    const [issue] = await db.select().from(detectionIssues).where(eq(detectionIssues.id, id));
    return issue || undefined;
  }

  async getDetectionIssuesByStatus(status: DetectionIssueStatus): Promise<DetectionIssue[]> {
    return await db.select().from(detectionIssues).where(eq(detectionIssues.status, status)).orderBy(desc(detectionIssues.createdAt));
  }

  async updateDetectionIssue(id: number, data: Partial<InsertDetectionIssue>): Promise<DetectionIssue | undefined> {
    const [issue] = await db
      .update(detectionIssues)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(detectionIssues.id, id))
      .returning();
    return issue || undefined;
  }

  async updateDetectionIssueStatus(id: number, status: DetectionIssueStatus, fixNotes?: string): Promise<DetectionIssue | undefined> {
    const updateData: any = { status, updatedAt: new Date() };
    if (fixNotes) updateData.fixNotes = fixNotes;
    if (status === "resolved") updateData.resolvedAt = new Date();
    
    const [issue] = await db
      .update(detectionIssues)
      .set(updateData)
      .where(eq(detectionIssues.id, id))
      .returning();
    return issue || undefined;
  }

  async getDetectionIssueStats(): Promise<Record<DetectionIssueStatus, number>> {
    const allIssues = await this.getAllDetectionIssues();
    const stats: Record<string, number> = {
      flagged: 0,
      confirmed: 0,
      fix_pending: 0,
      fixed: 0,
      retest: 0,
      resolved: 0,
      wont_fix: 0
    };
    
    for (const issue of allIssues) {
      stats[issue.status] = (stats[issue.status] || 0) + 1;
    }
    
    return stats as Record<DetectionIssueStatus, number>;
  }

  // Test Target Site operations
  async createTestTargetSite(site: InsertTestTargetSite): Promise<TestTargetSite> {
    const [created] = await db.insert(testTargetSites).values(site as any).returning();
    return created;
  }

  async getAllTestTargetSites(): Promise<TestTargetSite[]> {
    return await db.select().from(testTargetSites).orderBy(desc(testTargetSites.createdAt));
  }

  async getActiveTestTargetSites(): Promise<TestTargetSite[]> {
    return await db.select().from(testTargetSites).where(eq(testTargetSites.isActive, 1)).orderBy(testTargetSites.name);
  }

  async getTestTargetSite(id: number): Promise<TestTargetSite | undefined> {
    const [site] = await db.select().from(testTargetSites).where(eq(testTargetSites.id, id));
    return site || undefined;
  }

  async updateTestTargetSite(id: number, data: Partial<InsertTestTargetSite>): Promise<TestTargetSite | undefined> {
    const [site] = await db
      .update(testTargetSites)
      .set(data as any)
      .where(eq(testTargetSites.id, id))
      .returning();
    return site || undefined;
  }

  async deleteTestTargetSite(id: number): Promise<boolean> {
    const result = await db.delete(testTargetSites).where(eq(testTargetSites.id, id)).returning();
    return result.length > 0;
  }

  // Validation Run operations
  async createValidationRun(run: InsertValidationRun): Promise<ValidationRun> {
    const [created] = await db.insert(validationRuns).values(run as any).returning();
    return created;
  }

  async getValidationRun(id: number): Promise<ValidationRun | undefined> {
    const [run] = await db.select().from(validationRuns).where(eq(validationRuns.id, id));
    return run || undefined;
  }

  async getAllValidationRuns(): Promise<ValidationRun[]> {
    return await db.select().from(validationRuns).orderBy(desc(validationRuns.createdAt));
  }

  async updateValidationRun(id: number, data: Partial<InsertValidationRun>): Promise<ValidationRun | undefined> {
    const [run] = await db
      .update(validationRuns)
      .set(data as any)
      .where(eq(validationRuns.id, id))
      .returning();
    return run || undefined;
  }

  async deleteValidationRun(id: number): Promise<boolean> {
    const result = await db.delete(validationRuns).where(eq(validationRuns.id, id)).returning();
    return result.length > 0;
  }

  async deleteValidationRunResults(runId: number): Promise<void> {
    await db.delete(validationRunResults).where(eq(validationRunResults.runId, runId));
  }

  // Validation Run Result operations
  async createValidationRunResult(result: InsertValidationRunResult): Promise<ValidationRunResult> {
    const [created] = await db.insert(validationRunResults).values(result as any).returning();
    return created;
  }

  async createValidationRunResults(results: InsertValidationRunResult[]): Promise<ValidationRunResult[]> {
    if (results.length === 0) return [];
    return await db.insert(validationRunResults).values(results as any).returning();
  }

  async getValidationRunResults(runId: number): Promise<ValidationRunResult[]> {
    return await db.select().from(validationRunResults).where(eq(validationRunResults.runId, runId));
  }

  async getValidationRunResult(id: number): Promise<ValidationRunResult | undefined> {
    const [result] = await db.select().from(validationRunResults).where(eq(validationRunResults.id, id));
    return result || undefined;
  }

  async updateValidationRunResult(id: number, data: Partial<InsertValidationRunResult>): Promise<ValidationRunResult | undefined> {
    const [result] = await db
      .update(validationRunResults)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(validationRunResults.id, id))
      .returning();
    return result || undefined;
  }

  async getValidationStats(runId: number): Promise<{
    total: number;
    executed: number;
    successful: number;
    failed: number;
    withEvidence: number;
    validated: number;
    needsFix: number;
  }> {
    const results = await this.getValidationRunResults(runId);
    return {
      total: results.length,
      executed: results.filter(r => r.executionStatus === "success" || r.executionStatus === "error").length,
      successful: results.filter(r => r.executionStatus === "success").length,
      failed: results.filter(r => r.executionStatus === "error" || r.executionStatus === "timeout").length,
      withEvidence: results.filter(r => r.evidenceStatus === "captured" || r.evidenceStatus === "partial").length,
      validated: results.filter(r => r.accuracyFlag === "validated").length,
      needsFix: results.filter(r => r.accuracyFlag === "needs_fix").length
    };
  }

  // Test Refinement operations
  async createTestRefinement(refinement: InsertTestRefinement): Promise<TestRefinement> {
    const [created] = await db.insert(testRefinements).values(refinement as any).returning();
    return created;
  }

  async getTestRefinements(featureId: string): Promise<TestRefinement[]> {
    return await db.select().from(testRefinements).where(eq(testRefinements.featureId, featureId)).orderBy(desc(testRefinements.createdAt));
  }

  // =============================================================================
  // SECTOR SIGN-OFF WIZARD IMPLEMENTATIONS
  // =============================================================================

  // Sector Assignment operations
  async createSectorAssignment(assignment: InsertSectorAssignment): Promise<SectorAssignment> {
    const [created] = await db.insert(sectorAssignments).values(assignment as any).returning();
    return created;
  }

  async getSectorAssignmentsByUser(userId: string): Promise<SectorAssignment[]> {
    return await db.select().from(sectorAssignments)
      .where(eq(sectorAssignments.userId, userId))
      .orderBy(sectorAssignments.sectorId);
  }

  async getSectorAssignmentsBySector(sectorId: number): Promise<SectorAssignment[]> {
    return await db.select().from(sectorAssignments)
      .where(eq(sectorAssignments.sectorId, sectorId));
  }

  async getAllSectorAssignments(): Promise<SectorAssignment[]> {
    return await db.select().from(sectorAssignments).orderBy(sectorAssignments.sectorId);
  }

  async updateSectorAssignment(id: number, data: Partial<InsertSectorAssignment>): Promise<SectorAssignment | undefined> {
    const [updated] = await db.update(sectorAssignments)
      .set(data as any)
      .where(eq(sectorAssignments.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteSectorAssignment(id: number): Promise<boolean> {
    const result = await db.delete(sectorAssignments).where(eq(sectorAssignments.id, id));
    return true;
  }

  // Sector Sign-off operations
  async createSectorSignoff(signoff: InsertSectorSignoff): Promise<SectorSignoff> {
    const [created] = await db.insert(sectorSignoffs).values(signoff as any).returning();
    return created;
  }

  async getSectorSignoff(sectorId: number, auditId?: number): Promise<SectorSignoff | undefined> {
    if (auditId) {
      const [signoff] = await db.select().from(sectorSignoffs)
        .where(sql`${sectorSignoffs.sectorId} = ${sectorId} AND ${sectorSignoffs.auditId} = ${auditId}`)
        .limit(1);
      return signoff || undefined;
    }
    // If no auditId, get the most recent signoff for this sector
    const [signoff] = await db.select().from(sectorSignoffs)
      .where(eq(sectorSignoffs.sectorId, sectorId))
      .orderBy(desc(sectorSignoffs.signedOffAt))
      .limit(1);
    return signoff || undefined;
  }

  async getSectorSignoffsByAudit(auditId: number): Promise<SectorSignoff[]> {
    return await db.select().from(sectorSignoffs)
      .where(eq(sectorSignoffs.auditId, auditId))
      .orderBy(sectorSignoffs.sectorId);
  }

  async getAllSectorSignoffs(): Promise<SectorSignoff[]> {
    return await db.select().from(sectorSignoffs).orderBy(desc(sectorSignoffs.signedOffAt));
  }

  async updateSectorSignoff(id: number, data: Partial<InsertSectorSignoff>): Promise<SectorSignoff | undefined> {
    const [updated] = await db.update(sectorSignoffs)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(sectorSignoffs.id, id))
      .returning();
    return updated || undefined;
  }

  async reopenSectorSignoff(id: number, userId: string, reason: string): Promise<SectorSignoff | undefined> {
    const [updated] = await db.update(sectorSignoffs)
      .set({
        status: "returned" as const,
        reviewNotes: reason,
        returnedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(sectorSignoffs.id, id))
      .returning();
    return updated || undefined;
  }

  async canSignOffSector(sectorId: number, auditId?: number): Promise<{ canSignOff: boolean; blockers: string[] }> {
    const blockers: string[] = [];
    
    // Check for open critical issues
    const openIssues = await this.getOpenIssuesBySector(sectorId);
    const criticalIssues = openIssues.filter(i => i.priority === "critical");
    if (criticalIssues.length > 0) {
      blockers.push(`${criticalIssues.length} critical bugs must be resolved`);
    }
    
    // Check feature count
    const features = await this.getMasterFeaturesBySector(sectorId);
    if (features.length === 0) {
      blockers.push("No features defined for this sector");
    }
    
    // Check if all features have been reviewed (not pending)
    const progress = await this.getSectorReviewProgress(sectorId);
    if (progress.pending > 0) {
      blockers.push(`${progress.pending} features still need review`);
    }
    
    return {
      canSignOff: blockers.length === 0,
      blockers
    };
  }

  async getSectorReviewProgress(sectorId: number, validationRunId?: number): Promise<{
    total: number;
    reviewed: number;
    accurate: number;
    issues: number;
    pending: number;
  }> {
    // Get reviews scoped to validationRunId if provided
    const reviews = await this.getFeatureValidationReviews(sectorId, validationRunId);
    const features = await this.getMasterFeaturesBySector(sectorId);
    
    // Count reviewed features (those with a non-pending review)
    const reviewedCount = reviews.filter(r => r.status !== "pending").length;
    const accurateCount = reviews.filter(r => r.status === "accurate").length;
    const issueCount = reviews.filter(r => ["error", "no_data", "wrong_data", "inaccurate", "wrong_element", "needs_refinement"].includes(r.status)).length;
    
    // Features without any review OR with pending status are "pending"
    const reviewedFeatureIds = new Set(reviews.filter(r => r.status !== "pending").map(r => r.featureId));
    const pendingCount = features.filter(f => !reviewedFeatureIds.has(f.featureId)).length;
    
    return {
      total: features.length,
      reviewed: reviewedCount,
      accurate: accurateCount,
      issues: issueCount,
      pending: pendingCount
    };
  }

  // Feature Validation Review operations
  async createFeatureValidationReview(review: InsertFeatureValidationReview): Promise<FeatureValidationReview> {
    const [created] = await db.insert(featureValidationReviews).values(review as any).returning();
    return created;
  }

  async getFeatureValidationReviews(sectorId: number, validationRunId?: number): Promise<FeatureValidationReview[]> {
    if (validationRunId) {
      return await db.select().from(featureValidationReviews)
        .where(sql`${featureValidationReviews.sectorId} = ${sectorId} AND ${featureValidationReviews.validationRunId} = ${validationRunId}`);
    }
    return await db.select().from(featureValidationReviews)
      .where(eq(featureValidationReviews.sectorId, sectorId));
  }

  async getFeatureValidationReview(id: number): Promise<FeatureValidationReview | undefined> {
    const [review] = await db.select().from(featureValidationReviews)
      .where(eq(featureValidationReviews.id, id));
    return review || undefined;
  }

  async getFeatureValidationReviewByFeature(featureId: string, sectorId: number): Promise<FeatureValidationReview | undefined> {
    const [review] = await db.select().from(featureValidationReviews)
      .where(sql`${featureValidationReviews.featureId} = ${featureId} AND ${featureValidationReviews.sectorId} = ${sectorId}`);
    return review || undefined;
  }

  async updateFeatureValidationReview(id: number, data: Partial<InsertFeatureValidationReview>): Promise<FeatureValidationReview | undefined> {
    const [updated] = await db.update(featureValidationReviews)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(featureValidationReviews.id, id))
      .returning();
    return updated || undefined;
  }

  // Feature Review History operations  
  async createFeatureReviewHistory(history: InsertFeatureReviewHistory): Promise<FeatureReviewHistory> {
    const [created] = await db.insert(featureReviewHistory).values(history as any).returning();
    return created;
  }

  async getFeatureReviewHistory(featureValidationId: number): Promise<FeatureReviewHistory[]> {
    return await db.select().from(featureReviewHistory)
      .where(eq(featureReviewHistory.featureValidationId, featureValidationId))
      .orderBy(desc(featureReviewHistory.createdAt));
  }

  // Feature Platform Scores operations
  async getFeaturePlatformScores(featureId: string): Promise<FeaturePlatformScore[]> {
    return await db.select().from(featurePlatformScores)
      .where(eq(featurePlatformScores.featureId, featureId));
  }

  async upsertFeaturePlatformScore(data: InsertFeaturePlatformScore): Promise<FeaturePlatformScore> {
    const existing = await db.select().from(featurePlatformScores)
      .where(sql`${featurePlatformScores.featureId} = ${data.featureId} AND ${featurePlatformScores.platform} = ${data.platform}`)
      .limit(1);
    
    if (existing.length > 0) {
      const [updated] = await db.update(featurePlatformScores)
        .set({ ...data, updatedAt: new Date() } as any)
        .where(eq(featurePlatformScores.id, existing[0].id))
        .returning();
      return updated;
    }
    
    const [created] = await db.insert(featurePlatformScores).values(data as any).returning();
    return created;
  }

  // Detection Issue Event operations
  async createDetectionIssueEvent(event: InsertDetectionIssueEvent): Promise<DetectionIssueEvent> {
    const [created] = await db.insert(detectionIssueEvents).values(event as any).returning();
    return created;
  }

  async getDetectionIssueEvents(issueId: number): Promise<DetectionIssueEvent[]> {
    return await db.select().from(detectionIssueEvents)
      .where(eq(detectionIssueEvents.issueId, issueId))
      .orderBy(desc(detectionIssueEvents.createdAt));
  }

  async updateDetectionIssuePipelineStage(issueId: number, stage: IssuePipelineStage, actorId: string, notes?: string): Promise<DetectionIssue | undefined> {
    // Get current issue
    const current = await this.getDetectionIssue(issueId);
    if (!current) return undefined;
    
    // Create event record
    await this.createDetectionIssueEvent({
      issueId,
      actorId,
      fromStage: current.pipelineStage || "flagged",
      toStage: stage,
      notes
    });
    
    // Update issue
    const [updated] = await db.update(detectionIssues)
      .set({ 
        pipelineStage: stage, 
        updatedAt: new Date(),
        resolvedAt: ["closed", "verified", "wont_fix", "by_design", "duplicate"].includes(stage) ? new Date() : undefined
      })
      .where(eq(detectionIssues.id, issueId))
      .returning();
    return updated || undefined;
  }

  async getOpenIssuesBySector(sectorId: number): Promise<DetectionIssue[]> {
    // Get feature IDs for this sector
    const features = await this.getMasterFeaturesBySector(sectorId);
    const featureIds = features.map(f => f.featureId);
    
    if (featureIds.length === 0) return [];
    
    // Get open issues for these features
    const issues = await this.getAllDetectionIssues();
    return issues.filter(issue => 
      featureIds.includes(issue.featureId) && 
      !["closed", "verified", "wont_fix", "by_design", "duplicate"].includes(issue.pipelineStage || "flagged")
    );
  }

  // =============================================================================
  // BRADLEY'S VALIDATION FRAMEWORK IMPLEMENTATIONS
  // =============================================================================

  // Sector Validation Session operations
  async createSectorValidationSession(session: InsertSectorValidationSession): Promise<SectorValidationSession> {
    const [created] = await db.insert(sectorValidationSessions).values(session as any).returning();
    return created;
  }

  async getSectorValidationSession(id: number): Promise<SectorValidationSession | undefined> {
    const [session] = await db.select().from(sectorValidationSessions)
      .where(eq(sectorValidationSessions.id, id));
    return session || undefined;
  }

  async getSectorValidationSessionsByAudit(auditId: number): Promise<SectorValidationSession[]> {
    return await db.select().from(sectorValidationSessions)
      .where(eq(sectorValidationSessions.auditId, auditId))
      .orderBy(sectorValidationSessions.sectorId);
  }

  async getSectorValidationSessionsByValidator(validatorId: string): Promise<SectorValidationSession[]> {
    return await db.select().from(sectorValidationSessions)
      .where(eq(sectorValidationSessions.validatorId, validatorId))
      .orderBy(desc(sectorValidationSessions.createdAt));
  }

  async updateSectorValidationSession(id: number, data: Partial<InsertSectorValidationSession>): Promise<SectorValidationSession | undefined> {
    const [updated] = await db.update(sectorValidationSessions)
      .set(data as any)
      .where(eq(sectorValidationSessions.id, id))
      .returning();
    return updated || undefined;
  }

  async signOffSectorValidation(id: number, validatorId: string, notes?: string): Promise<SectorValidationSession | undefined> {
    const [updated] = await db.update(sectorValidationSessions)
      .set({
        status: "signed_off",
        signedOffAt: new Date(),
        signedOffBy: validatorId,
        validationNotes: notes,
        completedAt: new Date()
      } as any)
      .where(eq(sectorValidationSessions.id, id))
      .returning();
    return updated || undefined;
  }

  // Audit Roadmap Item operations
  async createAuditRoadmapItem(item: InsertAuditRoadmapItem): Promise<AuditRoadmapItem> {
    const [created] = await db.insert(auditRoadmapItems).values(item as any).returning();
    return created;
  }

  async createAuditRoadmapItems(items: InsertAuditRoadmapItem[]): Promise<AuditRoadmapItem[]> {
    if (items.length === 0) return [];
    const created = await db.insert(auditRoadmapItems).values(items as any).returning();
    return created;
  }

  async getAuditRoadmapItems(auditId: number): Promise<AuditRoadmapItem[]> {
    return await db.select().from(auditRoadmapItems)
      .where(eq(auditRoadmapItems.auditId, auditId))
      .orderBy(auditRoadmapItems.priorityRank);
  }

  async getAuditRoadmapItemsBySector(auditId: number, sectorId: number): Promise<AuditRoadmapItem[]> {
    return await db.select().from(auditRoadmapItems)
      .where(sql`${auditRoadmapItems.auditId} = ${auditId} AND ${auditRoadmapItems.sectorId} = ${sectorId}`)
      .orderBy(auditRoadmapItems.priorityRank);
  }

  async updateAuditRoadmapItem(id: number, data: Partial<InsertAuditRoadmapItem>): Promise<AuditRoadmapItem | undefined> {
    const [updated] = await db.update(auditRoadmapItems)
      .set(data as any)
      .where(eq(auditRoadmapItems.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteAuditRoadmapItem(id: number): Promise<boolean> {
    await db.delete(auditRoadmapItems).where(eq(auditRoadmapItems.id, id));
    return true;
  }

  // Reviewer operations
  async createReviewer(reviewer: InsertReviewer): Promise<Reviewer> {
    const [created] = await db.insert(reviewers).values(reviewer).returning();
    return created;
  }

  async getAllReviewers(): Promise<Reviewer[]> {
    return await db.select().from(reviewers).orderBy(desc(reviewers.createdAt));
  }

  async getActiveReviewers(): Promise<Reviewer[]> {
    return await db.select().from(reviewers)
      .where(eq(reviewers.isActive, 1))
      .orderBy(reviewers.displayName);
  }

  async getReviewer(id: number): Promise<Reviewer | undefined> {
    const [reviewer] = await db.select().from(reviewers).where(eq(reviewers.id, id));
    return reviewer || undefined;
  }

  async getReviewerByUserId(userId: string): Promise<Reviewer | undefined> {
    const [reviewer] = await db.select().from(reviewers).where(eq(reviewers.userId, userId));
    return reviewer || undefined;
  }

  async updateReviewer(id: number, data: Partial<InsertReviewer>): Promise<Reviewer | undefined> {
    const [updated] = await db.update(reviewers)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(reviewers.id, id))
      .returning();
    return updated || undefined;
  }

  async deactivateReviewer(id: number): Promise<Reviewer | undefined> {
    return await this.updateReviewer(id, { isActive: 0 });
  }

  async incrementReviewerStats(id: number, itemsReviewed: number, earnings: number): Promise<void> {
    await db.update(reviewers)
      .set({
        totalItemsReviewed: sql`${reviewers.totalItemsReviewed} + ${itemsReviewed}`,
        totalEarnings: sql`${reviewers.totalEarnings} + ${earnings}`,
        lastActiveAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(reviewers.id, id));
  }

  // Reviewer work log operations
  async createReviewerWorkLog(log: InsertReviewerWorkLog): Promise<ReviewerWorkLog> {
    const [created] = await db.insert(reviewerWorkLogs).values(log).returning();
    // Also update reviewer stats
    const reviewer = await this.getReviewer(log.reviewerId);
    if (reviewer) {
      await this.incrementReviewerStats(log.reviewerId, 1, log.rateApplied || 0);
    }
    return created;
  }

  async getReviewerWorkLogs(reviewerId: number): Promise<ReviewerWorkLog[]> {
    return await db.select().from(reviewerWorkLogs)
      .where(eq(reviewerWorkLogs.reviewerId, reviewerId))
      .orderBy(desc(reviewerWorkLogs.completedAt));
  }

  async getReviewerWorkLogsByClient(clientId: number): Promise<ReviewerWorkLog[]> {
    return await db.select().from(reviewerWorkLogs)
      .where(eq(reviewerWorkLogs.clientId, clientId))
      .orderBy(desc(reviewerWorkLogs.completedAt));
  }

  async getReviewerProductivityStats(reviewerId: number): Promise<{
    totalItems: number;
    totalEarnings: number;
    byClient: { clientId: number; clientName: string; count: number; earnings: number }[];
    byDay: { date: string; count: number }[];
  }> {
    const logs = await this.getReviewerWorkLogs(reviewerId);
    
    const byClient: Record<number, { clientId: number; clientName: string; count: number; earnings: number }> = {};
    const byDay: Record<string, number> = {};
    let totalEarnings = 0;
    
    for (const log of logs) {
      totalEarnings += log.rateApplied || 0;
      
      if (log.clientId) {
        if (!byClient[log.clientId]) {
          byClient[log.clientId] = { clientId: log.clientId, clientName: log.clientName || 'Unknown', count: 0, earnings: 0 };
        }
        byClient[log.clientId].count++;
        byClient[log.clientId].earnings += log.rateApplied || 0;
      }
      
      const date = log.completedAt.toISOString().split('T')[0];
      byDay[date] = (byDay[date] || 0) + 1;
    }
    
    return {
      totalItems: logs.length,
      totalEarnings,
      byClient: Object.values(byClient),
      byDay: Object.entries(byDay).map(([date, count]) => ({ date, count })).sort((a, b) => b.date.localeCompare(a.date))
    };
  }

  async getPendingPayments(): Promise<ReviewerWorkLog[]> {
    return await db.select().from(reviewerWorkLogs)
      .where(eq(reviewerWorkLogs.paymentStatus, 'pending'))
      .orderBy(reviewerWorkLogs.reviewerId, reviewerWorkLogs.completedAt);
  }

  async markWorkLogsPaid(logIds: number[], batchId: string): Promise<void> {
    for (const id of logIds) {
      await db.update(reviewerWorkLogs)
        .set({
          paymentStatus: 'paid',
          paymentDate: new Date(),
          paymentBatchId: batchId
        })
        .where(eq(reviewerWorkLogs.id, id));
    }
  }

  // Client Shopify Store operations
  async createShopifyStore(store: InsertClientShopifyStore): Promise<ClientShopifyStore> {
    const [created] = await db.insert(clientShopifyStores).values(store).returning();
    return created;
  }

  async getShopifyStore(id: number): Promise<ClientShopifyStore | undefined> {
    const [store] = await db.select().from(clientShopifyStores).where(eq(clientShopifyStores.id, id));
    return store || undefined;
  }

  async getShopifyStoreByDomain(shopDomain: string): Promise<ClientShopifyStore | undefined> {
    const [store] = await db.select().from(clientShopifyStores).where(eq(clientShopifyStores.shopDomain, shopDomain));
    return store || undefined;
  }

  async getShopifyStoresByClient(clientId: number): Promise<ClientShopifyStore[]> {
    return await db.select().from(clientShopifyStores)
      .where(eq(clientShopifyStores.clientId, clientId))
      .orderBy(desc(clientShopifyStores.createdAt));
  }

  async updateShopifyStore(id: number, data: Partial<InsertClientShopifyStore>): Promise<ClientShopifyStore | undefined> {
    const [updated] = await db.update(clientShopifyStores)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(clientShopifyStores.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteShopifyStore(id: number): Promise<boolean> {
    const result = await db.delete(clientShopifyStores).where(eq(clientShopifyStores.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getAllShopifyStores(): Promise<ClientShopifyStore[]> {
    return await db.select().from(clientShopifyStores).orderBy(desc(clientShopifyStores.createdAt));
  }
  
  // Client GA4 Property operations
  async createGa4Property(property: InsertClientGa4Property): Promise<ClientGa4Property> {
    const [created] = await db.insert(clientGa4Properties).values(property).returning();
    return created;
  }

  async getGa4Property(id: number): Promise<ClientGa4Property | undefined> {
    const [property] = await db.select().from(clientGa4Properties).where(eq(clientGa4Properties.id, id));
    return property || undefined;
  }

  async getGa4PropertyByPropertyId(propertyId: string): Promise<ClientGa4Property | undefined> {
    const [property] = await db.select().from(clientGa4Properties).where(eq(clientGa4Properties.propertyId, propertyId));
    return property || undefined;
  }

  async getGa4PropertiesByClient(clientId: number): Promise<ClientGa4Property[]> {
    return await db.select().from(clientGa4Properties)
      .where(eq(clientGa4Properties.clientId, clientId))
      .orderBy(desc(clientGa4Properties.createdAt));
  }

  async updateGa4Property(id: number, data: Partial<InsertClientGa4Property>): Promise<ClientGa4Property | undefined> {
    const [updated] = await db.update(clientGa4Properties)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(clientGa4Properties.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteGa4Property(id: number): Promise<boolean> {
    const result = await db.delete(clientGa4Properties).where(eq(clientGa4Properties.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getAllGa4Properties(): Promise<ClientGa4Property[]> {
    return await db.select().from(clientGa4Properties).orderBy(desc(clientGa4Properties.createdAt));
  }

  // Google OAuth Token operations
  async saveGoogleOAuthToken(token: InsertGoogleOAuthToken): Promise<GoogleOAuthToken> {
    const [result] = await db
      .insert(googleOAuthTokens)
      .values(token)
      .onConflictDoUpdate({
        target: googleOAuthTokens.email,
        set: {
          accessToken: token.accessToken,
          refreshToken: token.refreshToken,
          expiresAt: token.expiresAt,
          userId: token.userId,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  async getGoogleOAuthToken(email: string): Promise<GoogleOAuthToken | undefined> {
    const [token] = await db.select().from(googleOAuthTokens).where(eq(googleOAuthTokens.email, email));
    return token || undefined;
  }

  async updateGoogleOAuthToken(email: string, data: Partial<InsertGoogleOAuthToken>): Promise<GoogleOAuthToken | undefined> {
    const [result] = await db
      .update(googleOAuthTokens)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(googleOAuthTokens.email, email))
      .returning();
    return result || undefined;
  }

  async deleteGoogleOAuthToken(email: string): Promise<boolean> {
    const result = await db.delete(googleOAuthTokens).where(eq(googleOAuthTokens.email, email));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getAllGoogleOAuthTokens(): Promise<GoogleOAuthToken[]> {
    return await db.select().from(googleOAuthTokens).orderBy(desc(googleOAuthTokens.createdAt));
  }

  async getFeatureVerificationCount(featureId: string) {
    const results = await db.select().from(featureVerifications).where(eq(featureVerifications.featureId, featureId));
    const correct = results.filter(r => r.verifiedCorrect === 1).length;
    const incorrect = results.filter(r => r.verifiedCorrect === 0).length;
    const auditIds = [...new Set(results.map(r => r.auditId))];
    return { total: results.length, correct, incorrect, auditIds };
  }

  async getFeatureVerificationCounts(featureIds: string[]) {
    if (featureIds.length === 0) return {};
    const results = await db.select().from(featureVerifications).where(inArray(featureVerifications.featureId, featureIds));
    const counts: Record<string, { total: number; correct: number; auditIds: number[] }> = {};
    for (const r of results) {
      if (!counts[r.featureId]) counts[r.featureId] = { total: 0, correct: 0, auditIds: [] };
      counts[r.featureId].total++;
      if (r.verifiedCorrect === 1) counts[r.featureId].correct++;
      if (!counts[r.featureId].auditIds.includes(r.auditId)) counts[r.featureId].auditIds.push(r.auditId);
    }
    return counts;
  }

  async createFeatureVerification(data: { featureId: string; auditId: number; findingId: number; targetUrl?: string; verifiedCorrect: number; verifiedBy?: string }) {
    await db.insert(featureVerifications).values(data);
  }

  async getAllDocuments(): Promise<Document[]> {
    return db.select().from(documents).orderBy(desc(documents.updatedAt));
  }

  async getDocument(id: number): Promise<Document | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    return doc || undefined;
  }

  async getDocumentsByCategory(category: string): Promise<Document[]> {
    return db.select().from(documents).where(eq(documents.category, category as any)).orderBy(desc(documents.updatedAt));
  }

  async createDocument(doc: InsertDocument): Promise<Document> {
    const [created] = await db.insert(documents).values(doc as any).returning();
    return created;
  }

  async updateDocument(id: number, data: Partial<InsertDocument>): Promise<Document | undefined> {
    const [updated] = await db.update(documents).set({ ...data, updatedAt: new Date() } as any).where(eq(documents.id, id)).returning();
    return updated || undefined;
  }

  async deleteDocument(id: number): Promise<boolean> {
    const result = await db.delete(documents).where(eq(documents.id, id)).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
