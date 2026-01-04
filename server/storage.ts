import { users, leads, clients, audits, auditFindings, validationProfiles, findingValidationState, validationIterations, improvementSessions, masterSectors, masterFeatures, detectionIssues, validationRuns, validationRunResults, testRefinements, type User, type InsertUser, type Lead, type InsertLead, type Client, type InsertClient, type LeadStatus, type Audit, type InsertAudit, type AuditStatus, type AuditFinding, type InsertAuditFinding, type FindingStatus, type ValidationProfile, type InsertValidationProfile, type FindingValidationState, type InsertFindingValidationState, type ValidationIteration, type InsertValidationIteration, type ImprovementSession, type InsertImprovementSession, type ValidationStatus, type ScreenshotMode, type ReviewMode, type MasterSector, type InsertMasterSector, type MasterFeature, type InsertMasterFeature, type DetectionIssue, type InsertDetectionIssue, type DetectionIssueStatus, type ValidationRun, type InsertValidationRun, type ValidationRunResult, type InsertValidationRunResult, type TestRefinement, type InsertTestRefinement, type ValidationRunStatus, type ExecutionStatus, type ResultStatus, type EvidenceStatus, type AccuracyFlag } from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc } from "drizzle-orm";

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
  }): Promise<AuditFinding | undefined>;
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
  
  // Validation Run operations
  createValidationRun(run: InsertValidationRun): Promise<ValidationRun>;
  getValidationRun(id: number): Promise<ValidationRun | undefined>;
  getAllValidationRuns(): Promise<ValidationRun[]>;
  updateValidationRun(id: number, data: Partial<InsertValidationRun>): Promise<ValidationRun | undefined>;
  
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
    return db
      .insert(auditFindings)
      .values(findings)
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
}

export const storage = new DatabaseStorage();
