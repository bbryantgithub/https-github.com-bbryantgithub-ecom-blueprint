import { users, leads, clients, audits, type User, type InsertUser, type Lead, type InsertLead, type Client, type InsertClient, type LeadStatus, type Audit, type InsertAudit, type AuditStatus } from "@shared/schema";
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
}

export const storage = new DatabaseStorage();
