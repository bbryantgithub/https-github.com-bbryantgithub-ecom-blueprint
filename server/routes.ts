import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertLeadSchema, insertClientSchema, leadStatusEnum, auditModeEnum } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";
import session from "express-session";
import MemoryStore from "memorystore";
import { sendLeadNotification } from "./email";
import { runAudit } from "./audit-runner";

// Session store
const MemoryStoreSession = MemoryStore(session);

// Extend express-session types
declare module "express-session" {
  interface SessionData {
    userId: string;
    role: "admin" | "client";
  }
}

// Admin middleware
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId || req.session.role !== "admin") {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Session setup
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret && process.env.NODE_ENV === "production") {
    console.error("FATAL: SESSION_SECRET environment variable is required in production");
    process.exit(1);
  }
  
  app.use(session({
    cookie: { maxAge: 86400000, secure: process.env.NODE_ENV === "production", httpOnly: true },
    store: new MemoryStoreSession({ checkPeriod: 86400000 }),
    resave: false,
    saveUninitialized: false,
    secret: sessionSecret || "dev-only-secret-" + Date.now(),
  }));

  // ========================
  // PUBLIC ENDPOINTS
  // ========================
  
  // Lead Capture Endpoint
  app.post("/api/leads", async (req, res) => {
    try {
      const validatedData = insertLeadSchema.parse(req.body);
      const lead = await storage.createLead(validatedData);
      
      // Send email notification (don't await - fire and forget)
      sendLeadNotification(lead).catch(err => {
        console.error("Email notification failed:", err);
      });
      
      res.status(201).json({
        success: true,
        lead: {
          id: lead.id,
          name: lead.name,
          email: lead.email
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: "Invalid request data",
          details: error.errors
        });
      } else {
        console.error("Error creating lead:", error);
        res.status(500).json({
          success: false,
          error: "Failed to submit request"
        });
      }
    }
  });

  // ========================
  // AUTH ENDPOINTS
  // ========================
  
  // Admin Login
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password required" });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user || user.role !== "admin") {
        return res.status(401).json({ success: false, error: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ success: false, error: "Invalid credentials" });
      }

      req.session.userId = user.id;
      req.session.role = user.role;

      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          username: user.username, 
          role: user.role 
        } 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ success: false, error: "Login failed" });
    }
  });

  // Admin Logout
  app.post("/api/admin/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ success: false, error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  // Check Session
  app.get("/api/admin/session", (req, res) => {
    if (req.session.userId && req.session.role === "admin") {
      res.json({ 
        success: true, 
        authenticated: true,
        role: req.session.role 
      });
    } else {
      res.json({ success: true, authenticated: false });
    }
  });

  // Create initial admin (only if no admins exist)
  app.post("/api/admin/setup", async (req, res) => {
    try {
      // Check if any admin already exists
      const hasAdmin = await storage.hasAnyAdmin();
      if (hasAdmin) {
        return res.status(403).json({ success: false, error: "Admin account already exists. Contact system administrator." });
      }

      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password required" });
      }

      if (password.length < 8) {
        return res.status(400).json({ success: false, error: "Password must be at least 8 characters" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        role: "admin",
        email: null,
      });

      res.status(201).json({ 
        success: true, 
        message: "Admin created successfully",
        user: { id: user.id, username: user.username }
      });
    } catch (error) {
      console.error("Setup error:", error);
      res.status(500).json({ success: false, error: "Setup failed" });
    }
  });

  // ========================
  // ADMIN PROTECTED ENDPOINTS
  // ========================

  // Get all leads (admin)
  app.get("/api/admin/leads", requireAdmin, async (req, res) => {
    try {
      const leads = await storage.getAllLeads();
      res.json({ success: true, leads });
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({ success: false, error: "Failed to fetch leads" });
    }
  });

  // Update lead status
  app.patch("/api/admin/leads/:id/status", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      
      const validStatus = leadStatusEnum.safeParse(status);
      if (!validStatus.success) {
        return res.status(400).json({ success: false, error: "Invalid status" });
      }

      const lead = await storage.updateLeadStatus(id, validStatus.data);
      if (!lead) {
        return res.status(404).json({ success: false, error: "Lead not found" });
      }

      res.json({ success: true, lead });
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(500).json({ success: false, error: "Failed to update lead" });
    }
  });

  // Update lead notes
  app.patch("/api/admin/leads/:id/notes", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { notes } = req.body;

      const lead = await storage.updateLeadNotes(id, notes || "");
      if (!lead) {
        return res.status(404).json({ success: false, error: "Lead not found" });
      }

      res.json({ success: true, lead });
    } catch (error) {
      console.error("Error updating lead notes:", error);
      res.status(500).json({ success: false, error: "Failed to update lead notes" });
    }
  });

  // Convert lead to client
  app.post("/api/admin/leads/:id/convert", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const client = await storage.convertLeadToClient(id);
      
      if (!client) {
        return res.status(404).json({ success: false, error: "Lead not found" });
      }

      res.json({ success: true, client });
    } catch (error) {
      console.error("Error converting lead:", error);
      res.status(500).json({ success: false, error: "Failed to convert lead" });
    }
  });

  // Get all clients
  app.get("/api/admin/clients", requireAdmin, async (req, res) => {
    try {
      const clients = await storage.getAllClients();
      res.json({ success: true, clients });
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ success: false, error: "Failed to fetch clients" });
    }
  });

  // Create client
  app.post("/api/admin/clients", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertClientSchema.parse(req.body);
      const client = await storage.createClient(validatedData);
      res.status(201).json({ success: true, client });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ success: false, error: "Invalid data", details: error.errors });
      } else {
        console.error("Error creating client:", error);
        res.status(500).json({ success: false, error: "Failed to create client" });
      }
    }
  });

  // Update client
  app.patch("/api/admin/clients/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const client = await storage.updateClient(id, req.body);
      
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      res.json({ success: true, client });
    } catch (error) {
      console.error("Error updating client:", error);
      res.status(500).json({ success: false, error: "Failed to update client" });
    }
  });

  // Delete client
  app.delete("/api/admin/clients/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteClient(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting client:", error);
      res.status(500).json({ success: false, error: "Failed to delete client" });
    }
  });

  // ========================
  // AUDIT ENDPOINTS
  // ========================

  // Start a new audit for a client
  app.post("/api/admin/audits", requireAdmin, async (req, res) => {
    try {
      const { clientId, targetUrl, mode } = req.body;

      if (!clientId || !targetUrl) {
        return res.status(400).json({ success: false, error: "clientId and targetUrl are required" });
      }

      const validMode = auditModeEnum.safeParse(mode || "standard");
      if (!validMode.success) {
        return res.status(400).json({ success: false, error: "Invalid mode. Must be quick, standard, or deep" });
      }

      const client = await storage.getClient(clientId);
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      const audit = await storage.createAudit({
        clientId,
        targetUrl,
        mode: validMode.data,
        status: "pending",
        triggeredBy: req.session.userId,
      });

      runAudit(audit.id, targetUrl, validMode.data).catch(err => {
        console.error(`Background audit ${audit.id} failed:`, err);
      });

      res.status(201).json({ success: true, audit });
    } catch (error) {
      console.error("Error starting audit:", error);
      res.status(500).json({ success: false, error: "Failed to start audit" });
    }
  });

  // Get all audits
  app.get("/api/admin/audits", requireAdmin, async (req, res) => {
    try {
      const audits = await storage.getAllAudits();
      res.json({ success: true, audits });
    } catch (error) {
      console.error("Error fetching audits:", error);
      res.status(500).json({ success: false, error: "Failed to fetch audits" });
    }
  });

  // Get single audit
  app.get("/api/admin/audits/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      res.json({ success: true, audit });
    } catch (error) {
      console.error("Error fetching audit:", error);
      res.status(500).json({ success: false, error: "Failed to fetch audit" });
    }
  });

  // Get audits for a specific client
  app.get("/api/admin/clients/:id/audits", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.id);
      const client = await storage.getClient(clientId);
      
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      const audits = await storage.getAuditsByClient(clientId);
      res.json({ success: true, audits });
    } catch (error) {
      console.error("Error fetching client audits:", error);
      res.status(500).json({ success: false, error: "Failed to fetch client audits" });
    }
  });

  // Get findings for an audit
  app.get("/api/admin/audits/:id/findings", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const audit = await storage.getAudit(auditId);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const findings = await storage.getAuditFindings(auditId);
      res.json({ success: true, findings, audit });
    } catch (error) {
      console.error("Error fetching audit findings:", error);
      res.status(500).json({ success: false, error: "Failed to fetch audit findings" });
    }
  });

  // Update finding status (approve/reject)
  app.patch("/api/admin/findings/:id/status", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.id);
      const { status, notes } = req.body;
      
      if (!status || !['pending', 'approved', 'rejected', 'needs_review'].includes(status)) {
        return res.status(400).json({ success: false, error: "Invalid status" });
      }

      const userId = (req.session as any)?.userId;
      const finding = await storage.updateFindingStatus(findingId, status, notes, userId);
      
      if (!finding) {
        return res.status(404).json({ success: false, error: "Finding not found" });
      }

      res.json({ success: true, finding });
    } catch (error) {
      console.error("Error updating finding status:", error);
      res.status(500).json({ success: false, error: "Failed to update finding status" });
    }
  });

  // Batch update finding statuses
  app.post("/api/admin/findings/batch-status", requireAdmin, async (req, res) => {
    try {
      const { findingIds, status, notes } = req.body;
      
      if (!Array.isArray(findingIds) || findingIds.length === 0) {
        return res.status(400).json({ success: false, error: "findingIds array is required" });
      }
      
      if (!status || !['pending', 'approved', 'rejected', 'needs_review'].includes(status)) {
        return res.status(400).json({ success: false, error: "Invalid status" });
      }

      const userId = (req.session as any)?.userId;
      const results = await Promise.all(
        findingIds.map((id: number) => storage.updateFindingStatus(id, status, notes, userId))
      );

      res.json({ success: true, updated: results.filter(Boolean).length });
    } catch (error) {
      console.error("Error batch updating findings:", error);
      res.status(500).json({ success: false, error: "Failed to batch update findings" });
    }
  });

  // Serve screenshot files
  app.get("/api/screenshots/*", requireAdmin, async (req, res) => {
    try {
      const filePath = decodeURIComponent(req.params[0] || "");
      
      // Security: prevent path traversal
      if (filePath.includes("..") || !filePath.includes("screenshots")) {
        return res.status(400).json({ success: false, error: "Invalid path" });
      }
      
      const path = await import("path");
      const fs = await import("fs");
      
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: "Screenshot not found" });
      }
      
      // Send the file
      res.sendFile(path.resolve(filePath));
    } catch (error) {
      console.error("Error serving screenshot:", error);
      res.status(500).json({ success: false, error: "Failed to serve screenshot" });
    }
  });

  return httpServer;
}
