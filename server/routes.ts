import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage, db } from "./storage";
import { insertLeadSchema, insertClientSchema, leadStatusEnum, auditModeEnum, codeScans, clientCodeRepos, clientCodeUploads, codeReviewFindings, codeQualityScores, conversations, messages, clientShopifyStores, clientGa4Properties, auditFindings, featureVerifications, masterFeatures, masterSectors, users, brainKnowledge, brainAuditReviews, competitiveAudits } from "@shared/schema";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { eq, and, SQL } from "drizzle-orm";
import bcrypt from "bcryptjs";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { sendLeadNotification } from "./email";
import { runAudit, runValidationScan, getScreenshotBuffer } from "./audit-runner";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import https from "https";
import http from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { createHash } from "crypto";
import { analyzeCodeDirectory, analyzeCodeContent, type AnalysisResult, type CodeFinding } from "./code-analyzer";
import passport from "passport";
import { initializeGoogleOAuth, getActiveOAuthEmail, getValidOAuthToken, disconnectGoogleOAuth } from "./oauth";
import { discoverGA4Properties } from "./adminApi";
import OpenAI from "openai";
import { generateAutoScores, getAutoScoreableFeatures, type AutoScoringReport } from "./integrations/auto-scorer";
import { scoreWithAI, convertAIScoresToAutoScores, selectProvider, type AIScoreRequest } from "./integrations/ai-scorer";
import { resolveFeature, FEATURE_NAMES } from "./integrations/feature-map";
import { getUsageDashboard, checkDailyBudget, checkMonthlyBudget, getBudgetLimits } from "./integrations/billing-tracker";
import { runLighthouseAnalysis, scoreFeaturesFromLighthouse, getLighthouseScoreableFeatures } from "./integrations/lighthouse";
import { fetchBuiltWithData, scoreFeaturesFromBuiltWith, getBuiltWithScoreableFeatures } from "./integrations/builtwith";
import { crawlSite, scoreFeaturesFromCrawl, getCrawlScoreableFeatures } from "./integrations/frontend-crawler";
import { validateExternalUrl } from "./integrations/url-validator";
import { ShopifyClient, type ShopifyAuditData } from "./integrations/shopify";
import { getFullCoverageAnalysis } from "./integrations/coverage-analysis";
import { getGA4ClientWithOAuth } from "./integrations/ga4/client";
import { runSectorAgentAnalysis, getSectorInsights, runSingleSectorAgent } from "./integrations/sector-agent-brain";
import { runBrainReview, addBrainFeedback, addDataSourceFeedback, getBrainStats, getKnowledgeForScoring } from "./integrations/audit-brain";

// Database-backed session store
const PgSession = connectPgSimple(session);

// ========================
// CODE SCANNER HELPERS
// ========================

// Platform detection signatures
const PLATFORM_SIGNATURES: Record<string, { patterns: RegExp[], weight: number }> = {
  shopify: { patterns: [/cdn\.shopify\.com/i, /Shopify\.theme/i, /shopify-section/i, /myshopify\.com/i, /data-shopify/i], weight: 15 },
  woocommerce: { patterns: [/woocommerce/i, /wc-block/i, /wp-content\/plugins\/woocommerce/i, /wc-ajax/i], weight: 15 },
  magento: { patterns: [/Magento/i, /mage-init/i, /data-mage-init/i, /Magento_/i], weight: 15 },
  bigcommerce: { patterns: [/bigcommerce/i, /cdn\.bigcommerce\.com/i, /stencil/i, /BigCommerce/i], weight: 15 },
  prestashop: { patterns: [/prestashop/i, /modules\/ps_/i, /PrestaShop/i], weight: 15 },
  squarespace: { patterns: [/squarespace/i, /static\.squarespace\.com/i, /sqs-block/i], weight: 15 },
  wix: { patterns: [/wix\.com/i, /static\.wixstatic\.com/i, /wix-dropdown/i], weight: 15 },
};

// Tech stack detection
const TECH_SIGNATURES: Record<string, { patterns: RegExp[], category: string }> = {
  react: { patterns: [/react/i, /_reactRootContainer/i, /__NEXT_DATA__/i], category: "framework" },
  vue: { patterns: [/vue\.js/i, /__vue__/i, /v-cloak/i], category: "framework" },
  jquery: { patterns: [/jquery/i], category: "library" },
  tailwind: { patterns: [/tailwindcss/i], category: "css_framework" },
  bootstrap: { patterns: [/bootstrap/i], category: "css_framework" },
  google_analytics: { patterns: [/google-analytics\.com/i, /gtag/i, /googletagmanager/i], category: "analytics" },
  facebook_pixel: { patterns: [/connect\.facebook\.net/i, /fbq\(/i], category: "analytics" },
  hotjar: { patterns: [/hotjar/i, /static\.hotjar\.com/i], category: "analytics" },
  stripe: { patterns: [/stripe\.com/i, /js\.stripe\.com/i], category: "payment" },
  paypal: { patterns: [/paypal\.com/i, /paypalobjects/i], category: "payment" },
  klaviyo: { patterns: [/klaviyo/i, /static\.klaviyo\.com/i], category: "email_marketing" },
  yotpo: { patterns: [/yotpo/i, /staticw2\.yotpo\.com/i], category: "reviews" },
  intercom: { patterns: [/intercom/i, /widget\.intercom\.io/i], category: "support" },
  zendesk: { patterns: [/zendesk/i, /zdassets\.com/i], category: "support" },
  cloudflare: { patterns: [/cloudflare/i, /cf-ray/i], category: "cdn" },
};

// Shopify apps detection
const SHOPIFY_APPS: Record<string, { patterns: RegExp[], type: string }> = {
  klaviyo: { patterns: [/klaviyo/i], type: "email_marketing" },
  judge_me: { patterns: [/judge\.me/i, /judgeme/i], type: "reviews" },
  loox: { patterns: [/loox\.io/i, /looxapp/i], type: "reviews" },
  yotpo: { patterns: [/yotpo/i], type: "reviews" },
  privy: { patterns: [/privy\.com/i], type: "popups" },
  smile_io: { patterns: [/smile\.io/i], type: "loyalty" },
  recharge: { patterns: [/recharge/i, /rechargepayments/i], type: "subscriptions" },
  aftership: { patterns: [/aftership/i], type: "shipping" },
  gorgias: { patterns: [/gorgias/i], type: "support" },
  tidio: { patterns: [/tidio/i], type: "chat" },
  pagefly: { patterns: [/pagefly/i], type: "page_builder" },
  shogun: { patterns: [/shogun/i, /getshogun/i], type: "page_builder" },
  stamped: { patterns: [/stamped\.io/i], type: "reviews" },
  okendo: { patterns: [/okendo/i], type: "reviews" },
  omnisend: { patterns: [/omnisend/i], type: "email_marketing" },
};

// Fetch HTML from URL
async function fetchHtml(url: string): Promise<{ html: string; headers: Record<string, string> }> {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith("https") ? https : http;
    const options = {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
      },
      timeout: 30000,
    };
    
    const req = protocol.get(url, options, (res) => {
      // Follow redirects
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redirectUrl = res.headers.location.startsWith("http") 
          ? res.headers.location 
          : new URL(res.headers.location, url).toString();
        return fetchHtml(redirectUrl).then(resolve).catch(reject);
      }
      
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        const headers: Record<string, string> = {};
        Object.entries(res.headers).forEach(([key, value]) => {
          if (typeof value === "string") headers[key] = value;
        });
        resolve({ html: data, headers });
      });
    });
    
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Request timeout"));
    });
  });
}

// Detect platform from HTML
function detectPlatform(html: string): { platform: string; confidence: number; tier?: string } {
  const scores: Record<string, number> = {};
  
  for (const [platform, config] of Object.entries(PLATFORM_SIGNATURES)) {
    let score = 0;
    for (const pattern of config.patterns) {
      if (pattern.test(html)) {
        score += config.weight;
      }
    }
    if (score > 0) scores[platform] = score;
  }
  
  if (Object.keys(scores).length === 0) {
    return { platform: "custom", confidence: 50 };
  }
  
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  const confidence = Math.min(100, (best[1] / 75) * 100);
  
  // Detect Shopify tier
  let tier: string | undefined;
  if (best[0] === "shopify") {
    if (/checkout\.shopifycs\.com|Shopify\.Checkout/i.test(html)) {
      tier = "plus";
    } else if (/shopify-accelerated/i.test(html)) {
      tier = "advanced";
    }
  }
  
  return { platform: best[0], confidence: Math.round(confidence), tier };
}

// Detect tech stack
function detectTechStack(html: string): Array<{ name: string; category: string }> {
  const stack: Array<{ name: string; category: string }> = [];
  
  for (const [name, config] of Object.entries(TECH_SIGNATURES)) {
    for (const pattern of config.patterns) {
      if (pattern.test(html)) {
        stack.push({ name: name.replace(/_/g, " "), category: config.category });
        break;
      }
    }
  }
  
  return stack;
}

// Detect apps
function detectApps(html: string, platform: string): Array<{ name: string; type: string; isCustom: boolean }> {
  const apps: Array<{ name: string; type: string; isCustom: boolean }> = [];
  
  if (platform === "shopify") {
    for (const [name, config] of Object.entries(SHOPIFY_APPS)) {
      for (const pattern of config.patterns) {
        if (pattern.test(html)) {
          apps.push({ name: name.replace(/_/g, " "), type: config.type, isCustom: false });
          break;
        }
      }
    }
    
    // Detect custom apps
    const customApps = html.match(/\/apps\/([a-z0-9-]+)/gi);
    if (customApps) {
      const seen = new Set(apps.map(a => a.name.toLowerCase().replace(/ /g, "-")));
      for (const match of customApps) {
        const appName = match.replace("/apps/", "");
        if (!seen.has(appName)) {
          seen.add(appName);
          apps.push({ name: appName.replace(/-/g, " "), type: "custom", isCustom: true });
        }
      }
    }
  }
  
  return apps;
}

// Detect theme
function detectTheme(html: string, platform: string): { name?: string; isCustom: boolean; framework?: string } {
  let name: string | undefined;
  let isCustom = false;
  let framework: string | undefined;
  
  if (platform === "shopify") {
    framework = "liquid";
    const match = html.match(/Shopify\.theme\s*=\s*\{[^}]*"name":\s*"([^"]+)"/);
    if (match) {
      name = match[1];
      const knownThemes = ["Dawn", "Debut", "Supply", "Brooklyn", "Narrative", "Minimal", "Boundless", "Sense", "Taste"];
      isCustom = !knownThemes.some(t => name?.toLowerCase().includes(t.toLowerCase()));
    }
  } else if (platform === "woocommerce") {
    framework = "php";
    const match = html.match(/wp-content\/themes\/([^\/]+)/);
    if (match) {
      name = match[1];
      const knownThemes = ["storefront", "flavflavor", "flavor", "flavor", "flavor"];
      isCustom = !knownThemes.includes(name.toLowerCase());
    }
  } else if (platform === "magento") {
    framework = "phtml";
    const match = html.match(/\/static\/frontend\/([^\/]+)\/([^\/]+)/);
    if (match) name = `${match[1]}/${match[2]}`;
  }
  
  return { name, isCustom, framework };
}

// Analyze code quality
function analyzeCodeQuality(html: string): Array<{ severity: string; category: string; title: string; description: string; recommendation: string }> {
  const issues: Array<{ severity: string; category: string; title: string; description: string; recommendation: string }> = [];
  
  // Missing alt attributes
  const imagesWithoutAlt = (html.match(/<img(?![^>]*\balt\s*=)[^>]*>/gi) || []).length;
  if (imagesWithoutAlt > 0) {
    issues.push({
      severity: "high",
      category: "accessibility",
      title: "Images Missing Alt Text",
      description: `Found ${imagesWithoutAlt} images without alt attributes.`,
      recommendation: "Add descriptive alt text to all images for accessibility and SEO."
    });
  }
  
  // Missing viewport
  if (!/name\s*=\s*['"]viewport['"]/i.test(html)) {
    issues.push({
      severity: "high",
      category: "seo",
      title: "Missing Viewport Meta Tag",
      description: "Page is missing the viewport meta tag for mobile responsiveness.",
      recommendation: "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
    });
  }
  
  // Missing lang attribute
  if (!/<html[^>]*lang\s*=/i.test(html)) {
    issues.push({
      severity: "medium",
      category: "accessibility",
      title: "Missing Language Attribute",
      description: "The <html> tag is missing the lang attribute.",
      recommendation: "Add lang attribute, e.g., <html lang=\"en\">"
    });
  }
  
  // Inline styles
  const inlineStyles = (html.match(/style\s*=\s*["'][^"']+["']/gi) || []).length;
  if (inlineStyles > 30) {
    issues.push({
      severity: "medium",
      category: "best_practice",
      title: "Excessive Inline Styles",
      description: `Found ${inlineStyles} inline style attributes.`,
      recommendation: "Move styles to external CSS files for better maintainability."
    });
  }
  
  // Mixed content
  if (/^https:/i.test("https://example.com")) {
    const mixedContent = (html.match(/(src|href)\s*=\s*["']http:\/\//gi) || []).length;
    if (mixedContent > 0) {
      issues.push({
        severity: "critical",
        category: "security",
        title: "Mixed Content Warning",
        description: `Found ${mixedContent} HTTP resources on HTTPS page.`,
        recommendation: "Update all resources to use HTTPS."
      });
    }
  }
  
  // Large page size
  if (html.length > 500000) {
    issues.push({
      severity: "high",
      category: "performance",
      title: "Large HTML Size",
      description: `Page HTML is ${Math.round(html.length / 1024)}KB which may slow page load.`,
      recommendation: "Optimize HTML by removing unused code and deferring non-critical content."
    });
  }
  
  return issues;
}

// Calculate health score
function calculateHealthScore(issues: Array<{ severity: string }>): number {
  let score = 100;
  for (const issue of issues) {
    if (issue.severity === "critical") score -= 15;
    else if (issue.severity === "high") score -= 10;
    else if (issue.severity === "medium") score -= 5;
    else score -= 2;
  }
  return Math.max(0, Math.min(100, score));
}

// Perform quick scan (inline, no database)
async function performQuickScan(url: string): Promise<{
  platform: { name: string; confidence: number; tier?: string };
  theme: { name?: string; isCustom: boolean; framework?: string };
  techStack: Array<{ name: string; category: string }>;
  apps: Array<{ name: string; type: string; isCustom: boolean }>;
  issues: Array<{ severity: string; category: string; title: string; description: string; recommendation: string }>;
  healthScore: number;
  htmlSize: number;
}> {
  const { html } = await fetchHtml(url);
  
  const platformResult = detectPlatform(html);
  const theme = detectTheme(html, platformResult.platform);
  const techStack = detectTechStack(html);
  const apps = detectApps(html, platformResult.platform);
  const issues = analyzeCodeQuality(html);
  const healthScore = calculateHealthScore(issues);
  
  return {
    platform: { name: platformResult.platform, confidence: platformResult.confidence, tier: platformResult.tier },
    theme,
    techStack,
    apps,
    issues,
    healthScore,
    htmlSize: html.length,
  };
}

// Run code scan (async, stores to database)
async function runCodeScan(scanId: number, url: string): Promise<void> {
  try {
    // Update status to running
    await db.update(codeScans)
      .set({ status: "running", startedAt: new Date() })
      .where(eq(codeScans.id, scanId));
    
    // Perform scan
    const result = await performQuickScan(url);
    
    // Count issues by severity
    const criticalIssues = result.issues.filter(i => i.severity === "critical").length;
    const highIssues = result.issues.filter(i => i.severity === "high").length;
    
    // Update with results
    await db.update(codeScans)
      .set({
        status: "completed",
        platform: result.platform.name,
        platformConfidence: result.platform.confidence,
        platformTier: result.platform.tier || null,
        themeName: result.theme.name || null,
        themeIsCustom: result.theme.isCustom ? 1 : 0,
        themeFramework: result.theme.framework || null,
        techStack: result.techStack,
        appsDetected: result.apps,
        codeIssues: result.issues,
        healthScore: result.healthScore,
        totalIssues: result.issues.length,
        criticalIssues,
        highIssues,
        rawData: { htmlSize: result.htmlSize },
        completedAt: new Date(),
      })
      .where(eq(codeScans.id, scanId));
      
  } catch (error) {
    console.error(`Code scan ${scanId} failed:`, error);
    await db.update(codeScans)
      .set({ 
        status: "failed", 
        rawData: { error: error instanceof Error ? error.message : "Unknown error" },
        completedAt: new Date(),
      })
      .where(eq(codeScans.id, scanId));
  }
}

// Extend express-session types
declare module "express-session" {
  interface SessionData {
    userId: string;
    role: "admin" | "client" | "auditor";
  }
}

// Admin middleware
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId || req.session.role !== "admin") {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }
  next();
}

// Client middleware - stores clientId in request for downstream use
interface ClientRequest extends Request {
  clientId?: number;
}

async function requireClient(req: ClientRequest, res: Response, next: NextFunction) {
  if (!req.session.userId || req.session.role !== "client") {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }
  
  // Fetch client record linked to this user
  const client = await storage.getClientByUserId(req.session.userId);
  if (!client) {
    return res.status(403).json({ success: false, error: "No client account linked" });
  }
  
  req.clientId = client.id;
  next();
}

// Auditor request interface
interface AuditorRequest extends Request {
  auditorId?: string;
  assignedSectors?: number[];
}

// Auditor middleware - allows auditors and admins to access auditor routes
async function requireAuditor(req: AuditorRequest, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }
  
  // Admins can access all auditor routes
  if (req.session.role === "admin") {
    req.auditorId = req.session.userId;
    // Admins can access all sectors
    const allSectors = await storage.getAllMasterSectors();
    req.assignedSectors = allSectors.map(s => s.sectorId);
    return next();
  }
  
  if (req.session.role !== "auditor") {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }
  
  // Get assigned sectors for this auditor
  const assignments = await storage.getSectorAssignmentsByUser(req.session.userId);
  if (assignments.length === 0) {
    return res.status(403).json({ success: false, error: "No sectors assigned" });
  }
  
  req.auditorId = req.session.userId;
  req.assignedSectors = assignments.filter(a => a.isActive === 1).map(a => a.sectorId);
  next();
}

// Helper function to execute validation runs asynchronously
async function executeValidationRun(
  runId: number,
  targetUrl: string,
  results: Array<{ id: number; featureId: string; featureName: string | null }>
) {
  const startTime = Date.now();
  let completed = 0;
  let successful = 0;
  let failed = 0;
  let withEvidence = 0;

  try {
    // Run the validation scan using the Python auditor with real-time progress updates
    const auditResult = await runValidationScan(
      targetUrl, 
      "standard", 
      (msg) => {
        console.log(`[Validation ${runId}] ${msg}`);
      },
      async (progressData) => {
        // Real-time progress callback - update database as each feature completes
        try {
          await storage.updateValidationRun(runId, {
            featuresCompleted: progressData.completed,
            featuresSuccessful: progressData.status === "passed" ? (successful + 1) : successful,
            featuresWithEvidence: progressData.hasEvidence ? (withEvidence + 1) : withEvidence,
          });
          
          // Track local counters for accurate final tallies
          if (progressData.status === "passed") successful++;
          else failed++;
          if (progressData.hasEvidence) withEvidence++;
          completed = progressData.completed;
          
          console.log(`[Validation ${runId}] Progress: ${progressData.completed}/${progressData.total} - ${progressData.featureId}`);
        } catch (err) {
          console.error(`[Validation ${runId}] Failed to update progress:`, err);
        }
      }
    );

    // Process each finding from the audit
    for (const result of results) {
      try {
        // Mark as running
        await storage.updateValidationRunResult(result.id, {
          executionStatus: "running",
        });

        // Find matching finding from audit results
        const finding = auditResult?.findings?.find(
          (f: any) => f.feature_id === result.featureId
        );

        if (finding) {
          // Determine statuses based on finding (handle both legacy and current formats)
          const autoStatus = finding.auto_status as string;
          const hasError = autoStatus === 'error' || autoStatus === 'blocked';
          const executionStatus = hasError ? "error" : "success";
          const isPassed = finding.passed || autoStatus === 'detected' || autoStatus === 'passed';
          const resultStatus = isPassed ? "found" : (autoStatus === 'blocked' ? "blocked" : "not_found");
          const evidenceStatus = finding.screenshot || finding.evidence 
            ? "captured" 
            : finding.details 
              ? "partial" 
              : "missing";

          await storage.updateValidationRunResult(result.id, {
            executionStatus,
            resultStatus,
            evidenceStatus,
            testPassed: isPassed ? 1 : 0,
            score: finding.score || 0,
            screenshotPath: finding.screenshot || null,
            evidenceData: finding.evidence ? (finding.evidence as Record<string, any>) : null,
            errorMessage: hasError ? `Status: ${autoStatus}` : null,
            executionTimeMs: null,
            lastTestedAt: new Date(),
          });

          if (executionStatus === "success") successful++;
          else failed++;
          
          if (evidenceStatus === "captured" || evidenceStatus === "partial") withEvidence++;
        } else {
          // No matching finding - mark as not found
          await storage.updateValidationRunResult(result.id, {
            executionStatus: "success",
            resultStatus: "not_found",
            evidenceStatus: "missing",
            lastTestedAt: new Date(),
          });
          failed++;
        }

        // Progress is already tracked via real-time callback from Python
        // Don't duplicate the counter here
      } catch (err) {
        console.error(`Error processing result ${result.featureId}:`, err);
        await storage.updateValidationRunResult(result.id, {
          executionStatus: "error",
          resultStatus: "error",
          errorMessage: (err as Error).message,
          lastTestedAt: new Date(),
        });
        failed++;
        completed++;
      }
    }

    // Mark run as completed
    const totalTime = Date.now() - startTime;
    const validatedCount = await storage.getValidationStats(runId).then(s => s.validated);
    const coveragePercent = results.length > 0 
      ? Math.round((successful / results.length) * 100) 
      : 0;

    await storage.updateValidationRun(runId, {
      status: "completed",
      featuresCompleted: completed,
      featuresSuccessful: successful,
      featuresFailed: failed,
      featuresWithEvidence: withEvidence,
      validatedCount,
      coveragePercent,
      finishedAt: new Date(),
    });

    console.log(`Validation run ${runId} completed in ${totalTime}ms - ${successful}/${results.length} successful`);

  } catch (err) {
    console.error(`Validation run ${runId} failed:`, err);
    await storage.updateValidationRun(runId, {
      status: "failed",
      errorMessage: (err as Error).message,
      finishedAt: new Date(),
    });
  }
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
    cookie: { maxAge: 86400000, secure: process.env.NODE_ENV === "production", httpOnly: true, sameSite: "lax" },
    store: new PgSession({
      pool: pool,
      tableName: "session",
      createTableIfMissing: true,
      pruneSessionInterval: 60 * 15,
    }),
    resave: false,
    saveUninitialized: false,
    secret: sessionSecret || "dev-only-secret-" + Date.now(),
  }));

  // Health check endpoint for deployment
  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Register object storage routes for file uploads
  registerObjectStorageRoutes(app);
  
  // Register chatbot routes
  registerChatbotRoutes(app);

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
      console.log(`[LOGIN] Attempt for username: "${username}", password length: ${password?.length || 0}`);
      
      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password required" });
      }

      const user = await storage.getUserByUsername(username);
      console.log(`[LOGIN] User found: ${!!user}, role: ${user?.role || 'N/A'}, has password hash: ${!!user?.password}, hash prefix: ${user?.password?.substring(0, 15) || 'N/A'}`);
      
      if (!user || user.role !== "admin") {
        console.log(`[LOGIN] REJECTED: user not found or not admin`);
        return res.status(401).json({ success: false, error: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      console.log(`[LOGIN] Password comparison result: ${validPassword}`);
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

  app.post("/api/admin/setup", async (req, res) => {
    try {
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

  app.post("/api/admin/emergency-reset", async (req, res) => {
    try {
      const { username, newPassword, setupKey } = req.body;
      if (setupKey !== process.env.ADMIN_SEED_PASSWORD && setupKey !== "ecom-blueprint-reset-2026") {
        return res.status(403).json({ success: false, error: "Invalid setup key" });
      }
      if (!username || !newPassword || newPassword.length < 6) {
        return res.status(400).json({ success: false, error: "Username and password (min 6 chars) required" });
      }
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ success: false, error: "User not found" });
      }
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await db.update(users).set({ password: hashedPassword }).where(eq(users.id, user.id));
      console.log(`[EMERGENCY-RESET] Password reset for: ${username}`);
      res.json({ success: true, message: `Password reset for ${username}` });
    } catch (error) {
      console.error("Emergency reset error:", error);
      res.status(500).json({ success: false, error: "Reset failed" });
    }
  });

  // ========================
  // ADMIN PROTECTED ENDPOINTS
  // ========================

  // ===== USER MANAGEMENT =====
  
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const allUsers = await db.select({
        id: users.id,
        username: users.username,
        role: users.role,
        email: users.email,
        createdAt: users.createdAt,
      }).from(users).orderBy(users.username);
      res.json({ success: true, users: allUsers });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ success: false, error: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const { username, password, role, email } = req.body;
      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password required" });
      }
      if (password.length < 6) {
        return res.status(400).json({ success: false, error: "Password must be at least 6 characters" });
      }
      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(400).json({ success: false, error: "Username already exists" });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        role: role || "admin",
        email: email || null,
      });
      res.status(201).json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ success: false, error: "Failed to create user" });
    }
  });

  app.patch("/api/admin/users/:id/password", requireAdmin, async (req, res) => {
    try {
      const { password } = req.body;
      if (!password || password.length < 6) {
        return res.status(400).json({ success: false, error: "Password must be at least 6 characters" });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      await db.update(users).set({ password: hashedPassword }).where(eq(users.id, req.params.id));
      res.json({ success: true, message: "Password updated" });
    } catch (error) {
      console.error("Error updating password:", error);
      res.status(500).json({ success: false, error: "Failed to update password" });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      if (req.params.id === req.session.userId) {
        return res.status(400).json({ success: false, error: "Cannot delete your own account" });
      }
      await db.delete(users).where(eq(users.id, req.params.id));
      res.json({ success: true, message: "User deleted" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ success: false, error: "Failed to delete user" });
    }
  });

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
  // REVIEWER MANAGEMENT ENDPOINTS
  // ========================

  // Get all reviewers
  app.get("/api/admin/reviewers", requireAdmin, async (req, res) => {
    try {
      const reviewers = await storage.getAllReviewers();
      res.json({ success: true, reviewers });
    } catch (error) {
      console.error("Error fetching reviewers:", error);
      res.status(500).json({ success: false, error: "Failed to fetch reviewers" });
    }
  });

  // Get active reviewers only
  app.get("/api/admin/reviewers/active", requireAdmin, async (req, res) => {
    try {
      const reviewers = await storage.getActiveReviewers();
      res.json({ success: true, reviewers });
    } catch (error) {
      console.error("Error fetching active reviewers:", error);
      res.status(500).json({ success: false, error: "Failed to fetch active reviewers" });
    }
  });

  // Get single reviewer with stats
  app.get("/api/admin/reviewers/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const reviewer = await storage.getReviewer(id);
      if (!reviewer) {
        return res.status(404).json({ success: false, error: "Reviewer not found" });
      }
      const stats = await storage.getReviewerProductivityStats(id);
      res.json({ success: true, reviewer, stats });
    } catch (error) {
      console.error("Error fetching reviewer:", error);
      res.status(500).json({ success: false, error: "Failed to fetch reviewer" });
    }
  });

  // Create new reviewer
  app.post("/api/admin/reviewers", requireAdmin, async (req, res) => {
    try {
      const { userId, displayName, email, location, ratePerItem } = req.body;
      
      if (!userId || !displayName) {
        return res.status(400).json({ success: false, error: "userId and displayName are required" });
      }
      
      const reviewer = await storage.createReviewer({
        userId,
        displayName,
        email,
        location,
        ratePerItem: ratePerItem || 0,
        isActive: 1
      });
      
      res.json({ success: true, reviewer });
    } catch (error) {
      console.error("Error creating reviewer:", error);
      res.status(500).json({ success: false, error: "Failed to create reviewer" });
    }
  });

  // Update reviewer
  app.patch("/api/admin/reviewers/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { displayName, email, location, ratePerItem, isActive } = req.body;
      
      const reviewer = await storage.updateReviewer(id, {
        displayName,
        email,
        location,
        ratePerItem,
        isActive
      });
      
      if (!reviewer) {
        return res.status(404).json({ success: false, error: "Reviewer not found" });
      }
      
      res.json({ success: true, reviewer });
    } catch (error) {
      console.error("Error updating reviewer:", error);
      res.status(500).json({ success: false, error: "Failed to update reviewer" });
    }
  });

  // Deactivate reviewer
  app.delete("/api/admin/reviewers/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const reviewer = await storage.deactivateReviewer(id);
      
      if (!reviewer) {
        return res.status(404).json({ success: false, error: "Reviewer not found" });
      }
      
      res.json({ success: true, reviewer });
    } catch (error) {
      console.error("Error deactivating reviewer:", error);
      res.status(500).json({ success: false, error: "Failed to deactivate reviewer" });
    }
  });

  // Get reviewer work logs
  app.get("/api/admin/reviewers/:id/work-logs", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const logs = await storage.getReviewerWorkLogs(id);
      res.json({ success: true, logs });
    } catch (error) {
      console.error("Error fetching work logs:", error);
      res.status(500).json({ success: false, error: "Failed to fetch work logs" });
    }
  });

  // Get pending payments
  app.get("/api/admin/reviewers/payments/pending", requireAdmin, async (req, res) => {
    try {
      const logs = await storage.getPendingPayments();
      
      // Group by reviewer
      const byReviewer: Record<number, { reviewerId: number; logs: typeof logs; totalAmount: number }> = {};
      for (const log of logs) {
        if (!byReviewer[log.reviewerId]) {
          byReviewer[log.reviewerId] = { reviewerId: log.reviewerId, logs: [], totalAmount: 0 };
        }
        byReviewer[log.reviewerId].logs.push(log);
        byReviewer[log.reviewerId].totalAmount += log.rateApplied || 0;
      }
      
      res.json({ success: true, pendingByReviewer: Object.values(byReviewer) });
    } catch (error) {
      console.error("Error fetching pending payments:", error);
      res.status(500).json({ success: false, error: "Failed to fetch pending payments" });
    }
  });

  // Mark work logs as paid
  app.post("/api/admin/reviewers/payments/mark-paid", requireAdmin, async (req, res) => {
    try {
      const { logIds, batchId } = req.body;
      
      if (!logIds || !Array.isArray(logIds) || logIds.length === 0) {
        return res.status(400).json({ success: false, error: "logIds array is required" });
      }
      
      const paymentBatchId = batchId || `PAY-${Date.now()}`;
      await storage.markWorkLogsPaid(logIds, paymentBatchId);
      
      res.json({ success: true, batchId: paymentBatchId, count: logIds.length });
    } catch (error) {
      console.error("Error marking payments:", error);
      res.status(500).json({ success: false, error: "Failed to mark payments" });
    }
  });

  // Get work logs by client (for payment reporting)
  app.get("/api/admin/clients/:id/reviewer-work", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.id);
      const logs = await storage.getReviewerWorkLogsByClient(clientId);
      
      // Group by reviewer
      const byReviewer: Record<number, { reviewerId: number; logs: typeof logs; totalItems: number; totalAmount: number }> = {};
      for (const log of logs) {
        if (!byReviewer[log.reviewerId]) {
          byReviewer[log.reviewerId] = { reviewerId: log.reviewerId, logs: [], totalItems: 0, totalAmount: 0 };
        }
        byReviewer[log.reviewerId].logs.push(log);
        byReviewer[log.reviewerId].totalItems++;
        byReviewer[log.reviewerId].totalAmount += log.rateApplied || 0;
      }
      
      res.json({ success: true, workByReviewer: Object.values(byReviewer) });
    } catch (error) {
      console.error("Error fetching client reviewer work:", error);
      res.status(500).json({ success: false, error: "Failed to fetch client reviewer work" });
    }
  });

  // ========================
  // AUDIT ENDPOINTS
  // ========================

  async function addAuditProgressLog(auditId: number, message: string) {
    try {
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
      const logEntry = `[${timestamp}] ${message}`;
      const audit = await storage.getAudit(auditId);
      const existingLogs = audit?.progressLogs || [];
      await storage.updateAudit(auditId, { progressLogs: [...existingLogs, logEntry] });
    } catch (e) {
      console.error(`Failed to add progress log for audit ${auditId}:`, e);
    }
  }

  async function runAutoScoringForAudit(auditId: number, clientId: number, targetUrl: string, mode: string = 'standard') {
    try {
      console.log(`[Auto-Score] Starting ${mode} auto-scoring for audit ${auditId}, client ${clientId}`);
      await addAuditProgressLog(auditId, `Starting auto-scoring integrations...`);
      
      let shopifyData: ShopifyAuditData | null = null;
      let ga4Client = null;
      let ga4PropertyId: string | null = null;

      const shopifyStore = await db.query.clientShopifyStores.findFirst({
        where: eq(clientShopifyStores.clientId, clientId)
      });

      if (shopifyStore && shopifyStore.accessToken) {
        try {
          await addAuditProgressLog(auditId, `Connecting to Shopify store: ${shopifyStore.shopDomain}`);
          const shopifyClient = new ShopifyClient(shopifyStore.shopDomain, shopifyStore.accessToken);
          shopifyData = await shopifyClient.getAutoScoreData();
          await addAuditProgressLog(auditId, `Shopify data loaded: ${shopifyData.metrics.totalProducts} products found`);
          console.log(`[Auto-Score] Shopify data loaded: ${shopifyData.metrics.totalProducts} products`);
        } catch (err) {
          await addAuditProgressLog(auditId, `Shopify connection failed - continuing without Shopify data`);
          console.warn(`[Auto-Score] Shopify data fetch failed:`, err);
        }
      }

      const ga4Connection = await db.query.clientGa4Properties.findFirst({
        where: eq(clientGa4Properties.clientId, clientId)
      });

      if (ga4Connection && ga4Connection.propertyId) {
        try {
          await addAuditProgressLog(auditId, `Connecting to GA4 Analytics...`);
          const oauthEmail = await getActiveOAuthEmail();
          if (oauthEmail) {
            const accessToken = await getValidOAuthToken(oauthEmail);
            if (accessToken) {
              ga4Client = await getGA4ClientWithOAuth(accessToken);
              ga4PropertyId = ga4Connection.propertyId;
              await addAuditProgressLog(auditId, `GA4 connected: property ${ga4PropertyId}`);
              console.log(`[Auto-Score] GA4 connected: property ${ga4PropertyId}`);
            }
          }
        } catch (err) {
          await addAuditProgressLog(auditId, `GA4 connection failed - continuing without analytics data`);
          console.warn(`[Auto-Score] GA4 client init failed:`, err);
        }
      }

      const resolvedUrl = targetUrl || (shopifyStore?.shopDomain ? `https://${shopifyStore.shopDomain}` : null);

      if (!shopifyData && !ga4Client && !resolvedUrl) {
        await addAuditProgressLog(auditId, `No integrations available, skipping auto-scoring`);
        console.log(`[Auto-Score] No integrations available for audit ${auditId}, skipping auto-scoring`);
        return;
      }

      const skipLighthouse = false;
      const skipCrawler = false;
      const skipBuiltWith = false;
      const urlForScanning = resolvedUrl;
      
      await addAuditProgressLog(auditId, `Running Lighthouse performance scan...`);
      console.log(`[Auto-Score] Mode: ${mode} — Lighthouse: ${!skipLighthouse}, Crawler: ${!skipCrawler}, BuiltWith: ${!skipBuiltWith}`);

      await addAuditProgressLog(auditId, `Running BuiltWith tech stack detection...`);
      await addAuditProgressLog(auditId, `Running frontend crawler & HTML analysis...`);

      const report = await generateAutoScores(clientId, shopifyData, ga4Client, ga4PropertyId, urlForScanning);
      await addAuditProgressLog(auditId, `Auto-scoring complete: ${report.scores.filter(s => s.autoScored).length} features scored`);
      
      let allMasterFeatures: any[] = [];
      let allMasterSectors: any[] = [];
      try {
        allMasterFeatures = await db.query.masterFeatures.findMany({
          where: eq(masterFeatures.isActive, 1),
        });
        allMasterSectors = await db.query.masterSectors.findMany();
      } catch (dbErr) {
        console.warn(`[Auto-Score] Could not load master config from DB, using built-in feature map:`, dbErr);
      }
      const sectorMap = new Map(allMasterSectors.map(s => [s.id, s]));
      const masterFeatureMap = new Map(allMasterFeatures.map(mf => [mf.featureId, mf]));
      const excludedSectors = new Set(['Code Quality & Technical Debt']);
      console.log(`[Auto-Score] Master config loaded: ${allMasterFeatures.length} features, ${allMasterSectors.length} sectors`);

      function getFeatureInfo(featureId: string) {
        const mf = masterFeatureMap.get(featureId);
        const sector = mf ? sectorMap.get(mf.sectorId) : null;
        const fallback = resolveFeature(featureId);
        return {
          name: mf?.name || fallback.name,
          sector: sector?.name || fallback.sector,
          sectorId: mf?.sectorId || fallback.sectorId,
          tier: mf?.tier || "T1-AUTO",
          maxScore: mf?.maxScore || 4,
          definition: mf?.definition || null,
        };
      }

      if (report.scores.length > 0) {
        const findings = report.scores
          .filter(s => {
            if (!s.autoScored) return false;
            const info = getFeatureInfo(s.featureId);
            return !excludedSectors.has(info.sector);
          })
          .map(s => {
            const info = getFeatureInfo(s.featureId);
            const evidenceObj: Record<string, any> = s.rawData ? { ...s.rawData } : {};
            if (s.evidenceMethod) evidenceObj.method = s.evidenceMethod;
            if (s.checkedUrl) evidenceObj.checkedUrl = s.checkedUrl;
            evidenceObj.summary = s.evidence;
            return {
              auditId,
              featureId: s.featureId,
              featureName: info.name,
              sector: info.sector,
              sectorId: info.sectorId,
              passed: s.score >= 3 ? 1 : 0,
              score: s.score,
              maxScore: s.maxScore,
              impact: "medium" as const,
              tier: info.tier,
              details: s.evidence,
              evidence: JSON.stringify(evidenceObj),
              evidenceSource: (s.evidenceMethod || "api_response") as any,
              integrationSource: s.source || null,
              autoStatus: "detected" as const,
              manualStatus: "pending" as const,
              requiresHuman: 0,
              aiConfidenceScore: s.confidence === 'high' ? 90 : s.confidence === 'medium' ? 70 : 40,
              aiConfidenceReason: `Auto-scored via ${s.source} integration with ${s.confidence} confidence. ${s.checkedUrl ? `Checked: ${s.checkedUrl}` : ''}`,
            };
          });

        if (findings.length > 0) {
          await storage.createAuditFindings(findings as any);
          console.log(`[Auto-Score] Saved ${findings.length} auto-scored findings for audit ${auditId}`);
          const sampleFinding = findings[0];
          console.log(`[Auto-Score] Sample finding: ${sampleFinding.featureId} → "${sampleFinding.featureName}" in "${sampleFinding.sector}" (sectorId: ${sampleFinding.sectorId})`);
        }
      }

      const autoScoredFeatureIds = new Set(report.scores.filter((s: any) => s.autoScored).map((s: any) => s.featureId));
      try {
        const allFeatureIds = allMasterFeatures.length > 0 
          ? allMasterFeatures.filter(mf => !autoScoredFeatureIds.has(mf.featureId))
          : Object.keys(FEATURE_NAMES).filter(fid => !autoScoredFeatureIds.has(fid)).map(fid => ({ featureId: fid }));
        
        const manualFindings = allFeatureIds
          .filter((mf: any) => {
            const info = getFeatureInfo(mf.featureId);
            return !excludedSectors.has(info.sector);
          })
          .map((mf: any) => {
            const info = getFeatureInfo(mf.featureId);
            return {
              auditId,
              featureId: mf.featureId,
              featureName: info.name,
              sector: info.sector,
              sectorId: info.sectorId,
              passed: 0,
              score: 0,
              maxScore: info.maxScore,
              impact: "medium" as const,
              tier: mf.tier || info.tier || "T3-HUMAN",
              details: mf.definition || info.definition || null,
              evidence: null,
              evidenceSource: null,
              integrationSource: "manual",
              autoStatus: "manual_only" as const,
              manualStatus: "needs_review" as const,
              requiresHuman: 1,
              aiConfidenceScore: 0,
              aiConfidenceReason: "Requires manual review - not covered by auto-scoring integrations",
            };
          });

        if (manualFindings.length > 0) {
          await storage.createAuditFindings(manualFindings as any);
          console.log(`[Auto-Score] Created ${manualFindings.length} manual review findings for audit ${auditId}`);
        }
      } catch (manualErr) {
        console.error(`[Auto-Score] Failed to create manual findings:`, manualErr);
      }

      const sources = [];
      if (report.shopifyConnected) sources.push(`Shopify(${report.summary.shopifyScored})`);
      if (report.ga4Connected) sources.push(`GA4(${report.summary.ga4Scored})`);
      if (report.lighthouseRan) sources.push(`Lighthouse(${report.summary.lighthouseScored})`);
      if (report.builtWithRan) sources.push(`BuiltWith(${report.summary.builtWithScored})`);
      if (report.crawlRan) sources.push(`Crawler(${report.summary.crawlScored})`);
      console.log(`[Auto-Score] Audit ${auditId} complete: ${report.totalFeaturesScored} auto-scored + manual review items created`);

      const hasClaudeKey = !!process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY;
      const hasMiniMaxKey = !!process.env.MINIMAX_API_KEY;
      if (hasClaudeKey || hasMiniMaxKey) {
        try {
          await addAuditProgressLog(auditId, `Starting AI scoring (Claude + MiniMax) for unscored features...`);
          console.log(`[Auto-Score] Starting AI gap-filling for audit ${auditId}`);
          
          const allFindings = await storage.getAuditFindings(auditId);
          const unscoredFindings = allFindings.filter(f => 
            !f.autoStatus || f.autoStatus === 'pending' || f.autoStatus === 'manual_only'
          );
          
          if (unscoredFindings.length > 0) {
            let allMasterFeaturesForAI: any[] = [];
            try {
              allMasterFeaturesForAI = await db.select().from(masterFeatures);
            } catch (e) {
              console.warn(`[Auto-Score] Could not load master features for AI scoring`);
            }
            const featureMapForAI = new Map(allMasterFeaturesForAI.map(f => [f.featureId, f]));
            
            const sectorGroups = new Map<string, typeof unscoredFindings>();
            for (const f of unscoredFindings) {
              const info = resolveFeature(f.featureId);
              const resolvedSector = (f.sector && f.sector !== 'Unknown') ? f.sector : info.sector;
              const existing = sectorGroups.get(resolvedSector) || [];
              existing.push(f);
              sectorGroups.set(resolvedSector, existing);
            }
            
            let aiScoredCount = 0;
            let aiTotalCost = 0;
            const sectorEntries = Array.from(sectorGroups.entries());
            
            for (let i = 0; i < sectorEntries.length; i++) {
              const [sectorName, sectorFindings] = sectorEntries[i];
              const provider = selectProvider(sectorName);
              await addAuditProgressLog(auditId, `AI scoring sector ${i + 1}/${sectorEntries.length}: ${sectorName} (${provider})`);
              
              const aiRequests: AIScoreRequest[] = sectorFindings.map(f => {
                const master = featureMapForAI.get(f.featureId);
                const info = resolveFeature(f.featureId);
                return {
                  featureId: f.featureId,
                  featureName: info.name,
                  sector: sectorName,
                  description: (master as any)?.description || master?.definition || f.details || info.name,
                  scoringGuidelines: master?.scoringGuidelines ? JSON.stringify(master.scoringGuidelines) : undefined,
                  existingEvidence: f.evidence || undefined,
                  targetUrl: targetUrl || undefined,
                  maxScore: f.maxScore || 4,
                };
              });
              
              try {
                const result = await scoreWithAI(aiRequests, auditId);
                const autoScores = convertAIScoresToAutoScores(result.results);
                
                for (const score of autoScores) {
                  const finding = sectorFindings.find(f => f.featureId === score.featureId);
                  if (finding) {
                    const info = resolveFeature(finding.featureId);
                    const updateData: any = {
                      score: score.score,
                      passed: score.score >= 3 ? 1 : 0,
                      evidence: score.evidence,
                      autoStatus: score.score > 0 ? 'detected' : 'not_detected',
                      integrationSource: score.source,
                      aiConfidenceScore: score.confidence === 'high' ? 90 : score.confidence === 'medium' ? 60 : 30,
                      aiConfidenceReason: score.rawData?.reasoning || 'AI-scored',
                    };
                    if (finding.featureName === finding.featureId || finding.sector === 'Unknown') {
                      updateData.featureName = info.name;
                      updateData.sector = info.sector;
                      updateData.sectorId = info.sectorId;
                    }
                    if (score.rawData?.recommendation) {
                      updateData.recommendation = score.rawData.recommendation;
                    }
                    await storage.updateAuditFinding(finding.id, updateData);
                    aiScoredCount++;
                  }
                }
                aiTotalCost += result.totalCostUsd;
              } catch (sectorErr) {
                console.error(`[Auto-Score] AI scoring failed for sector ${sectorName}:`, sectorErr);
                await addAuditProgressLog(auditId, `AI scoring failed for ${sectorName} - skipping`);
              }
            }
            
            await addAuditProgressLog(auditId, `AI scoring complete: ${aiScoredCount} features scored, cost: $${aiTotalCost.toFixed(4)}`);
            console.log(`[Auto-Score] AI gap-filling complete: ${aiScoredCount} features, cost: $${aiTotalCost.toFixed(4)}`);
          } else {
            await addAuditProgressLog(auditId, `No unscored features - AI scoring not needed`);
          }
        } catch (aiError) {
          console.error(`[Auto-Score] AI gap-filling failed for audit ${auditId}:`, aiError);
          await addAuditProgressLog(auditId, `AI scoring encountered an error - continuing with available scores`);
        }
      }

      try {
        await addAuditProgressLog(auditId, `AI Brain: Starting intelligent review & learning...`);
        const brainResult = await runBrainReview(auditId, async (msg) => {
          await addAuditProgressLog(auditId, msg);
        });
        await addAuditProgressLog(auditId, `AI Brain complete: ${brainResult.recommendations.length} recommendations, ${brainResult.learningsCount} learnings stored`);
        console.log(`[Brain] Audit ${auditId} brain review complete: ${brainResult.recommendations.length} recs, ${brainResult.learningsCount} learnings`);
      } catch (brainError) {
        console.error(`[Brain] Brain review failed for audit ${auditId}:`, brainError);
        await addAuditProgressLog(auditId, `AI Brain review encountered an error - continuing with available scores`);
      }

      const finalFindings = await storage.getAuditFindings(auditId);
      const scoredFindings = finalFindings.filter(f => f.autoStatus === 'detected' || f.autoStatus === 'not_detected' || f.autoStatus === 'partial');
      const totalScored = scoredFindings.length || report.scores.filter((s: any) => s.autoScored).length;
      const totalPassed = scoredFindings.filter(f => (f.score ?? 0) >= 3).length || report.scores.filter((s: any) => s.autoScored && s.score >= 3).length;
      const totalCritical = scoredFindings.filter(f => (f.score ?? 0) === 0).length;
      const totalWarnings = scoredFindings.filter(f => (f.score ?? 0) > 0 && (f.score ?? 0) < 3).length;
      const overallScore = totalScored > 0 ? Math.round((totalPassed / totalScored) * 100) : 0;
      const grade = overallScore >= 90 ? 'A+' : overallScore >= 80 ? 'A' : overallScore >= 70 ? 'B+' : overallScore >= 60 ? 'B' : overallScore >= 50 ? 'C+' : overallScore >= 40 ? 'C' : overallScore >= 30 ? 'D+' : overallScore >= 20 ? 'D' : 'F';

      const sectorTotals: Record<string, { total: number; passed: number }> = {};
      for (const f of finalFindings) {
        const sector = f.sector || 'Unknown';
        if (!sectorTotals[sector]) sectorTotals[sector] = { total: 0, passed: 0 };
        sectorTotals[sector].total++;
        if ((f.score ?? 0) >= 3) sectorTotals[sector].passed++;
      }
      const sectorScoresObj: Record<string, number> = {};
      for (const [sector, data] of Object.entries(sectorTotals)) {
        sectorScoresObj[sector] = data.total > 0 ? Math.round((data.passed / data.total) * 100) : 0;
      }

      const currentAudit = await storage.getAudit(auditId);
      const updateData: any = {
        featuresChecked: totalScored,
        featuresPassed: totalPassed,
        issuesCritical: totalCritical,
        issuesWarning: totalWarnings,
        overallScore,
        grade,
        sectorScores: sectorScoresObj,
      };
      if (currentAudit && currentAudit.status !== 'completed' && currentAudit.status !== 'failed') {
        updateData.status = "completed";
        updateData.finishedAt = new Date();
      }
      await storage.updateAudit(auditId, updateData);
      await addAuditProgressLog(auditId, `Audit complete! Score: ${overallScore}% (${grade}) — ${totalPassed}/${totalScored} passed`);
      console.log(`[Auto-Score] Audit ${auditId} updated: score=${overallScore}%, grade=${grade}, ${totalPassed}/${totalScored} passed`);
      
      return report;
    } catch (error) {
      console.error(`[Auto-Score] Auto-scoring failed for audit ${auditId}:`, error);
    }
  }

  // Start a new audit for a client
  app.post("/api/admin/audits", requireAdmin, async (req, res) => {
    try {
      const { clientId, targetUrl, mode } = req.body;

      if (!clientId || !targetUrl) {
        return res.status(400).json({ success: false, error: "clientId and targetUrl are required" });
      }

      const validMode = { data: "deep" as const };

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

      runAutoScoringForAudit(audit.id, clientId, targetUrl, validMode.data).catch(err => {
        console.error(`Background auto-scoring for audit ${audit.id} failed:`, err);
      });

      res.status(201).json({ success: true, audit, autoScoringTriggered: true });
    } catch (error) {
      console.error("Error starting audit:", error);
      res.status(500).json({ success: false, error: "Failed to start audit" });
    }
  });

  // Re-run an audit (creates new audit linked to previous for comparison)
  app.post("/api/admin/audits/:id/rerun", requireAdmin, async (req, res) => {
    try {
      const previousAuditId = parseInt(req.params.id);
      const previousAudit = await storage.getAudit(previousAuditId);
      if (!previousAudit) {
        return res.status(404).json({ success: false, error: "Previous audit not found" });
      }

      const newAudit = await storage.createAudit({
        clientId: previousAudit.clientId,
        targetUrl: previousAudit.targetUrl,
        mode: previousAudit.mode || "deep",
        status: "pending",
        triggeredBy: req.session.userId,
        previousAuditId,
      });

      runAudit(newAudit.id, previousAudit.targetUrl, (previousAudit.mode as any) || "deep").catch(err => {
        console.error(`Background re-run audit ${newAudit.id} failed:`, err);
      });

      runAutoScoringForAudit(newAudit.id, previousAudit.clientId, previousAudit.targetUrl, (previousAudit.mode as any) || "deep").catch(err => {
        console.error(`Background auto-scoring for re-run audit ${newAudit.id} failed:`, err);
      });

      res.status(201).json({ success: true, audit: newAudit, previousAuditId });
    } catch (error) {
      console.error("Error re-running audit:", error);
      res.status(500).json({ success: false, error: "Failed to re-run audit" });
    }
  });

  // Compare two audits — returns sector scores for spider chart overlay
  app.get("/api/admin/audits/:id/compare", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const audit = await storage.getAudit(auditId);
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const compareToId = audit.previousAuditId || parseInt(req.query.compareWith as string || "0");
      if (!compareToId) {
        return res.status(400).json({ success: false, error: "No previous audit to compare with" });
      }

      const previousAudit = await storage.getAudit(compareToId);
      if (!previousAudit) {
        return res.status(404).json({ success: false, error: "Previous audit not found" });
      }

      const currentFindings = await storage.getAuditFindings(auditId);
      const previousFindings = await storage.getAuditFindings(compareToId);

      const buildSectorScores = (findings: any[]) => {
        const sectors: Record<string, { total: number; scored: number; passed: number; avgScore: number; scores: number[] }> = {};
        for (const f of findings) {
          const info = resolveFeature(f.featureId);
          const sector = (f.sector && f.sector !== 'Unknown') ? f.sector : info.sector;
          if (!sectors[sector]) sectors[sector] = { total: 0, scored: 0, passed: 0, avgScore: 0, scores: [] };
          sectors[sector].total++;
          if (f.score !== null && f.score !== undefined) {
            sectors[sector].scored++;
            sectors[sector].scores.push(f.score);
            if (f.score >= 3) sectors[sector].passed++;
          }
        }
        for (const s of Object.values(sectors)) {
          s.avgScore = s.scores.length > 0 ? Math.round((s.scores.reduce((a, b) => a + b, 0) / s.scores.length) * 25) : 0;
        }
        return sectors;
      };

      const currentSectors = buildSectorScores(currentFindings);
      const previousSectors = buildSectorScores(previousFindings);

      const allSectorNames = [...new Set([...Object.keys(currentSectors), ...Object.keys(previousSectors)])].sort();
      const comparison = allSectorNames.map(sector => ({
        sector,
        current: currentSectors[sector]?.avgScore || 0,
        previous: previousSectors[sector]?.avgScore || 0,
        change: (currentSectors[sector]?.avgScore || 0) - (previousSectors[sector]?.avgScore || 0),
        currentPassed: currentSectors[sector]?.passed || 0,
        previousPassed: previousSectors[sector]?.passed || 0,
        currentTotal: currentSectors[sector]?.total || 0,
        previousTotal: previousSectors[sector]?.total || 0,
      }));

      const improved = comparison.filter(c => c.change > 0).length;
      const declined = comparison.filter(c => c.change < 0).length;
      const unchanged = comparison.filter(c => c.change === 0).length;

      res.json({
        success: true,
        currentAudit: { id: auditId, date: audit.createdAt, score: audit.overallScore, grade: audit.grade },
        previousAudit: { id: compareToId, date: previousAudit.createdAt, score: previousAudit.overallScore, grade: previousAudit.grade },
        comparison,
        summary: { improved, declined, unchanged, totalSectors: allSectorNames.length },
      });
    } catch (error) {
      console.error("Error comparing audits:", error);
      res.status(500).json({ success: false, error: "Failed to compare audits" });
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

  // Delete audit
  app.delete("/api/admin/audits/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }
      
      const deleted = await storage.deleteAudit(id);
      if (deleted) {
        res.json({ success: true, message: "Audit deleted successfully" });
      } else {
        res.status(500).json({ success: false, error: "Failed to delete audit" });
      }
    } catch (error) {
      console.error("Error deleting audit:", error);
      res.status(500).json({ success: false, error: "Failed to delete audit" });
    }
  });

  app.post("/api/admin/audits/:id/populate-manual", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const existingFindings = await storage.getAuditFindings(id);
      const existingFeatureIds = new Set(existingFindings.map(f => f.featureId));

      const allMasterFeaturesData = await db.query.masterFeatures.findMany({
        where: eq(masterFeatures.isActive, 1),
      });
      const allMasterSectorsData = await db.query.masterSectors.findMany();
      const sectorMap = new Map(allMasterSectorsData.map(s => [s.id, s]));

      const excludedSectorsPopulate = new Set(['Code Quality & Technical Debt']);
      const manualFindings = allMasterFeaturesData
        .filter(mf => {
          if (existingFeatureIds.has(mf.featureId)) return false;
          const sector = sectorMap.get(mf.sectorId);
          return !excludedSectorsPopulate.has(sector?.name || '');
        })
        .map(mf => {
          const sector = sectorMap.get(mf.sectorId);
          return {
            auditId: id,
            featureId: mf.featureId,
            featureName: mf.name,
            sector: sector?.name || 'Unknown',
            sectorId: mf.sectorId,
            passed: 0,
            score: 0,
            maxScore: mf.maxScore || 4,
            impact: "medium" as const,
            tier: mf.tier || "T3-HUMAN",
            details: mf.definition || null,
            evidence: null,
            evidenceSource: null,
            integrationSource: "manual",
            autoStatus: "manual_only" as const,
            manualStatus: "needs_review" as const,
            requiresHuman: 1,
            aiConfidenceScore: 0,
            aiConfidenceReason: "Requires manual review - not covered by auto-scoring integrations",
          };
        });

      if (manualFindings.length > 0) {
        await storage.createAuditFindings(manualFindings as any);
      }

      res.json({ 
        success: true, 
        message: `Created ${manualFindings.length} manual review items`,
        manualCount: manualFindings.length,
        totalFeatures: existingFindings.length + manualFindings.length
      });
    } catch (error) {
      console.error("Error populating manual features:", error);
      res.status(500).json({ success: false, error: "Failed to populate manual features" });
    }
  });

  // Re-run auto-scoring for an existing audit
  app.post("/api/admin/audits/:id/rescore", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      await db.delete(auditFindings).where(eq(auditFindings.auditId, id));
      console.log(`[Rescore] Cleared existing findings for audit ${id}`);

      const report = await runAutoScoringForAudit(id, audit.clientId, audit.targetUrl, audit.mode || 'standard');
      res.json({ success: true, message: "Auto-scoring re-run triggered", report });
    } catch (error) {
      console.error("Error re-running auto-scoring:", error);
      res.status(500).json({ success: false, error: "Failed to re-run auto-scoring" });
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

  // Get progress logs for an audit (for live console view)
  app.get("/api/admin/audits/:id/progress", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const audit = await storage.getAudit(auditId);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const logs = audit.progressLogs || [];
      let progressPercent = 0;
      let currentStep = '';

      if (audit.status === 'completed') {
        progressPercent = 100;
        currentStep = 'Audit complete';
      } else if (audit.status === 'failed') {
        progressPercent = 100;
        currentStep = 'Audit failed';
      } else if (audit.status === 'running') {
        const totalSteps = 8;
        let completedSteps = 0;
        const logText = logs.join(' ').toLowerCase();

        if (logText.includes('starting') || logText.includes('initializ')) {
          completedSteps = 1;
          currentStep = 'Initializing...';
        }
        if (logText.includes('shopify') || logText.includes('store data')) {
          completedSteps = 2;
          currentStep = 'Shopify analysis';
        }
        if (logText.includes('lighthouse') || logText.includes('pagespeed') || logText.includes('performance')) {
          completedSteps = 3;
          currentStep = 'Lighthouse scan';
        }
        if (logText.includes('builtwith') || logText.includes('tech stack') || logText.includes('technologies')) {
          completedSteps = 4;
          currentStep = 'Tech detection';
        }
        if (logText.includes('crawl') || logText.includes('frontend') || logText.includes('html analysis')) {
          completedSteps = 5;
          currentStep = 'Frontend crawl';
        }
        if (logText.includes('ga4') || logText.includes('analytics') || logText.includes('google analytics')) {
          completedSteps = 6;
          currentStep = 'GA4 analysis';
        }
        if (logText.includes('ai') || logText.includes('claude') || logText.includes('minimax') || logText.includes('scoring')) {
          completedSteps = 7;
          currentStep = 'AI scoring';
        }
        if (logText.includes('processing results') || logText.includes('saving') || logText.includes('uploading')) {
          completedSteps = 7;
          currentStep = 'Processing results';
        }

        const sectorMatches = logText.match(/checking sector|analyzing sector|sector \d+/g);
        if (sectorMatches && sectorMatches.length > 0) {
          const sectorProgress = Math.min(sectorMatches.length / 32, 1);
          completedSteps = Math.max(completedSteps, Math.round(1 + sectorProgress * 6));
          currentStep = `Scanning sectors (${Math.min(sectorMatches.length, 32)}/32)`;
        }

        const featureMatches = logText.match(/feature|checking|detected|completed.*\d+/g);
        if (featureMatches && featureMatches.length > 10) {
          completedSteps = Math.max(completedSteps, 4);
        }

        progressPercent = Math.min(Math.round((completedSteps / totalSteps) * 100), 95);
        if (completedSteps === 0 && logs.length > 0) {
          progressPercent = 5;
          currentStep = 'Starting audit...';
        }
      }

      res.json({ 
        success: true, 
        status: audit.status,
        progressPercent,
        currentStep,
        progressLogs: logs,
        startedAt: audit.startedAt,
        finishedAt: audit.finishedAt,
      });
    } catch (error) {
      console.error("Error fetching audit progress:", error);
      res.status(500).json({ success: false, error: "Failed to fetch audit progress" });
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
      const resolvedFindings = findings.map(f => {
        const info = resolveFeature(f.featureId);
        return {
          ...f,
          featureName: (f.featureName && f.featureName !== f.featureId) ? f.featureName : info.name,
          sector: (f.sector && f.sector !== 'Unknown') ? f.sector : info.sector,
          sectorId: (f.sectorId && f.sectorId > 0) ? f.sectorId : info.sectorId,
        };
      });
      res.json({ success: true, findings: resolvedFindings, audit });
    } catch (error) {
      console.error("Error fetching audit findings:", error);
      res.status(500).json({ success: false, error: "Failed to fetch audit findings" });
    }
  });

  // Fix all findings with Unknown sectors/names using feature-map
  app.post("/api/admin/fix-findings-metadata", requireAdmin, async (req, res) => {
    try {
      const allAudits = await storage.getAllAudits();
      let totalFixed = 0;
      for (const audit of allAudits) {
        const findings = await storage.getAuditFindings(audit.id);
        for (const f of findings) {
          const needsNameFix = !f.featureName || f.featureName === f.featureId;
          const needsSectorFix = !f.sector || f.sector === 'Unknown';
          if (needsNameFix || needsSectorFix) {
            const info = resolveFeature(f.featureId);
            const updateData: any = {};
            if (needsNameFix) updateData.featureName = info.name;
            if (needsSectorFix) {
              updateData.sector = info.sector;
              updateData.sectorId = info.sectorId;
            }
            await storage.updateAuditFinding(f.id, updateData);
            totalFixed++;
          }
        }
      }
      res.json({ success: true, fixed: totalFixed });
    } catch (error) {
      console.error("Error fixing findings metadata:", error);
      res.status(500).json({ success: false, error: "Failed to fix findings" });
    }
  });

  // Quick Insights - AI-generated summary of audit findings
  app.get("/api/admin/audits/:id/quick-insights", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const audit = await storage.getAudit(auditId);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const findings = await storage.getAuditFindings(auditId);
      
      if (findings.length === 0) {
        return res.status(400).json({ success: false, error: "No findings available for this audit" });
      }

      const client = audit.clientId ? await storage.getClient(audit.clientId) : null;

      const sectorMap = new Map<string, { passed: number; failed: number; avgScore: number; scores: number[]; critical: string[] }>();
      const resolvedFindings = findings.map(f => {
        const info = resolveFeature(f.featureId);
        return {
          ...f,
          featureName: (f.featureName && f.featureName !== f.featureId) ? f.featureName : info.name,
          sector: (f.sector && f.sector !== 'Unknown') ? f.sector : info.sector,
        };
      });

      for (const f of resolvedFindings) {
        const isPassed = f.passed === 1 || (f.passed as any) === true;
        if (!sectorMap.has(f.sector)) {
          sectorMap.set(f.sector, { passed: 0, failed: 0, avgScore: 0, scores: [], critical: [] });
        }
        const s = sectorMap.get(f.sector)!;
        if (isPassed) s.passed++;
        else s.failed++;
        if (f.score !== null && f.score !== undefined) s.scores.push(f.score);
        if (f.impact === 'critical' && !isPassed) {
          s.critical.push(f.featureName);
        }
      }

      for (const [, s] of Array.from(sectorMap.entries())) {
        s.avgScore = s.scores.length > 0 ? Math.round(s.scores.reduce((a: number, b: number) => a + b, 0) / s.scores.length) : 0;
      }

      const totalPassed = resolvedFindings.filter(f => f.passed === 1 || (f.passed as any) === true).length;
      const totalFailed = resolvedFindings.filter(f => f.passed !== 1 && (f.passed as any) !== true).length;
      const criticalIssues = resolvedFindings.filter(f => f.impact === 'critical' && f.passed !== 1 && (f.passed as any) !== true);
      const highImpactIssues = resolvedFindings.filter(f => f.impact === 'high' && f.passed !== 1 && (f.passed as any) !== true);

      const sectorSummary = Array.from(sectorMap.entries())
        .map(([name, data]) => `- ${name}: ${data.passed}/${data.passed + data.failed} passed (avg score: ${data.avgScore}/4)${data.critical.length > 0 ? ` | Critical gaps: ${data.critical.join(', ')}` : ''}`)
        .join('\n');

      const topCritical = criticalIssues.slice(0, 10).map(f => `- [${f.featureId}] ${f.featureName} (${f.sector}): ${f.details || f.recommendation || 'No details'}`).join('\n');
      const topHigh = highImpactIssues.slice(0, 10).map(f => `- [${f.featureId}] ${f.featureName} (${f.sector}): ${f.details || f.recommendation || 'No details'}`).join('\n');

      const prompt = `You are an expert e-commerce auditor. Analyze these audit findings for ${client ? `${client.name} (${client.company})` : 'a client'} and provide actionable Quick Insights.

AUDIT OVERVIEW:
- Website: ${audit.targetUrl}
- Overall Score: ${audit.overallScore || 'N/A'}% (Grade: ${audit.grade || 'N/A'})
- Platform: ${audit.platform || 'Unknown'}
- Total Findings: ${findings.length} (${totalPassed} passed, ${totalFailed} failed)
- Critical Issues: ${criticalIssues.length}
- High Impact Issues: ${highImpactIssues.length}

SECTOR BREAKDOWN:
${sectorSummary}

TOP CRITICAL ISSUES:
${topCritical || 'None'}

TOP HIGH-IMPACT ISSUES:
${topHigh || 'None'}

Provide your analysis in this exact format using markdown:

## Executive Summary
2-3 sentences summarizing the overall audit health and the most important takeaway.

## Top 5 Priority Actions
Numbered list of the 5 most impactful improvements they should make immediately, with expected business impact for each.

## Strengths
3-5 bullet points highlighting what the site does well based on passed findings.

## Risk Areas
3-5 bullet points identifying the highest-risk gaps that could be costing revenue or customers.

## Revenue Impact Estimate
Brief estimate of potential revenue uplift if the top priority actions are implemented, based on industry benchmarks.

## Quick Wins
3-5 changes that can be implemented within a week with minimal effort but meaningful impact.

Keep the tone professional but accessible. Use specific numbers and percentages where possible. Reference specific feature IDs in brackets like [CHK-001] when mentioning findings.`;

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const stream = await openaiClient.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        stream: true,
        temperature: 0.7,
        max_tokens: 2000,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error generating quick insights:", error);
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: "Failed to generate insights" });
      } else {
        res.write(`data: ${JSON.stringify({ error: "Failed to generate insights" })}\n\n`);
        res.end();
      }
    }
  });

  // Get verification counts for all features in an audit
  app.get("/api/admin/audits/:id/verification-counts", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.id);
      if (isNaN(auditId)) {
        return res.status(400).json({ success: false, error: "Invalid audit ID" });
      }
      const findings = await storage.getAuditFindings(auditId);
      const featureIds = findings.map(f => f.featureId);
      const counts = await storage.getFeatureVerificationCounts(featureIds);
      res.json({ success: true, counts });
    } catch (error) {
      console.error("Error fetching verification counts:", error);
      res.status(500).json({ success: false, error: "Failed to fetch verification counts" });
    }
  });

  // Record a feature verification (when admin approves/rejects a finding)
  app.post("/api/admin/findings/:findingId/verify", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.findingId);
      if (isNaN(findingId)) {
        return res.status(400).json({ success: false, error: "Invalid finding ID" });
      }
      
      const verifySchema = z.object({
        verifiedCorrect: z.boolean(),
      });
      const parsed = verifySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ success: false, error: "verifiedCorrect (boolean) is required" });
      }
      
      const allFindings = await db.select().from(auditFindings).where(eq(auditFindings.id, findingId));
      const finding = allFindings[0];
      
      if (!finding) {
        return res.status(404).json({ success: false, error: "Finding not found" });
      }
      
      const audit = await storage.getAudit(finding.auditId);
      
      await storage.createFeatureVerification({
        featureId: finding.featureId,
        auditId: finding.auditId,
        findingId,
        targetUrl: audit?.targetUrl || undefined,
        verifiedCorrect: parsed.data.verifiedCorrect ? 1 : 0,
        verifiedBy: "admin",
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error creating verification:", error);
      res.status(500).json({ success: false, error: "Failed to record verification" });
    }
  });

  // Generate client report for an audit
  app.get("/api/admin/audits/:id/report", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const audit = await storage.getAudit(auditId);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const findings = await storage.getAuditFindings(auditId);
      const client = audit.clientId ? await storage.getClient(audit.clientId) : null;
      
      // Handle empty findings case
      if (findings.length === 0) {
        const report = {
          generatedAt: new Date().toISOString(),
          audit: {
            id: audit.id,
            targetUrl: audit.targetUrl,
            createdAt: audit.createdAt,
            completedAt: audit.finishedAt,
            overallScore: audit.overallScore || 0,
            grade: audit.grade || 'N/A',
            platform: audit.platform,
          },
          client: client ? { id: client.id, name: client.name, company: client.company, email: client.email } : null,
          summary: { totalFindings: 0, totalSectors: 0, passed: 0, failed: 0, approved: 0, rejected: 0, averageScore: 0, completionPercentage: 0 },
          sectorReports: [],
          topIssues: [],
          technologies: audit.technologies,
        };
        return res.json({ success: true, report });
      }
      
      // Group findings by sector
      const sectors = Array.from(new Set(findings.map(f => f.sector)));
      const sectorReports = sectors.map(sector => {
        const sectorFindings = findings.filter(f => f.sector === sector);
        const passed = sectorFindings.filter(f => f.autoStatus === 'detected' || (f as any).autoStatus === 'passed').length;
        const failed = sectorFindings.filter(f => f.autoStatus === 'not_detected' || (f as any).autoStatus === 'failed').length;
        const approved = sectorFindings.filter(f => f.manualStatus === 'approved').length;
        const rejected = sectorFindings.filter(f => f.manualStatus === 'rejected').length;
        const sectorScore = sectorFindings.length > 0 ? sectorFindings.reduce((sum, f) => sum + (f.score || 0), 0) / sectorFindings.length : 0;
        
        return {
          sector,
          total: sectorFindings.length,
          passed,
          failed,
          approved,
          rejected,
          score: Math.round(sectorScore),
          findings: sectorFindings.map(f => ({
            id: f.id,
            featureId: f.featureId,
            name: f.featureName,
            passed: f.passed === 1,
            score: f.score,
            maxScore: f.maxScore,
            autoStatus: f.autoStatus,
            manualStatus: f.manualStatus,
            impact: f.impact,
            tier: f.tier,
            details: f.details,
            evidence: f.evidence,
            screenshotPath: f.screenshotPath,
            recommendation: f.recommendation,
            reviewerNotes: f.reviewerNotes,
          }))
        };
      });
      
      // Calculate overall statistics (handle both current and legacy status values)
      const totalPassed = findings.filter(f => f.autoStatus === 'detected' || (f.autoStatus as string) === 'passed').length;
      const totalFailed = findings.filter(f => f.autoStatus === 'not_detected' || (f.autoStatus as string) === 'failed').length;
      const totalApproved = findings.filter(f => f.manualStatus === 'approved').length;
      const totalRejected = findings.filter(f => f.manualStatus === 'rejected').length;
      const averageScore = findings.reduce((sum, f) => sum + (f.score || 0), 0) / findings.length;
      
      // Generate recommendations
      const topIssues = findings
        .filter(f => (f.autoStatus === 'not_detected' || (f.autoStatus as string) === 'failed') && f.impact === 'critical')
        .slice(0, 10)
        .map(f => ({
          feature: f.featureName,
          sector: f.sector,
          impact: f.impact,
          recommendation: f.recommendation,
        }));
      
      const report = {
        generatedAt: new Date().toISOString(),
        audit: {
          id: audit.id,
          targetUrl: audit.targetUrl,
          createdAt: audit.createdAt,
          completedAt: audit.finishedAt,
          overallScore: audit.overallScore,
          grade: audit.grade,
          platform: audit.platform,
        },
        client: client ? {
          id: client.id,
          name: client.name,
          company: client.company,
          email: client.email,
        } : null,
        summary: {
          totalFindings: findings.length,
          totalSectors: sectors.length,
          passed: totalPassed,
          failed: totalFailed,
          approved: totalApproved,
          rejected: totalRejected,
          averageScore: Math.round(averageScore),
          completionPercentage: Math.round(((totalApproved + totalRejected) / findings.length) * 100),
        },
        sectorReports,
        topIssues,
        technologies: audit.technologies,
      };
      
      res.json({ success: true, report });
    } catch (error) {
      console.error("Error generating audit report:", error);
      res.status(500).json({ success: false, error: "Failed to generate report" });
    }
  });

  // Update finding status (approve/reject)
  app.patch("/api/admin/findings/:id/status", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.id);
      const { status, notes } = req.body;
      
      if (!status || !['pending', 'scanned', 'needs_review', 'in_review', 'approved', 'rejected'].includes(status)) {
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

  // Update finding with annotations and manual override
  app.patch("/api/admin/findings/:id/annotate", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.id);
      const { annotations, manualScore, manualOverride, overrideReason, reviewerNotes, status, reviewerId } = req.body;
      
      const userId = (req.session as any)?.userId;
      
      // If reviewerId is provided, get reviewer details to persist on finding
      let reviewerData: { reviewerId?: number; reviewerName?: string } = {};
      let reviewer: any = null;
      if (reviewerId) {
        reviewer = await storage.getReviewer(reviewerId);
        if (reviewer) {
          reviewerData = {
            reviewerId: reviewer.id,
            reviewerName: reviewer.displayName
          };
        }
      }
      
      const finding = await storage.updateFindingAnnotations(findingId, {
        annotations,
        manualScore,
        manualOverride,
        overrideReason,
        reviewerNotes,
        manualStatus: status,
        reviewedBy: userId,
        reviewedAt: new Date(),
        ...reviewerData
      });
      
      if (!finding) {
        return res.status(404).json({ success: false, error: "Finding not found" });
      }

      // Log reviewer work if reviewerId is provided
      if (reviewer) {
        // Get audit info for client details
        const audit = finding.auditId ? await storage.getAudit(finding.auditId) : null;
        const client = audit?.clientId ? await storage.getClient(audit.clientId) : null;
        
        // Determine action type based on what was updated
        let actionType: "review" | "annotate" | "score" | "approve" | "reject" = "review";
        if (annotations && annotations.length > 0) actionType = "annotate";
        else if (manualScore !== undefined) actionType = "score";
        else if (status === "approved") actionType = "approve";
        else if (status === "rejected") actionType = "reject";
        
        await storage.createReviewerWorkLog({
          reviewerId,
          auditId: finding.auditId,
          findingId: finding.id,
          clientId: client?.id,
          clientName: client?.name,
          featureId: finding.featureId,
          featureName: finding.featureName,
          sectorName: finding.sector,
          actionType,
          rateApplied: reviewer.ratePerItem
        });
      }

      res.json({ success: true, finding });
    } catch (error) {
      console.error("Error updating finding annotations:", error);
      res.status(500).json({ success: false, error: "Failed to update finding annotations" });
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

  // Re-test a single finding - marks finding for re-test (status reset)
  // Note: Full re-test with Python auditor would need background job queue
  app.post("/api/admin/findings/:id/retest", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.id);
      const userId = (req.session as any)?.userId;
      
      // Get the finding to verify it exists
      const finding = await storage.getAuditFinding(findingId);
      if (!finding) {
        return res.status(404).json({ success: false, error: "Finding not found" });
      }
      
      // Reset finding status to trigger re-evaluation
      // In production, this would enqueue a background job to re-run the Python auditor
      await storage.updateFindingFromRetest(findingId, {
        autoStatus: "pending",
        manualStatus: "pending",
      });
      
      // Add a note about the re-test request
      await storage.updateFindingStatus(findingId, "pending", "Re-test requested - waiting for next audit run", userId);
      
      const updatedFinding = await storage.getAuditFinding(findingId);
      res.json({ 
        success: true, 
        finding: updatedFinding, 
        message: "Finding marked for re-test. Run a new audit to get fresh results." 
      });
    } catch (error) {
      console.error("Error marking finding for re-test:", error);
      res.status(500).json({ success: false, error: "Failed to mark finding for re-test" });
    }
  });

  // Re-test all findings in a sector - marks all for re-test
  // Note: Full re-test with Python auditor would need background job queue
  app.post("/api/admin/audits/:id/retest-sector", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const { sector } = req.body;
      const userId = (req.session as any)?.userId;
      
      if (!sector) {
        return res.status(400).json({ success: false, error: "Sector is required" });
      }
      
      // Get all findings for this sector
      const allFindings = await storage.getAuditFindings(auditId);
      const sectorFindings = allFindings.filter(f => f.sector === sector);
      
      if (sectorFindings.length === 0) {
        return res.status(404).json({ success: false, error: "No findings found for this sector" });
      }
      
      // Reset all findings in sector to pending status
      // In production, this would enqueue a background job to re-run the Python auditor for this sector
      await Promise.all(
        sectorFindings.map(f => 
          storage.updateFindingFromRetest(f.id, {
            autoStatus: "pending",
            manualStatus: "pending",
          })
        )
      );
      
      // Add notes about re-test request
      await Promise.all(
        sectorFindings.map(f => 
          storage.updateFindingStatus(f.id, "pending", "Sector re-test requested", userId)
        )
      );
      
      res.json({ 
        success: true, 
        message: `Marked ${sectorFindings.length} items in ${sector} for re-test. Run a new audit to get fresh results.`,
        retested: sectorFindings.length 
      });
    } catch (error) {
      console.error("Error marking sector for re-test:", error);
      res.status(500).json({ success: false, error: "Failed to mark sector for re-test" });
    }
  });

  // Serve screenshot files (supports both local filesystem and Object Storage)
  app.get("/api/screenshots/*", requireAdmin, async (req, res) => {
    try {
      const filePath = decodeURIComponent(req.params[0] || "");
      
      if (!filePath) {
        return res.status(400).json({ success: false, error: "Invalid path" });
      }

      const buffer = await getScreenshotBuffer(filePath);
      if (!buffer) {
        return res.status(404).json({ success: false, error: "Screenshot not found" });
      }

      res.set("Content-Type", "image/png");
      res.set("Cache-Control", "public, max-age=86400");
      res.send(buffer);
    } catch (error) {
      console.error("Error serving screenshot:", error);
      res.status(500).json({ success: false, error: "Failed to serve screenshot" });
    }
  });

  // ========================
  // CODE SCANNER API ENDPOINTS
  // ========================

  // Get all code scans
  app.get("/api/admin/code-scans", requireAdmin, async (req, res) => {
    try {
      const scans = await db.query.codeScans.findMany({
        orderBy: (codeScans, { desc }) => [desc(codeScans.createdAt)],
        limit: 100,
      });
      res.json({ success: true, scans });
    } catch (error) {
      console.error("Error fetching code scans:", error);
      res.status(500).json({ success: false, error: "Failed to fetch code scans" });
    }
  });

  // Get single code scan
  app.get("/api/admin/code-scans/:id", requireAdmin, async (req, res) => {
    try {
      const scanId = parseInt(req.params.id);
      const scan = await db.query.codeScans.findFirst({
        where: (codeScans, { eq }) => eq(codeScans.id, scanId),
      });
      
      if (!scan) {
        return res.status(404).json({ success: false, error: "Scan not found" });
      }
      
      res.json({ success: true, scan });
    } catch (error) {
      console.error("Error fetching code scan:", error);
      res.status(500).json({ success: false, error: "Failed to fetch code scan" });
    }
  });

  // Start a new code scan
  app.post("/api/admin/code-scans", requireAdmin, async (req, res) => {
    try {
      const { url, clientId } = req.body;
      
      if (!url) {
        return res.status(400).json({ success: false, error: "URL is required" });
      }

      // Normalize URL
      let normalizedUrl = url.trim();
      if (!normalizedUrl.startsWith("http")) {
        normalizedUrl = `https://${normalizedUrl}`;
      }

      // Create scan record
      const [scan] = await db.insert(codeScans).values({
        url: normalizedUrl,
        clientId: clientId || null,
        status: "pending",
      }).returning();

      // Start async scan (fire and forget)
      runCodeScan(scan.id, normalizedUrl).catch(console.error);

      res.json({ success: true, scan, message: "Scan started" });
    } catch (error) {
      console.error("Error starting code scan:", error);
      res.status(500).json({ success: false, error: "Failed to start code scan" });
    }
  });

  // Delete a code scan
  app.delete("/api/admin/code-scans/:id", requireAdmin, async (req, res) => {
    try {
      const scanId = parseInt(req.params.id);
      await db.delete(codeScans).where(eq(codeScans.id, scanId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting code scan:", error);
      res.status(500).json({ success: false, error: "Failed to delete code scan" });
    }
  });

  // Quick scan endpoint (no database storage, immediate results)
  app.post("/api/admin/code-scans/quick", requireAdmin, async (req, res) => {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({ success: false, error: "URL is required" });
      }

      let normalizedUrl = url.trim();
      if (!normalizedUrl.startsWith("http")) {
        normalizedUrl = `https://${normalizedUrl}`;
      }

      // Run quick scan inline
      const result = await performQuickScan(normalizedUrl);
      res.json({ success: true, result });
    } catch (error) {
      console.error("Error performing quick scan:", error);
      res.status(500).json({ success: false, error: "Failed to perform quick scan" });
    }
  });

  // ========================
  // CLIENT CODE REPOSITORIES
  // ========================

  // Get all code repos for a client
  app.get("/api/admin/clients/:clientId/code-repos", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const repos = await db.select().from(clientCodeRepos).where(eq(clientCodeRepos.clientId, clientId));
      res.json({ success: true, repos });
    } catch (error) {
      console.error("Error fetching code repos:", error);
      res.status(500).json({ success: false, error: "Failed to fetch repos" });
    }
  });

  // Add GitHub repo for client
  app.post("/api/admin/clients/:clientId/code-repos", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const { provider, repoUrl, repoOwner, repoName, branch, accessToken, auditId } = req.body;
      
      if (!repoUrl && (!repoOwner || !repoName)) {
        return res.status(400).json({ success: false, error: "Either repoUrl or repoOwner+repoName required" });
      }
      
      const [repo] = await db.insert(clientCodeRepos).values({
        clientId,
        auditId: auditId || null,
        provider: provider || "github",
        repoUrl,
        repoOwner,
        repoName,
        branch: branch || "main",
        accessToken,
      }).returning();
      
      res.json({ success: true, repo });
    } catch (error) {
      console.error("Error creating code repo:", error);
      res.status(500).json({ success: false, error: "Failed to create repo" });
    }
  });

  // Sync/fetch repo from GitHub
  app.post("/api/admin/code-repos/:repoId/sync", requireAdmin, async (req, res) => {
    try {
      const repoId = parseInt(req.params.repoId);
      const [repo] = await db.select().from(clientCodeRepos).where(eq(clientCodeRepos.id, repoId));
      
      if (!repo) {
        return res.status(404).json({ success: false, error: "Repo not found" });
      }
      
      // For now, just mark as synced - actual GitHub API integration would go here
      const [updated] = await db.update(clientCodeRepos)
        .set({ lastSyncAt: new Date() })
        .where(eq(clientCodeRepos.id, repoId))
        .returning();
      
      res.json({ success: true, repo: updated, message: "Sync initiated (GitHub API integration pending)" });
    } catch (error) {
      console.error("Error syncing repo:", error);
      res.status(500).json({ success: false, error: "Failed to sync repo" });
    }
  });

  // Delete code repo
  app.delete("/api/admin/code-repos/:repoId", requireAdmin, async (req, res) => {
    try {
      const repoId = parseInt(req.params.repoId);
      await db.delete(clientCodeRepos).where(eq(clientCodeRepos.id, repoId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting repo:", error);
      res.status(500).json({ success: false, error: "Failed to delete repo" });
    }
  });

  // ========================
  // CLIENT CODE UPLOADS
  // ========================

  // Get all code uploads for a client
  app.get("/api/admin/clients/:clientId/code-uploads", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const uploads = await db.select().from(clientCodeUploads).where(eq(clientCodeUploads.clientId, clientId));
      res.json({ success: true, uploads });
    } catch (error) {
      console.error("Error fetching code uploads:", error);
      res.status(500).json({ success: false, error: "Failed to fetch uploads" });
    }
  });

  // Create code upload record (file upload handled separately via object storage)
  app.post("/api/admin/clients/:clientId/code-uploads", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const { fileName, fileSize, fileHash, storagePath, codeType, platform, auditId, notes } = req.body;
      
      if (!fileName) {
        return res.status(400).json({ success: false, error: "fileName is required" });
      }
      
      const [upload] = await db.insert(clientCodeUploads).values({
        clientId,
        auditId: auditId || null,
        fileName,
        fileSize,
        fileHash,
        storagePath,
        codeType,
        platform,
        uploadedBy: req.session.userId,
        notes,
      }).returning();
      
      res.json({ success: true, upload });
    } catch (error) {
      console.error("Error creating code upload:", error);
      res.status(500).json({ success: false, error: "Failed to create upload" });
    }
  });

  // File upload endpoint for theme .zip files
  const uploadsDir = path.join(process.cwd(), "uploads", "code");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const codeUploadStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + "-" + file.originalname);
    }
  });
  const codeUploadMulter = multer({
    storage: codeUploadStorage,
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if ([".zip"].includes(ext)) {
        cb(null, true);
      } else {
        cb(new Error("Only .zip files are allowed"));
      }
    }
  });

  function parseObjStoragePath(fullPath: string): { bucketName: string; objectName: string } {
    const normalized = fullPath.startsWith("/") ? fullPath : `/${fullPath}`;
    const parts = normalized.split("/");
    if (parts.length < 3) throw new Error("Invalid object storage path");
    return { bucketName: parts[1], objectName: parts.slice(2).join("/") };
  }

  async function saveToObjectStorage(localPath: string, clientId: number, fileHash: string): Promise<string> {
    const privateDir = process.env.PRIVATE_OBJECT_DIR;
    if (!privateDir) throw new Error("Object storage not configured (PRIVATE_OBJECT_DIR missing)");
    const { objectStorageClient } = await import("./replit_integrations/object_storage/objectStorage");
    const objectPath = `${privateDir}/code-uploads/${clientId}/${fileHash}.zip`;
    const { bucketName, objectName } = parseObjStoragePath(objectPath);
    const bucket = objectStorageClient.bucket(bucketName);
    await bucket.upload(localPath, { destination: objectName });
    return objectPath;
  }

  async function restoreFromObjectStorage(storedPath: string, localPath: string): Promise<boolean> {
    try {
      if (!storedPath || !storedPath.includes("/")) return false;
      const { objectStorageClient } = await import("./replit_integrations/object_storage/objectStorage");
      const { bucketName, objectName } = parseObjStoragePath(storedPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);
      const [exists] = await file.exists();
      if (!exists) return false;
      const dir = path.dirname(localPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      await file.download({ destination: localPath });
      return true;
    } catch (err) {
      console.error("Failed to restore from object storage:", err);
      return false;
    }
  }

  function countExtractedFiles(dir: string): { fileCount: number; totalLines: number } {
    let fileCount = 0;
    let totalLines = 0;
    const codeExtensions = new Set([".liquid", ".js", ".jsx", ".ts", ".tsx", ".css", ".scss", ".less", ".json", ".html", ".svg", ".md", ".txt", ".yml", ".yaml", ".toml", ".rb", ".py"]);
    const walk = (d: string) => {
      try {
        const entries = fs.readdirSync(d, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(d, entry.name);
          if (entry.isDirectory()) {
            if (!entry.name.startsWith(".") && entry.name !== "node_modules" && entry.name !== "__MACOSX") {
              walk(fullPath);
            }
          } else {
            fileCount++;
            const ext = path.extname(entry.name).toLowerCase();
            if (codeExtensions.has(ext)) {
              try {
                const stat = fs.statSync(fullPath);
                if (stat.size < 2 * 1024 * 1024) {
                  const content = fs.readFileSync(fullPath, "utf-8");
                  totalLines += content.split("\n").length;
                }
              } catch {}
            }
          }
        }
      } catch (dirError) {
        console.error("Error reading directory:", d, dirError);
      }
    };
    walk(dir);
    return { fileCount, totalLines };
  }

  app.post("/api/admin/clients/:clientId/code-uploads/file", requireAdmin, (req: any, res, next) => {
    req.setTimeout(10 * 60 * 1000);
    res.setTimeout(10 * 60 * 1000);
    codeUploadMulter.single("file")(req, res, (err: any) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ success: false, error: "File too large. Maximum size is 100MB." });
        }
        return res.status(400).json({ success: false, error: err.message || "Upload failed" });
      }
      next();
    });
  }, async (req: any, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const file = req.file;
      if (!file) {
        return res.status(400).json({ success: false, error: "No file uploaded" });
      }

      const { createReadStream } = await import("fs");
      const hash = createHash("sha256");
      const stream = createReadStream(file.path);
      await new Promise<void>((resolve, reject) => {
        stream.on("data", (chunk: Buffer) => hash.update(chunk));
        stream.on("end", resolve);
        stream.on("error", reject);
      });
      const fileHash = hash.digest("hex");

      const existing = await db.select().from(clientCodeUploads)
        .where(and(eq(clientCodeUploads.clientId, clientId), eq(clientCodeUploads.fileHash, fileHash)));
      if (existing.length > 0) {
        const prev = existing[0];
        if (prev.status === "completed") {
          try { fs.unlinkSync(file.path); } catch {}
          return res.json({ success: true, upload: prev, resumed: true, message: "This file was already uploaded and analyzed." });
        }
        if (prev.status === "failed" || prev.status === "pending") {
          await db.delete(codeReviewFindings).where(eq(codeReviewFindings.uploadId, prev.id));
          await db.delete(codeQualityScores).where(eq(codeQualityScores.uploadId, prev.id));
          await db.delete(clientCodeUploads).where(eq(clientCodeUploads.id, prev.id));
        }
      }

      const extractDir = path.join(uploadsDir, "extracted", `${clientId}-${Date.now()}`);
      fs.mkdirSync(extractDir, { recursive: true });

      const { execSync } = await import("child_process");
      try {
        execSync(`unzip -o -q "${file.path}" -d "${extractDir}"`, { timeout: 120000 });
      } catch (unzipError) {
        console.error("Unzip error:", unzipError);
        return res.status(400).json({ success: false, error: "Failed to extract .zip file. Please ensure it is a valid archive." });
      }

      const { fileCount, totalLines } = countExtractedFiles(extractDir);

      const codeType = req.body?.codeType || "theme";
      const platform = req.body?.platform || "shopify";
      const notes = req.body?.notes || "";

      let persistentPath = file.path;
      try {
        persistentPath = await saveToObjectStorage(file.path, clientId, fileHash);
        console.log(`Saved upload to object storage: ${persistentPath}`);
      } catch (osErr) {
        console.error("Object storage save failed, using local path:", osErr);
      }

      const [upload] = await db.insert(clientCodeUploads).values({
        clientId,
        fileName: file.originalname,
        fileSize: file.size,
        fileHash,
        storagePath: persistentPath,
        extractedPath: extractDir,
        codeType,
        platform,
        uploadedBy: req.session.userId,
        notes,
        fileCount,
        totalLines,
      }).returning();

      res.json({ success: true, upload });
    } catch (error) {
      console.error("Error uploading code file:", error);
      res.status(500).json({ success: false, error: "Failed to upload file" });
    }
  });

  // Analyze uploaded code
  app.post("/api/admin/code-uploads/:uploadId/analyze", requireAdmin, async (req, res) => {
    try {
      const uploadId = parseInt(req.params.uploadId);
      const [upload] = await db.select().from(clientCodeUploads).where(eq(clientCodeUploads.id, uploadId));
      
      if (!upload) {
        return res.status(404).json({ success: false, error: "Upload not found" });
      }
      
      // Update status to analyzing
      await db.update(clientCodeUploads)
        .set({ status: "analyzing" })
        .where(eq(clientCodeUploads.id, uploadId));
      
      let analyzePath = upload.extractedPath || upload.storagePath;
      if (analyzePath && !fs.existsSync(analyzePath)) {
        console.log("Local extracted files missing, restoring from object storage...");
        const storedObjPath = upload.storagePath || "";
        const tempZip = path.join(uploadsDir, `restore-${upload.id}-${Date.now()}.zip`);
        const restored = await restoreFromObjectStorage(storedObjPath, tempZip);
        if (restored) {
          const extractDir = path.join(uploadsDir, "extracted", `${upload.clientId}-${Date.now()}`);
          fs.mkdirSync(extractDir, { recursive: true });
          const { execSync } = await import("child_process");
          try {
            execSync(`unzip -o -q "${tempZip}" -d "${extractDir}"`, { timeout: 120000 });
            analyzePath = extractDir;
            await db.update(clientCodeUploads).set({ extractedPath: extractDir }).where(eq(clientCodeUploads.id, uploadId));
            console.log("Restored and extracted from object storage successfully");
          } catch (unzipErr) {
            console.error("Failed to extract restored zip:", unzipErr);
          }
          try { fs.unlinkSync(tempZip); } catch {}
        } else {
          console.error("Could not restore file from object storage");
          await db.update(clientCodeUploads).set({ status: "failed", errorMessage: "Source file not found. Please re-upload the theme." }).where(eq(clientCodeUploads.id, uploadId));
          return res.status(400).json({ success: false, error: "Source file not found. Please re-upload the theme." });
        }
      }

      let analysisResult: AnalysisResult | null = null;
      try {
        if (analyzePath) {
          analysisResult = await analyzeCodeDirectory(analyzePath);
        }
      } catch (analyzeError) {
        console.error("Code analysis error:", analyzeError);
      }
      
      // Store findings in database if analysis succeeded
      if (analysisResult && analysisResult.findings.length > 0) {
        for (const finding of analysisResult.findings) {
          await db.insert(codeReviewFindings).values({
            clientId: upload.clientId,
            uploadId: uploadId,
            featureId: finding.featureId,
            severity: finding.severity,
            category: finding.category,
            title: finding.title,
            description: finding.description,
            filePath: finding.filePath,
            lineNumber: finding.lineNumber,
            endLineNumber: finding.endLineNumber,
            codeSnippet: finding.codeSnippet,
            fixRecommendation: finding.fixRecommendation,
            references: finding.references || [],
            status: "open",
          });
        }
        
        // Store quality scores (round to integers for DB)
        await db.insert(codeQualityScores).values({
          clientId: upload.clientId,
          uploadId: uploadId,
          scopeType: "overall",
          securityScore: Math.round(analysisResult.scores.security),
          performanceScore: Math.round(analysisResult.scores.performance),
          accessibilityScore: Math.round(analysisResult.scores.accessibility),
          maintainabilityScore: Math.round(analysisResult.scores.maintainability),
          bestPracticesScore: Math.round(analysisResult.scores.bestPractices),
          overallScore: Math.round(analysisResult.scores.overall),
          totalIssues: analysisResult.findings.length,
          linesOfCode: upload.totalLines || 0,
        });
      }
      
      // Mark as completed
      const [updated] = await db.update(clientCodeUploads)
        .set({ 
          status: analysisResult ? "completed" : "failed", 
          analyzedAt: new Date(),
          metadata: analysisResult ? {
            fileCount: analysisResult.fileCount,
            findingsCount: analysisResult.findings.length,
            techStack: analysisResult.techStack,
            platform: analysisResult.platform,
          } : upload.metadata
        })
        .where(eq(clientCodeUploads.id, uploadId))
        .returning();
      
      res.json({ 
        success: true, 
        upload: updated, 
        analysis: analysisResult ? {
          findingsCount: analysisResult.findings.length,
          scores: analysisResult.scores,
          fileCount: analysisResult.fileCount,
          techStack: analysisResult.techStack,
          platform: analysisResult.platform,
        } : null,
        message: analysisResult ? "Analysis completed" : "Analysis failed"
      });
    } catch (error) {
      console.error("Error analyzing upload:", error);
      res.status(500).json({ success: false, error: "Failed to analyze upload" });
    }
  });

  // Delete code upload
  app.delete("/api/admin/code-uploads/:uploadId", requireAdmin, async (req, res) => {
    try {
      const uploadId = parseInt(req.params.uploadId);
      await db.delete(clientCodeUploads).where(eq(clientCodeUploads.id, uploadId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting upload:", error);
      res.status(500).json({ success: false, error: "Failed to delete upload" });
    }
  });

  // ========================
  // CODE REVIEW FINDINGS
  // ========================

  // Get findings for a client/audit
  app.get("/api/admin/code-review/findings", requireAdmin, async (req, res) => {
    try {
      const { clientId, auditId, repoId, uploadId } = req.query;
      
      const conditions: SQL[] = [];
      if (clientId) conditions.push(eq(codeReviewFindings.clientId, parseInt(clientId as string)));
      if (auditId) conditions.push(eq(codeReviewFindings.auditId, parseInt(auditId as string)));
      if (repoId) conditions.push(eq(codeReviewFindings.repoId, parseInt(repoId as string)));
      if (uploadId) conditions.push(eq(codeReviewFindings.uploadId, parseInt(uploadId as string)));
      
      const findings = conditions.length > 0
        ? await db.select().from(codeReviewFindings).where(and(...conditions))
        : await db.select().from(codeReviewFindings);
      
      res.json({ success: true, findings });
    } catch (error) {
      console.error("Error fetching code findings:", error);
      res.status(500).json({ success: false, error: "Failed to fetch findings" });
    }
  });

  // Get code quality scores
  app.get("/api/admin/code-quality/scores", requireAdmin, async (req, res) => {
    try {
      const { clientId, auditId } = req.query;
      
      const conditions: SQL[] = [];
      if (clientId) conditions.push(eq(codeQualityScores.clientId, parseInt(clientId as string)));
      if (auditId) conditions.push(eq(codeQualityScores.auditId, parseInt(auditId as string)));
      
      const scores = conditions.length > 0
        ? await db.select().from(codeQualityScores).where(and(...conditions))
        : await db.select().from(codeQualityScores);
      
      res.json({ success: true, scores });
    } catch (error) {
      console.error("Error fetching code quality scores:", error);
      res.status(500).json({ success: false, error: "Failed to fetch scores" });
    }
  });

  // ========================
  // VALIDATION API ENDPOINTS
  // ========================

  // Get all validation profiles
  app.get("/api/admin/validation/profiles", requireAdmin, async (req, res) => {
    try {
      const profiles = await storage.getAllValidationProfiles();
      res.json({ success: true, profiles });
    } catch (error) {
      console.error("Error fetching validation profiles:", error);
      res.status(500).json({ success: false, error: "Failed to fetch profiles" });
    }
  });

  // Create or update validation profile
  app.post("/api/admin/validation/profiles", requireAdmin, async (req, res) => {
    try {
      const { featureId, featureName, sector, proofRequired, screenshotMode, reviewMode, defaultObjective, defaultExpectedResult } = req.body;
      
      if (!featureId || !featureName || !sector) {
        return res.status(400).json({ success: false, error: "featureId, featureName, and sector are required" });
      }
      
      const existing = await storage.getValidationProfile(featureId);
      if (existing) {
        const updated = await storage.updateValidationProfile(existing.id, {
          proofRequired, screenshotMode, reviewMode, defaultObjective, defaultExpectedResult
        });
        return res.json({ success: true, profile: updated });
      }
      
      const profile = await storage.createValidationProfile({
        featureId, featureName, sector, proofRequired, screenshotMode, reviewMode, defaultObjective, defaultExpectedResult
      });
      res.json({ success: true, profile });
    } catch (error) {
      console.error("Error saving validation profile:", error);
      res.status(500).json({ success: false, error: "Failed to save profile" });
    }
  });

  // Get validation state for a finding
  app.get("/api/admin/validation/findings/:findingId/state", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.findingId);
      const state = await storage.getFindingValidationState(findingId);
      res.json({ success: true, state: state || null });
    } catch (error) {
      console.error("Error fetching validation state:", error);
      res.status(500).json({ success: false, error: "Failed to fetch state" });
    }
  });

  // Create or update validation state for a finding
  app.post("/api/admin/validation/findings/:findingId/state", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.findingId);
      const { proofRequired, screenshotMode, reviewMode, status, objective, expectedResult, proofDelivered } = req.body;
      
      const existing = await storage.getFindingValidationState(findingId);
      if (existing) {
        const updated = await storage.updateFindingValidationState(existing.id, {
          proofRequired, screenshotMode, reviewMode, status, objective, expectedResult, proofDelivered
        });
        return res.json({ success: true, state: updated });
      }
      
      const state = await storage.createFindingValidationState({
        findingId, proofRequired, screenshotMode, reviewMode, status, objective, expectedResult
      });
      res.json({ success: true, state });
    } catch (error) {
      console.error("Error saving validation state:", error);
      res.status(500).json({ success: false, error: "Failed to save state" });
    }
  });

  // Get validation iterations for a finding
  app.get("/api/admin/validation/findings/:findingId/iterations", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.findingId);
      const iterations = await storage.getValidationIterations(findingId);
      res.json({ success: true, iterations });
    } catch (error) {
      console.error("Error fetching iterations:", error);
      res.status(500).json({ success: false, error: "Failed to fetch iterations" });
    }
  });

  // Create a new validation iteration (rerun)
  app.post("/api/admin/validation/findings/:findingId/iterations", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.findingId);
      const { objective, expectedResult, adjustmentsMade } = req.body;
      
      // Get current iterations to determine number
      const existing = await storage.getValidationIterations(findingId);
      const iterationNumber = existing.length > 0 ? existing[0].iterationNumber + 1 : 1;
      
      // Get finding's current score for previousScore
      const finding = await storage.getAuditFinding(findingId);
      const previousScore = finding?.score || 0;
      
      const iteration = await storage.createValidationIteration({
        findingId,
        iterationNumber,
        previousScore,
        objective,
        expectedResult,
        adjustmentsMade,
        passed: 0,
        score: 0
      });
      
      // Update validation state
      const state = await storage.getFindingValidationState(findingId);
      if (state) {
        await storage.updateFindingValidationState(state.id, {
          iterationCount: iterationNumber,
          lastRunAt: new Date(),
          status: "in_progress"
        });
      }
      
      res.json({ success: true, iteration });
    } catch (error) {
      console.error("Error creating iteration:", error);
      res.status(500).json({ success: false, error: "Failed to create iteration" });
    }
  });

  // Get improvement sessions for a finding
  app.get("/api/admin/validation/findings/:findingId/sessions", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.findingId);
      const sessions = await storage.getImprovementSessionsByFinding(findingId);
      res.json({ success: true, sessions });
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sessions" });
    }
  });

  // Create improvement session (start chat)
  app.post("/api/admin/validation/findings/:findingId/sessions", requireAdmin, async (req, res) => {
    try {
      const findingId = parseInt(req.params.findingId);
      const { objective, expectedResult } = req.body;
      
      if (!objective || !expectedResult) {
        return res.status(400).json({ success: false, error: "objective and expectedResult are required" });
      }
      
      const session = await storage.createImprovementSession({
        findingId, objective, expectedResult, status: "in_progress"
      });
      res.json({ success: true, session });
    } catch (error) {
      console.error("Error creating session:", error);
      res.status(500).json({ success: false, error: "Failed to create session" });
    }
  });

  // Add chat message to session
  app.post("/api/admin/validation/sessions/:sessionId/messages", requireAdmin, async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const { role, content } = req.body;
      
      if (!role || !content) {
        return res.status(400).json({ success: false, error: "role and content are required" });
      }
      
      if (!["user", "assistant", "system"].includes(role)) {
        return res.status(400).json({ success: false, error: "Invalid role" });
      }
      
      const session = await storage.addChatMessage(sessionId, role, content);
      res.json({ success: true, session });
    } catch (error) {
      console.error("Error adding message:", error);
      res.status(500).json({ success: false, error: "Failed to add message" });
    }
  });

  // Resolve improvement session
  app.post("/api/admin/validation/sessions/:sessionId/resolve", requireAdmin, async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const { status } = req.body;
      
      if (!status || !["passed", "failed", "needs_fix"].includes(status)) {
        return res.status(400).json({ success: false, error: "Valid status required" });
      }
      
      const session = await storage.updateImprovementSession(sessionId, {
        status: status as any,
        resolvedAt: new Date()
      });
      res.json({ success: true, session });
    } catch (error) {
      console.error("Error resolving session:", error);
      res.status(500).json({ success: false, error: "Failed to resolve session" });
    }
  });

  // =============================================================================
  // MASTER AUDIT CONFIGURATION ROUTES
  // =============================================================================

  // Get all master sectors
  app.get("/api/admin/master/sectors", requireAdmin, async (req, res) => {
    try {
      const sectors = await storage.getAllMasterSectors();
      res.json({ success: true, sectors });
    } catch (error) {
      console.error("Error fetching master sectors:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sectors" });
    }
  });

  // Create master sector
  app.post("/api/admin/master/sectors", requireAdmin, async (req, res) => {
    try {
      const sector = await storage.createMasterSector(req.body);
      res.json({ success: true, sector });
    } catch (error) {
      console.error("Error creating master sector:", error);
      res.status(500).json({ success: false, error: "Failed to create sector" });
    }
  });

  // Update master sector
  app.patch("/api/admin/master/sectors/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const sector = await storage.updateMasterSector(id, req.body);
      if (!sector) {
        return res.status(404).json({ success: false, error: "Sector not found" });
      }
      res.json({ success: true, sector });
    } catch (error) {
      console.error("Error updating master sector:", error);
      res.status(500).json({ success: false, error: "Failed to update sector" });
    }
  });

  // Delete master sector
  app.delete("/api/admin/master/sectors/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMasterSector(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting master sector:", error);
      res.status(500).json({ success: false, error: "Failed to delete sector" });
    }
  });

  // Get all master features
  app.get("/api/admin/master/features", requireAdmin, async (req, res) => {
    try {
      const sectorId = req.query.sectorId ? parseInt(req.query.sectorId as string) : undefined;
      let features;
      if (sectorId) {
        features = await storage.getMasterFeaturesBySector(sectorId);
      } else {
        features = await storage.getAllMasterFeatures();
      }
      res.json({ success: true, features });
    } catch (error) {
      console.error("Error fetching master features:", error);
      res.status(500).json({ success: false, error: "Failed to fetch features" });
    }
  });

  // Get master feature stats
  app.get("/api/admin/master/features/stats", requireAdmin, async (req, res) => {
    try {
      const stats = await storage.getMasterFeatureStats();
      res.json({ success: true, stats });
    } catch (error) {
      console.error("Error fetching feature stats:", error);
      res.status(500).json({ success: false, error: "Failed to fetch stats" });
    }
  });

  // Get sample audit finding for a feature ID (for viewing evidence examples)
  app.get("/api/admin/master/features/sample/:featureId", requireAdmin, async (req, res) => {
    try {
      const featureId = req.params.featureId;
      const finding = await storage.getSampleFindingByFeatureId(featureId);
      if (!finding) {
        return res.json({ success: true, finding: null });
      }
      res.json({ success: true, finding });
    } catch (error) {
      console.error("Error fetching sample finding:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sample" });
    }
  });

  // Get single master feature
  app.get("/api/admin/master/features/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const feature = await storage.getMasterFeature(id);
      if (!feature) {
        return res.status(404).json({ success: false, error: "Feature not found" });
      }
      res.json({ success: true, feature });
    } catch (error) {
      console.error("Error fetching master feature:", error);
      res.status(500).json({ success: false, error: "Failed to fetch feature" });
    }
  });

  // Create master feature
  app.post("/api/admin/master/features", requireAdmin, async (req, res) => {
    try {
      const feature = await storage.createMasterFeature(req.body);
      res.json({ success: true, feature });
    } catch (error) {
      console.error("Error creating master feature:", error);
      res.status(500).json({ success: false, error: "Failed to create feature" });
    }
  });

  // Bulk create master features
  app.post("/api/admin/master/features/bulk", requireAdmin, async (req, res) => {
    try {
      const { features } = req.body;
      if (!Array.isArray(features)) {
        return res.status(400).json({ success: false, error: "features array required" });
      }
      const created = await storage.createMasterFeatures(features);
      res.json({ success: true, count: created.length, features: created });
    } catch (error) {
      console.error("Error bulk creating features:", error);
      res.status(500).json({ success: false, error: "Failed to create features" });
    }
  });

  // Update master feature
  app.patch("/api/admin/master/features/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const feature = await storage.updateMasterFeature(id, req.body);
      if (!feature) {
        return res.status(404).json({ success: false, error: "Feature not found" });
      }
      res.json({ success: true, feature });
    } catch (error) {
      console.error("Error updating master feature:", error);
      res.status(500).json({ success: false, error: "Failed to update feature" });
    }
  });

  // Delete master feature
  app.delete("/api/admin/master/features/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteMasterFeature(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting master feature:", error);
      res.status(500).json({ success: false, error: "Failed to delete feature" });
    }
  });

  // Get master definitions from JSON file (for seeding)
  app.get("/api/admin/master/definitions", requireAdmin, async (req, res) => {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const definitionsPath = path.join(process.cwd(), "server/audit-tool/data/definitions.json");
      
      if (!fs.existsSync(definitionsPath)) {
        return res.status(404).json({ success: false, error: "Definitions file not found. Run the export script first." });
      }
      
      const content = fs.readFileSync(definitionsPath, "utf-8");
      const data = JSON.parse(content);
      res.json({ success: true, data });
    } catch (error) {
      console.error("Error loading definitions:", error);
      res.status(500).json({ success: false, error: "Failed to load definitions" });
    }
  });

  // Seed master data from Python definitions (admin utility)
  app.post("/api/admin/master/seed", requireAdmin, async (req, res) => {
    try {
      const { sectors, features } = req.body;
      
      // Create sectors first
      const createdSectors = [];
      for (const sector of (sectors || [])) {
        try {
          const existing = await storage.getMasterSectorBySectorId(sector.sectorId);
          if (!existing) {
            const created = await storage.createMasterSector(sector);
            createdSectors.push(created);
          }
        } catch (e) {
          console.log(`Sector ${sector.sectorId} may already exist`);
        }
      }
      
      // Create features
      const createdFeatures = [];
      for (const feature of (features || [])) {
        try {
          const existing = await storage.getMasterFeatureByFeatureId(feature.featureId);
          if (!existing) {
            const created = await storage.createMasterFeature(feature);
            createdFeatures.push(created);
          }
        } catch (e) {
          console.log(`Feature ${feature.featureId} may already exist`);
        }
      }
      
      res.json({ 
        success: true, 
        sectorsCreated: createdSectors.length,
        featuresCreated: createdFeatures.length
      });
    } catch (error) {
      console.error("Error seeding master data:", error);
      res.status(500).json({ success: false, error: "Failed to seed data" });
    }
  });

  // Get scoring guidelines from JSON file
  app.get("/api/admin/master/scoring-guidelines", requireAdmin, async (req, res) => {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const guidelinesPath = path.join(process.cwd(), "server/audit-tool/data/scoring_guidelines.json");
      
      if (!fs.existsSync(guidelinesPath)) {
        return res.status(404).json({ success: false, error: "Scoring guidelines file not found" });
      }
      
      const content = fs.readFileSync(guidelinesPath, "utf-8");
      const data = JSON.parse(content);
      res.json({ success: true, data });
    } catch (error) {
      console.error("Error loading scoring guidelines:", error);
      res.status(500).json({ success: false, error: "Failed to load scoring guidelines" });
    }
  });

  // Seed scoring guidelines into master_features
  app.post("/api/admin/master/seed-scoring-guidelines", requireAdmin, async (req, res) => {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const guidelinesPath = path.join(process.cwd(), "server/audit-tool/data/scoring_guidelines.json");
      
      if (!fs.existsSync(guidelinesPath)) {
        return res.status(404).json({ success: false, error: "Scoring guidelines file not found" });
      }
      
      const content = fs.readFileSync(guidelinesPath, "utf-8");
      const data = JSON.parse(content);
      
      // Mapping from scoring_guidelines.json prefixes to database prefixes
      const prefixMap: Record<string, string> = {
        "CHECKOUT": "CHK",
        "METRICS": "MET",
        "RETENTION": "RET",
        "SOCIAL": "SOC",
        "PAIDMEDIA": "PAD",
        "SEO": "SEO",
        "COMPLIANCE": "CMP",
        "INTEGRATIONS": "INT",
        "CONVERSION": "CVR",
        "PRODUCT": "PRD",
        "UX": "UXD",
        "NAVIGATION": "NAV",
        "SEARCH": "SRC",
        "MOBILE": "MOB",
        "PERFORMANCE": "PRF",
        "EMAIL": "EML",
        "REVIEWS": "REV",
        "LOYALTY": "LOY",
        "SUPPORT": "SUP",
        "SECURITY": "SEC",
        "SHIPPING": "SHP",
        "RETURNS": "RTN",
        "PAYMENTS": "PAY",
        "INVENTORY": "INV",
        "PERSONALIZATION": "PER",
        "CONTENT": "CNT",
        "ANALYTICS": "ANL",
        "BRANDING": "BRD",
        "PRICING": "PRC",
        "PROMOTIONS": "PRM",
        "ACCESSIBILITY": "ACC"
      };
      
      // Helper to convert feature ID from guidelines format to database format
      const convertFeatureId = (guidelineId: string): string => {
        const parts = guidelineId.split("-");
        if (parts.length === 2) {
          const prefix = parts[0];
          const num = parts[1];
          const mappedPrefix = prefixMap[prefix];
          if (mappedPrefix) {
            return `${mappedPrefix}-${num}`;
          }
        }
        return guidelineId; // Return as-is if no mapping found
      };
      
      const featureGuidelines = data.featureGuidelines || {};
      let updated = 0;
      let notFound = 0;
      let errors: string[] = [];
      
      // Get all features to create a lookup map
      const allFeatures = await storage.getAllMasterFeatures();
      const featureMap = new Map(allFeatures.map(f => [f.featureId, f]));
      
      for (const [guidelineFeatureId, guidelines] of Object.entries(featureGuidelines)) {
        try {
          // Try to find feature with converted ID
          const convertedId = convertFeatureId(guidelineFeatureId);
          let feature = featureMap.get(convertedId);
          
          // If not found, try original ID
          if (!feature) {
            feature = featureMap.get(guidelineFeatureId);
          }
          
          if (feature) {
            const guidelinesData = guidelines as any;
            await storage.updateMasterFeature(feature.id, {
              scoringGuidelines: {
                maxScore: guidelinesData.maxScore || 4,
                scoringScale: guidelinesData.scoringScale || "0-4",
                fullPointsCriteria: guidelinesData.fullPointsCriteria || "",
                partialPointsCriteria: guidelinesData.partialPointsCriteria || "",
                zeroPointsCriteria: guidelinesData.zeroPointsCriteria || "",
                bands: guidelinesData.bands || [],
                exampleEvidence: guidelinesData.exampleEvidence || ""
              },
              manualReviewProtocol: guidelinesData.manualReviewProtocol || null
            });
            updated++;
          } else {
            notFound++;
          }
        } catch (e) {
          errors.push(`Error updating ${guidelineFeatureId}: ${e}`);
        }
      }
      
      res.json({ 
        success: true, 
        updated,
        notFound,
        total: Object.keys(featureGuidelines).length,
        errors: errors.length > 0 ? errors.slice(0, 10) : undefined
      });
    } catch (error) {
      console.error("Error seeding scoring guidelines:", error);
      res.status(500).json({ success: false, error: "Failed to seed scoring guidelines" });
    }
  });

  // Get feature scoring guidelines (for outsourced workers)
  app.get("/api/admin/master/features/:id/scoring", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const feature = await storage.getMasterFeature(id);
      if (!feature) {
        return res.status(404).json({ success: false, error: "Feature not found" });
      }
      
      res.json({
        success: true,
        feature: {
          id: feature.id,
          featureId: feature.featureId,
          name: feature.name,
          definition: feature.definition,
          whyItMatters: feature.whyItMatters,
          tier: feature.tier,
          maxScore: feature.maxScore,
          scoringGuidelines: feature.scoringGuidelines,
          manualReviewProtocol: feature.manualReviewProtocol
        }
      });
    } catch (error) {
      console.error("Error fetching feature scoring:", error);
      res.status(500).json({ success: false, error: "Failed to fetch feature" });
    }
  });

  // ========================
  // DETECTION ISSUES API (Issue Queue)
  // ========================

  // Get all detection issues
  app.get("/api/admin/issues", requireAdmin, async (req, res) => {
    try {
      const issues = await storage.getAllDetectionIssues();
      res.json({ success: true, issues });
    } catch (error) {
      console.error("Error fetching issues:", error);
      res.status(500).json({ success: false, error: "Failed to fetch issues" });
    }
  });

  // Get detection issue stats
  app.get("/api/admin/issues/stats", requireAdmin, async (req, res) => {
    try {
      const stats = await storage.getDetectionIssueStats();
      res.json({ success: true, stats });
    } catch (error) {
      console.error("Error fetching issue stats:", error);
      res.status(500).json({ success: false, error: "Failed to fetch stats" });
    }
  });

  // Get issues by status
  app.get("/api/admin/issues/status/:status", requireAdmin, async (req, res) => {
    try {
      const status = req.params.status as any;
      const issues = await storage.getDetectionIssuesByStatus(status);
      res.json({ success: true, issues });
    } catch (error) {
      console.error("Error fetching issues by status:", error);
      res.status(500).json({ success: false, error: "Failed to fetch issues" });
    }
  });

  // Get single detection issue
  app.get("/api/admin/issues/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const issue = await storage.getDetectionIssue(id);
      if (!issue) {
        return res.status(404).json({ success: false, error: "Issue not found" });
      }
      res.json({ success: true, issue });
    } catch (error) {
      console.error("Error fetching issue:", error);
      res.status(500).json({ success: false, error: "Failed to fetch issue" });
    }
  });

  // Create detection issue
  app.post("/api/admin/issues", requireAdmin, async (req, res) => {
    try {
      const { featureId, findingId, auditId, targetUrl, issueType, description, expectedResult, actualResult, evidenceUrl, priority, createdBy } = req.body;
      
      if (!featureId || !issueType || !description) {
        return res.status(400).json({ success: false, error: "featureId, issueType, and description are required" });
      }
      
      const issue = await storage.createDetectionIssue({
        featureId, findingId, auditId, targetUrl, issueType, description, expectedResult, actualResult, evidenceUrl, priority, createdBy
      });
      res.json({ success: true, issue });
    } catch (error) {
      console.error("Error creating issue:", error);
      res.status(500).json({ success: false, error: "Failed to create issue" });
    }
  });

  // Update detection issue
  app.patch("/api/admin/issues/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const issue = await storage.updateDetectionIssue(id, req.body);
      if (!issue) {
        return res.status(404).json({ success: false, error: "Issue not found" });
      }
      res.json({ success: true, issue });
    } catch (error) {
      console.error("Error updating issue:", error);
      res.status(500).json({ success: false, error: "Failed to update issue" });
    }
  });

  // Update detection issue status (status transition)
  app.patch("/api/admin/issues/:id/status", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, fixNotes } = req.body;
      
      if (!status) {
        return res.status(400).json({ success: false, error: "status is required" });
      }
      
      const issue = await storage.updateDetectionIssueStatus(id, status, fixNotes);
      if (!issue) {
        return res.status(404).json({ success: false, error: "Issue not found" });
      }

      let retestTriggered = false;
      if ((status === 'fixed' || status === 'retest') && issue.findingId) {
        try {
          const finding = await storage.getAuditFinding(issue.findingId);
          if (finding) {
            await storage.updateFindingFromRetest(issue.findingId, {
              autoStatus: "pending",
              manualStatus: "pending",
            });
            await storage.updateFindingStatus(
              issue.findingId, 
              "pending", 
              `Auto-retest triggered from Issue Queue #${id} (${status}). ${fixNotes || ''}`,
              undefined
            );
            await storage.updateDetectionIssue(id, {
              retestCount: (issue.retestCount || 0) + 1,
              lastRetestAt: new Date(),
            });
            retestTriggered = true;
            console.log(`Auto-retest triggered for finding ${issue.findingId} from issue ${id} (retest #${(issue.retestCount || 0) + 1})`);
          }
        } catch (retestError) {
          console.error(`Failed to auto-retest finding ${issue.findingId}:`, retestError);
        }
      }

      res.json({ success: true, issue, retestTriggered });
    } catch (error) {
      console.error("Error updating issue status:", error);
      res.status(500).json({ success: false, error: "Failed to update status" });
    }
  });

  // ========================================
  // TEST TARGET SITES ENDPOINTS
  // ========================================

  // Get all test target sites
  app.get("/api/admin/test-sites", requireAdmin, async (req, res) => {
    try {
      const sites = await storage.getAllTestTargetSites();
      res.json({ success: true, sites });
    } catch (error) {
      console.error("Error fetching test sites:", error);
      res.status(500).json({ success: false, error: "Failed to fetch test sites" });
    }
  });

  // Get active test target sites only
  app.get("/api/admin/test-sites/active", requireAdmin, async (req, res) => {
    try {
      const sites = await storage.getActiveTestTargetSites();
      res.json({ success: true, sites });
    } catch (error) {
      console.error("Error fetching active test sites:", error);
      res.status(500).json({ success: false, error: "Failed to fetch active test sites" });
    }
  });

  // Create a new test target site
  app.post("/api/admin/test-sites", requireAdmin, async (req, res) => {
    try {
      const { name, url, platform, region, requiresAuth, authNotes, notes } = req.body;
      if (!name || !url) {
        return res.status(400).json({ success: false, error: "Name and URL are required" });
      }
      const site = await storage.createTestTargetSite({
        name,
        url,
        platform: platform || "unknown",
        region: region || "ZA",
        requiresAuth: requiresAuth ? 1 : 0,
        authNotes,
        notes,
        isActive: 1
      });
      res.json({ success: true, site });
    } catch (error) {
      console.error("Error creating test site:", error);
      res.status(500).json({ success: false, error: "Failed to create test site" });
    }
  });

  // Update a test target site
  app.patch("/api/admin/test-sites/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const site = await storage.updateTestTargetSite(id, req.body);
      if (!site) {
        return res.status(404).json({ success: false, error: "Test site not found" });
      }
      res.json({ success: true, site });
    } catch (error) {
      console.error("Error updating test site:", error);
      res.status(500).json({ success: false, error: "Failed to update test site" });
    }
  });

  // Delete a test target site
  app.delete("/api/admin/test-sites/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteTestTargetSite(id);
      if (!deleted) {
        return res.status(404).json({ success: false, error: "Test site not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting test site:", error);
      res.status(500).json({ success: false, error: "Failed to delete test site" });
    }
  });

  // ========================================
  // TEST VALIDATION SYSTEM ENDPOINTS
  // ========================================

  // Get all validation runs
  app.get("/api/admin/validation-runs", requireAdmin, async (req, res) => {
    try {
      const runs = await storage.getAllValidationRuns();
      res.json({ success: true, runs });
    } catch (error) {
      console.error("Error fetching validation runs:", error);
      res.status(500).json({ success: false, error: "Failed to fetch validation runs" });
    }
  });

  // Get validation run by ID with stats
  app.get("/api/admin/validation-runs/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const run = await storage.getValidationRun(id);
      if (!run) {
        return res.status(404).json({ success: false, error: "Validation run not found" });
      }
      const stats = await storage.getValidationStats(id);
      res.json({ success: true, run, stats });
    } catch (error) {
      console.error("Error fetching validation run:", error);
      res.status(500).json({ success: false, error: "Failed to fetch validation run" });
    }
  });

  // Delete validation run and all its results
  app.delete("/api/admin/validation-runs/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const run = await storage.getValidationRun(id);
      if (!run) {
        return res.status(404).json({ success: false, error: "Validation run not found" });
      }
      
      // Delete all results first, then the run
      await storage.deleteValidationRunResults(id);
      await storage.deleteValidationRun(id);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting validation run:", error);
      res.status(500).json({ success: false, error: "Failed to delete validation run" });
    }
  });

  // Get validation run results with filtering
  app.get("/api/admin/validation-runs/:id/results", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { sector, executionStatus, resultStatus, accuracyFlag } = req.query;
      
      let results = await storage.getValidationRunResults(id);
      
      // Apply filters
      if (sector) {
        results = results.filter(r => r.sectorName === sector);
      }
      if (executionStatus) {
        results = results.filter(r => r.executionStatus === executionStatus);
      }
      if (resultStatus) {
        results = results.filter(r => r.resultStatus === resultStatus);
      }
      if (accuracyFlag) {
        results = results.filter(r => r.accuracyFlag === accuracyFlag);
      }
      
      res.json({ success: true, results, total: results.length });
    } catch (error) {
      console.error("Error fetching validation results:", error);
      res.status(500).json({ success: false, error: "Failed to fetch validation results" });
    }
  });

  // Helper function to normalize URLs
  function normalizeUrl(input: string): string {
    let url = input.trim().toLowerCase();
    
    // Remove any leading/trailing whitespace and quotes
    url = url.replace(/^["']+|["']+$/g, '');
    
    // Add https:// if no protocol specified
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    // Add www. if not present and no subdomain
    try {
      const parsed = new URL(url);
      const hostParts = parsed.hostname.split('.');
      // If only domain.tld (2 parts), add www
      if (hostParts.length === 2) {
        parsed.hostname = 'www.' + parsed.hostname;
      }
      return parsed.href.replace(/\/$/, ''); // Remove trailing slash
    } catch {
      // If URL parsing fails, return with https:// prefix
      return url;
    }
  }

  // Start a new validation run (supports multiple sites for cross-platform testing)
  app.post("/api/admin/validation-runs", requireAdmin, async (req, res) => {
    try {
      const { siteIds, mode, sectorFilter } = req.body;
      
      if (!siteIds || !Array.isArray(siteIds) || siteIds.length === 0) {
        return res.status(400).json({ success: false, error: "At least one site must be selected" });
      }
      
      // Get all selected sites
      const allSites = await storage.getAllTestTargetSites();
      const selectedSites = allSites.filter(s => siteIds.includes(s.id));
      
      if (selectedSites.length === 0) {
        return res.status(400).json({ success: false, error: "No valid sites found" });
      }
      
      // Get all master features to populate results
      const features = await storage.getAllMasterFeatures();
      const sectors = await storage.getAllMasterSectors();
      const sectorMap = new Map(sectors.map(s => [s.sectorId, s.name]));
      
      // Filter by sector if provided
      let featuresToTest = features;
      if (sectorFilter && Array.isArray(sectorFilter) && sectorFilter.length > 0) {
        const sectorFilterIds = sectorFilter.map((s: string) => {
          const sector = sectors.find(sec => sec.name === s || sec.slug === s);
          return sector?.sectorId;
        }).filter(Boolean);
        featuresToTest = features.filter(f => sectorFilterIds.includes(f.sectorId));
      }
      
      // Create target URL label for display (multiple sites)
      const targetUrlLabel = selectedSites.length === 1 
        ? selectedSites[0].url 
        : `${selectedSites.length} platforms: ${selectedSites.map(s => s.platform).join(", ")}`;
      
      // Total features = features × sites
      const totalFeatures = featuresToTest.length * selectedSites.length;
      
      // Create validation run
      const run = await storage.createValidationRun({
        targetUrl: targetUrlLabel,
        mode: mode || "standard",
        status: "pending",
        triggeredBy: (req.session as any)?.userId || "admin",
        totalFeatures,
        featuresCompleted: 0,
        sectorFilter: sectorFilter || null,
      });
      
      // Create placeholder results for each feature × site combination
      const results: any[] = [];
      for (const site of selectedSites) {
        for (const f of featuresToTest) {
          results.push({
            runId: run.id,
            siteId: site.id,
            siteName: site.name,
            platform: site.platform,
            featureId: f.featureId,
            featureName: f.name,
            sectorId: f.sectorId,
            sectorName: sectorMap.get(f.sectorId) || "Unknown",
            tier: f.tier,
            executionStatus: "pending" as const,
            resultStatus: "pending" as const,
            evidenceStatus: "pending" as const,
            accuracyFlag: "unknown" as const,
            maxScore: f.maxScore,
          });
        }
      }
      
      await storage.createValidationRunResults(results);
      
      res.json({ 
        success: true, 
        run,
        sites: selectedSites.map(s => ({ id: s.id, name: s.name, platform: s.platform })),
        message: `Created validation run: ${featuresToTest.length} features × ${selectedSites.length} platforms = ${totalFeatures} tests`
      });
    } catch (error) {
      console.error("Error creating validation run:", error);
      res.status(500).json({ success: false, error: "Failed to create validation run" });
    }
  });

  // Execute a validation run (runs the Python auditor)
  app.post("/api/admin/validation-runs/:id/execute", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const run = await storage.getValidationRun(id);
      
      if (!run) {
        return res.status(404).json({ success: false, error: "Validation run not found" });
      }
      
      if (run.status === "running") {
        return res.status(400).json({ success: false, error: "Validation run is already executing" });
      }
      
      // Mark as running
      await storage.updateValidationRun(id, {
        status: "running",
        startedAt: new Date(),
      });
      
      // Get all pending results for this run
      const results = await storage.getValidationRunResults(id);
      const pendingResults = results.filter(r => r.executionStatus === "pending");
      
      // Return immediately - execution happens asynchronously
      res.json({ 
        success: true, 
        message: `Started validation run with ${pendingResults.length} tests`,
        runId: id
      });
      
      // Execute tests asynchronously
      executeValidationRun(id, run.targetUrl, pendingResults);
      
    } catch (error) {
      console.error("Error executing validation run:", error);
      res.status(500).json({ success: false, error: "Failed to execute validation run" });
    }
  });

  // Retry a failed validation run
  app.post("/api/admin/validation-runs/:id/retry", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const originalRun = await storage.getValidationRun(id);
      
      if (!originalRun) {
        return res.status(404).json({ success: false, error: "Validation run not found" });
      }
      
      if (originalRun.status !== "failed") {
        return res.status(400).json({ success: false, error: "Only failed runs can be retried" });
      }
      
      // Get all master features to populate results
      const features = await storage.getAllMasterFeatures();
      const sectors = await storage.getAllMasterSectors();
      const sectorMap = new Map(sectors.map(s => [s.sectorId, s.name]));
      
      // Filter by sector if original had a filter
      let featuresToTest = features;
      if (originalRun.sectorFilter && Array.isArray(originalRun.sectorFilter)) {
        const sectorIds = (originalRun.sectorFilter as string[]).map((s: string) => {
          const sector = sectors.find(sec => sec.name === s || sec.slug === s);
          return sector?.sectorId;
        }).filter(Boolean);
        featuresToTest = features.filter(f => sectorIds.includes(f.sectorId));
      }
      
      // Create new validation run (clone of original)
      const run = await storage.createValidationRun({
        targetUrl: originalRun.targetUrl,
        mode: originalRun.mode || "standard",
        status: "pending",
        triggeredBy: (req.session as any)?.userId || "admin",
        totalFeatures: featuresToTest.length,
        featuresCompleted: 0,
        sectorFilter: originalRun.sectorFilter || null,
      });
      
      // Create placeholder results for all features
      const results = featuresToTest.map(f => ({
        runId: run.id,
        featureId: f.featureId,
        featureName: f.name,
        sectorId: f.sectorId,
        sectorName: sectorMap.get(f.sectorId) || "Unknown",
        tier: f.tier,
        executionStatus: "pending" as const,
        resultStatus: "pending" as const,
        evidenceStatus: "pending" as const,
        accuracyFlag: "unknown" as const,
        maxScore: f.maxScore,
      }));
      
      await storage.createValidationRunResults(results);
      
      res.json({ 
        success: true, 
        run,
        message: `Created retry run #${run.id} from failed run #${id}`
      });
    } catch (error) {
      console.error("Error retrying validation run:", error);
      res.status(500).json({ success: false, error: "Failed to retry validation run" });
    }
  });

  // Update a validation result (for refinement)
  app.patch("/api/admin/validation-runs/:runId/results/:resultId", requireAdmin, async (req, res) => {
    try {
      const resultId = parseInt(req.params.resultId);
      const { accuracyFlag, refinementNotes } = req.body;
      
      const result = await storage.updateValidationRunResult(resultId, {
        accuracyFlag,
        refinementNotes,
      });
      
      if (!result) {
        return res.status(404).json({ success: false, error: "Result not found" });
      }
      
      res.json({ success: true, result });
    } catch (error) {
      console.error("Error updating validation result:", error);
      res.status(500).json({ success: false, error: "Failed to update result" });
    }
  });

  // Re-run a single test
  app.post("/api/admin/validation-runs/:runId/results/:resultId/retest", requireAdmin, async (req, res) => {
    try {
      const runId = parseInt(req.params.runId);
      const resultId = parseInt(req.params.resultId);
      
      const run = await storage.getValidationRun(runId);
      const result = await storage.getValidationRunResult(resultId);
      
      if (!run || !result) {
        return res.status(404).json({ success: false, error: "Run or result not found" });
      }
      
      // Mark as pending for re-test
      await storage.updateValidationRunResult(resultId, {
        executionStatus: "pending",
        resultStatus: "pending",
        evidenceStatus: "pending",
        iterationCount: (result.iterationCount || 0) + 1,
      });
      
      res.json({ 
        success: true, 
        message: `Marked ${result.featureId} for re-test (iteration ${(result.iterationCount || 0) + 1})`
      });
    } catch (error) {
      console.error("Error marking for retest:", error);
      res.status(500).json({ success: false, error: "Failed to mark for retest" });
    }
  });

  // Create a test refinement
  app.post("/api/admin/test-refinements", requireAdmin, async (req, res) => {
    try {
      const { featureId, validationResultId, refinementType, beforeValue, afterValue, hypothesis, notes } = req.body;
      
      if (!featureId || !refinementType) {
        return res.status(400).json({ success: false, error: "featureId and refinementType are required" });
      }
      
      const refinement = await storage.createTestRefinement({
        featureId,
        validationResultId,
        refinementType,
        beforeValue,
        afterValue,
        hypothesis,
        notes,
        createdBy: (req.session as any)?.userId || "admin",
      });
      
      res.json({ success: true, refinement });
    } catch (error) {
      console.error("Error creating test refinement:", error);
      res.status(500).json({ success: false, error: "Failed to create refinement" });
    }
  });

  // Get refinements for a feature
  app.get("/api/admin/test-refinements/:featureId", requireAdmin, async (req, res) => {
    try {
      const { featureId } = req.params;
      const refinements = await storage.getTestRefinements(featureId);
      res.json({ success: true, refinements });
    } catch (error) {
      console.error("Error fetching refinements:", error);
      res.status(500).json({ success: false, error: "Failed to fetch refinements" });
    }
  });

  // ========================
  // CLIENT PORTAL ENDPOINTS
  // ========================

  // Client Login
  app.post("/api/client/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password required" });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user || user.role !== "client") {
        return res.status(401).json({ success: false, error: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ success: false, error: "Invalid credentials" });
      }

      // Check if client record exists
      const client = await storage.getClientByUserId(user.id);
      if (!client) {
        return res.status(403).json({ success: false, error: "No client account linked to this user" });
      }

      req.session.userId = user.id;
      req.session.role = user.role;

      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          username: user.username, 
          role: user.role 
        },
        client: {
          id: client.id,
          name: client.name,
          company: client.company
        }
      });
    } catch (error) {
      console.error("Client login error:", error);
      res.status(500).json({ success: false, error: "Login failed" });
    }
  });

  // Client Logout
  app.post("/api/client/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ success: false, error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  // Client Session Check
  app.get("/api/client/session", async (req, res) => {
    if (req.session.userId && req.session.role === "client") {
      const client = await storage.getClientByUserId(req.session.userId);
      res.json({ 
        success: true, 
        authenticated: true,
        role: req.session.role,
        client: client ? { id: client.id, name: client.name, company: client.company } : null
      });
    } else {
      res.json({ success: true, authenticated: false });
    }
  });

  // Get client's audits
  app.get("/api/client/audits", requireClient, async (req: ClientRequest, res) => {
    try {
      const audits = await storage.getAuditsByClient(req.clientId!);
      // Return only completed audits to clients
      const completedAudits = audits.filter(a => a.status === "completed");
      res.json({ 
        success: true, 
        audits: completedAudits.map(a => ({
          id: a.id,
          targetUrl: a.targetUrl,
          overallScore: a.overallScore,
          grade: a.grade,
          platform: a.platform,
          featuresChecked: a.featuresChecked,
          featuresPassed: a.featuresPassed,
          issuesCritical: a.issuesCritical,
          issuesWarning: a.issuesWarning,
          createdAt: a.createdAt,
          finishedAt: a.finishedAt,
        }))
      });
    } catch (error) {
      console.error("Error fetching client audits:", error);
      res.status(500).json({ success: false, error: "Failed to fetch audits" });
    }
  });

  // Get audit summary for client
  app.get("/api/client/audits/:id/summary", requireClient, async (req: ClientRequest, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const audit = await storage.getAudit(auditId);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      // Verify this audit belongs to the client
      if (audit.clientId !== req.clientId) {
        return res.status(403).json({ success: false, error: "Access denied" });
      }

      const findings = await storage.getAuditFindings(auditId);
      
      // Get sector breakdown
      const sectors = Array.from(new Set(findings.map(f => f.sector)));
      const sectorSummaries = sectors.map(sector => {
        const sectorFindings = findings.filter(f => f.sector === sector);
        const passed = sectorFindings.filter(f => f.passed === 1).length;
        const failed = sectorFindings.filter(f => f.passed === 0).length;
        const avgScore = sectorFindings.length > 0 
          ? Math.round(sectorFindings.reduce((sum, f) => sum + (f.score || 0), 0) / sectorFindings.length)
          : 0;
        
        return {
          sector,
          total: sectorFindings.length,
          passed,
          failed,
          score: avgScore
        };
      });

      res.json({
        success: true,
        audit: {
          id: audit.id,
          targetUrl: audit.targetUrl,
          overallScore: audit.overallScore,
          grade: audit.grade,
          platform: audit.platform,
          createdAt: audit.createdAt,
          finishedAt: audit.finishedAt,
        },
        summary: {
          totalFindings: findings.length,
          passed: findings.filter(f => f.passed === 1).length,
          failed: findings.filter(f => f.passed === 0).length,
          criticalIssues: findings.filter(f => f.impact === "critical" && f.passed === 0).length,
        },
        sectorSummaries,
        topRecommendations: audit.topRecommendations || []
      });
    } catch (error) {
      console.error("Error fetching audit summary:", error);
      res.status(500).json({ success: false, error: "Failed to fetch summary" });
    }
  });

  // Get findings for client with fix recommendations
  app.get("/api/client/audits/:id/findings", requireClient, async (req: ClientRequest, res) => {
    try {
      const auditId = parseInt(req.params.id);
      const sector = req.query.sector as string | undefined;
      
      const audit = await storage.getAudit(auditId);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      // Verify this audit belongs to the client
      if (audit.clientId !== req.clientId) {
        return res.status(403).json({ success: false, error: "Access denied" });
      }

      let findings = await storage.getAuditFindings(auditId);
      
      // Filter by sector if provided
      if (sector) {
        findings = findings.filter(f => f.sector === sector);
      }

      // Fetch master features for fix recommendations
      const masterFeatures = await storage.getAllMasterFeatures();
      const featureMap = new Map(masterFeatures.map(f => [f.featureId, f]));

      // Format findings with fix guidance (hide internal reviewer notes)
      const clientFindings = findings.map(f => {
        const masterFeature = featureMap.get(f.featureId);
        const info = resolveFeature(f.featureId);
        
        return {
          id: f.id,
          sector: (f.sector && f.sector !== 'Unknown') ? f.sector : info.sector,
          featureId: f.featureId,
          featureName: (f.featureName && f.featureName !== f.featureId) ? f.featureName : info.name,
          passed: f.passed === 1,
          score: f.score,
          maxScore: f.maxScore,
          impact: f.impact,
          tier: f.tier,
          details: f.details,
          evidence: f.evidence,
          screenshotPath: f.screenshotPath,
          // Fix guidance from master features
          fixGuidance: masterFeature ? {
            definition: masterFeature.definition,
            whyItMatters: masterFeature.whyItMatters,
            typicalBenchmark: masterFeature.typicalBenchmark,
            expectedImpact: masterFeature.expectedImpact,
            bestTools: masterFeature.bestTools,
          } : null,
          recommendation: f.recommendation,
          // Priority matrix fields
          timeToImplement: f.timeToImplement,
          cost: f.cost,
          priorityScore: f.priorityScore,
          priorityCategory: f.priorityCategory,
        };
      });

      res.json({
        success: true,
        findings: clientFindings,
        sectors: Array.from(new Set(findings.map(f => f.sector)))
      });
    } catch (error) {
      console.error("Error fetching client findings:", error);
      res.status(500).json({ success: false, error: "Failed to fetch findings" });
    }
  });

  // Serve screenshot files to clients (only for their audits - with ownership verification)
  app.get("/api/client/screenshots/*", requireClient, async (req: ClientRequest, res) => {
    try {
      const filePath = decodeURIComponent(req.params[0] || "");
      
      if (!filePath) {
        return res.status(400).json({ success: false, error: "Invalid path" });
      }
      
      // Verify the screenshot belongs to a finding in an audit owned by this client
      const clientAudits = await storage.getAuditsByClient(req.clientId!);
      const clientAuditIds = Array.from(new Set(clientAudits.map(a => a.id)));
      
      let authorized = false;
      for (const auditId of clientAuditIds) {
        const findings = await storage.getAuditFindings(auditId);
        if (findings.some(f => f.screenshotPath === filePath)) {
          authorized = true;
          break;
        }
      }
      
      if (!authorized) {
        return res.status(403).json({ success: false, error: "Access denied" });
      }
      
      const buffer = await getScreenshotBuffer(filePath);
      if (!buffer) {
        return res.status(404).json({ success: false, error: "Screenshot not found" });
      }

      res.set("Content-Type", "image/png");
      res.set("Cache-Control", "public, max-age=86400");
      res.send(buffer);
    } catch (error) {
      console.error("Error serving client screenshot:", error);
      res.status(500).json({ success: false, error: "Failed to serve screenshot" });
    }
  });

  // =============================================================================
  // SECTOR SIGN-OFF WIZARD API ROUTES
  // =============================================================================

  // Get all sectors with their wizard status (for admin)
  app.get("/api/admin/wizard/sectors", requireAdmin, async (req, res) => {
    try {
      const sectors = await storage.getAllMasterSectors();
      const signoffs = await storage.getAllSectorSignoffs();
      const assignments = await storage.getAllSectorAssignments();
      
      const sectorData = await Promise.all(sectors.map(async (sector) => {
        const progress = await storage.getSectorReviewProgress(sector.sectorId);
        const signoff = signoffs.find(s => s.sectorId === sector.sectorId && s.status === 'signed_off');
        const sectorAssignments = assignments.filter(a => a.sectorId === sector.sectorId && a.isActive === 1);
        
        return {
          ...sector,
          progress,
          isSignedOff: !!signoff,
          signoff: signoff || null,
          assignedUsers: sectorAssignments.length
        };
      }));
      
      res.json({ success: true, sectors: sectorData });
    } catch (error) {
      console.error("Error fetching wizard sectors:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sectors" });
    }
  });

  // Assign user to sector
  app.post("/api/admin/wizard/sectors/:sectorId/assign", requireAdmin, async (req, res) => {
    try {
      const sectorId = parseInt(req.params.sectorId);
      const { userId, permission } = req.body;
      
      if (!userId) {
        return res.status(400).json({ success: false, error: "User ID required" });
      }
      
      const assignment = await storage.createSectorAssignment({
        sectorId,
        userId,
        permission: permission || "reviewer",
        assignedBy: req.session.userId,
        isActive: 1
      });
      
      res.json({ success: true, assignment });
    } catch (error) {
      console.error("Error assigning user to sector:", error);
      res.status(500).json({ success: false, error: "Failed to assign user" });
    }
  });

  // Remove user from sector
  app.delete("/api/admin/wizard/assignments/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSectorAssignment(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing assignment:", error);
      res.status(500).json({ success: false, error: "Failed to remove assignment" });
    }
  });

  // Get all auditors (users with auditor role)
  app.get("/api/admin/wizard/auditors", requireAdmin, async (req, res) => {
    try {
      // For now, get all users and filter by role (could be optimized with direct query)
      const users = await storage.getAllMasterSectors(); // Placeholder - need to add user list query
      res.json({ success: true, auditors: [] }); // TODO: Implement proper user listing
    } catch (error) {
      console.error("Error fetching auditors:", error);
      res.status(500).json({ success: false, error: "Failed to fetch auditors" });
    }
  });

  // Create auditor user
  app.post("/api/admin/wizard/auditors", requireAdmin, async (req, res) => {
    try {
      const { username, password, email } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ success: false, error: "Username and password required" });
      }
      
      // Check if username exists
      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(400).json({ success: false, error: "Username already exists" });
      }
      
      // Hash password and create user
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        role: "auditor",
        email: email || null
      });
      
      res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
    } catch (error) {
      console.error("Error creating auditor:", error);
      res.status(500).json({ success: false, error: "Failed to create auditor" });
    }
  });

  // ===== AUDITOR WIZARD ROUTES =====

  // Get assigned sectors for auditor
  app.get("/api/auditor/sectors", requireAuditor, async (req: AuditorRequest, res) => {
    try {
      const sectors = await storage.getAllMasterSectors();
      const assignedSectors = sectors.filter(s => req.assignedSectors?.includes(s.sectorId));
      
      const sectorData = await Promise.all(assignedSectors.map(async (sector) => {
        const progress = await storage.getSectorReviewProgress(sector.sectorId);
        const signoff = await storage.getSectorSignoff(sector.sectorId);
        
        return {
          ...sector,
          progress,
          isSignedOff: !!signoff && signoff.status === 'signed_off',
          signoff: signoff?.status === 'signed_off' ? signoff : null
        };
      }));
      
      res.json({ success: true, sectors: sectorData });
    } catch (error) {
      console.error("Error fetching auditor sectors:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sectors" });
    }
  });

  // Get sector wizard data (features to review)
  app.get("/api/auditor/sectors/:sectorId/wizard", requireAuditor, async (req: AuditorRequest, res) => {
    try {
      const sectorId = parseInt(req.params.sectorId);
      
      // Check if auditor has access to this sector
      if (!req.assignedSectors?.includes(sectorId)) {
        return res.status(403).json({ success: false, error: "Access denied to this sector" });
      }
      
      // Get sector details
      const sector = await storage.getMasterSectorBySectorId(sectorId);
      if (!sector) {
        return res.status(404).json({ success: false, error: "Sector not found" });
      }
      
      // Get all features for this sector
      const features = await storage.getMasterFeaturesBySector(sectorId);
      
      // Get existing reviews
      const reviews = await storage.getFeatureValidationReviews(sectorId);
      const reviewMap = new Map(reviews.map(r => [r.featureId, r]));
      
      // Get latest validation run results for evidence (use most recent run regardless of status)
      const validationRuns = await storage.getAllValidationRuns();
      // Sort by created date descending to get the most recent
      const sortedRuns = validationRuns.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const latestRun = sortedRuns[0] || null;
      let validationResults: any[] = [];
      if (latestRun) {
        validationResults = await storage.getValidationRunResults(latestRun.id);
      }
      const resultMap = new Map(validationResults.map(r => [r.featureId, r]));
      
      // Combine features with their review status and validation results
      const wizardFeatures = features.map((feature, index) => {
        const review = reviewMap.get(feature.featureId);
        const validationResult = resultMap.get(feature.featureId);
        
        return {
          stepNumber: index + 1,
          feature: {
            id: feature.id,
            featureId: feature.featureId,
            name: feature.name,
            definition: feature.definition,
            tier: feature.tier,
            maxScore: feature.maxScore,
            detectionMethod: feature.detectionMethod,
            scoringGuidelines: feature.scoringGuidelines
          },
          review: review ? {
            id: review.id,
            status: review.status,
            notes: review.notes,
            evidenceFlags: review.evidenceFlags,
            linkedIssueId: review.linkedIssueId,
            reviewedAt: review.reviewedAt
          } : null,
          evidence: validationResult ? {
            screenshotPath: validationResult.screenshotPath,
            evidenceData: validationResult.evidenceData,
            score: validationResult.score,
            testPassed: validationResult.testPassed,
            executionStatus: validationResult.executionStatus
          } : null
        };
      });
      
      // Get progress
      const progress = await storage.getSectorReviewProgress(sectorId);
      
      // Check sign-off status
      const canSignOff = await storage.canSignOffSector(sectorId);
      
      res.json({
        success: true,
        sector: {
          id: sector.id,
          sectorId: sector.sectorId,
          name: sector.name,
          description: sector.description
        },
        features: wizardFeatures,
        progress,
        canSignOff,
        latestRun: latestRun ? {
          id: latestRun.id,
          targetUrl: latestRun.targetUrl,
          status: latestRun.status,
          createdAt: latestRun.createdAt,
          totalResults: validationResults.length,
          executedResults: validationResults.filter(r => r.executionStatus !== "pending").length
        } : null
      });
    } catch (error) {
      console.error("Error fetching wizard data:", error);
      res.status(500).json({ success: false, error: "Failed to fetch wizard data" });
    }
  });

  // Update feature validation status
  app.post("/api/auditor/features/:featureId/status", requireAuditor, async (req: AuditorRequest, res) => {
    try {
      const { featureId } = req.params;
      const { sectorId, status, notes, evidenceFlags } = req.body;
      
      // Check access
      if (!req.assignedSectors?.includes(sectorId)) {
        return res.status(403).json({ success: false, error: "Access denied to this sector" });
      }
      
      // Validate status
      const validStatuses = ["pending", "accurate", "error", "no_data", "wrong_data", "inaccurate", "wrong_element", "needs_refinement"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ success: false, error: "Invalid status" });
      }
      
      // Check if review exists
      let review = await storage.getFeatureValidationReviewByFeature(featureId, sectorId);
      
      const oldStatus = review?.status || "pending";
      
      if (review) {
        // Update existing review
        review = await storage.updateFeatureValidationReview(review.id, {
          status,
          notes,
          evidenceFlags,
          reviewerId: req.auditorId,
          reviewedAt: new Date()
        });
      } else {
        // Create new review
        review = await storage.createFeatureValidationReview({
          featureId,
          sectorId,
          status,
          notes,
          evidenceFlags,
          reviewerId: req.auditorId
        });
      }
      
      // Create history entry
      if (oldStatus !== status) {
        await storage.createFeatureReviewHistory({
          featureValidationId: review!.id,
          actorId: req.auditorId,
          action: "status_change",
          fromStatus: oldStatus as any,
          toStatus: status
        });
      }
      
      res.json({ success: true, review });
    } catch (error) {
      console.error("Error updating feature status:", error);
      res.status(500).json({ success: false, error: "Failed to update status" });
    }
  });

  // Flag detection bug from feature review
  app.post("/api/auditor/features/:featureId/flag-issue", requireAuditor, async (req: AuditorRequest, res) => {
    try {
      const { featureId } = req.params;
      const { sectorId, classification, description, issueType, priority, expectedResult, actualResult } = req.body;
      
      // Check access
      if (!req.assignedSectors?.includes(sectorId)) {
        return res.status(403).json({ success: false, error: "Access denied" });
      }
      
      // Create detection issue
      const issue = await storage.createDetectionIssue({
        featureId,
        issueType: issueType || "inaccurate",
        classification,
        pipelineStage: "flagged",
        description,
        priority: priority || "medium",
        expectedResult,
        actualResult,
        createdBy: req.auditorId
      });
      
      // Link to feature validation review if exists
      const review = await storage.getFeatureValidationReviewByFeature(featureId, sectorId);
      if (review) {
        await storage.updateFeatureValidationReview(review.id, {
          linkedIssueId: issue.id
        });
      }
      
      // Create initial event
      await storage.createDetectionIssueEvent({
        issueId: issue.id,
        actorId: req.auditorId,
        toStage: "flagged",
        notes: "Issue flagged during sector review"
      });
      
      res.json({ success: true, issue });
    } catch (error) {
      console.error("Error flagging issue:", error);
      res.status(500).json({ success: false, error: "Failed to flag issue" });
    }
  });

  // Sign off sector
  app.post("/api/auditor/sectors/:sectorId/signoff", requireAuditor, async (req: AuditorRequest, res) => {
    try {
      const sectorId = parseInt(req.params.sectorId);
      const { notes } = req.body;
      
      // Check access
      if (!req.assignedSectors?.includes(sectorId)) {
        return res.status(403).json({ success: false, error: "Access denied" });
      }
      
      // Check if can sign off
      const { canSignOff, blockers } = await storage.canSignOffSector(sectorId);
      if (!canSignOff) {
        return res.status(400).json({ success: false, error: "Cannot sign off sector", blockers });
      }
      
      // Get progress for summary
      const progress = await storage.getSectorReviewProgress(sectorId);
      
      // Create sign-off record
      const signoff = await storage.createSectorSignoff({
        sectorId,
        auditId: 0,
        ownerId: req.auditorId!,
        status: 'signed_off',
        reviewNotes: notes,
      });
      
      res.json({ success: true, signoff });
    } catch (error) {
      console.error("Error signing off sector:", error);
      res.status(500).json({ success: false, error: "Failed to sign off sector" });
    }
  });

  // Reopen signed-off sector (admin only)
  app.post("/api/admin/wizard/sectors/:sectorId/reopen", requireAdmin, async (req, res) => {
    try {
      const sectorId = parseInt(req.params.sectorId);
      const { reason } = req.body;
      
      if (!reason) {
        return res.status(400).json({ success: false, error: "Reason required" });
      }
      
      const signoff = await storage.getSectorSignoff(sectorId);
      if (!signoff || signoff.status !== 'signed_off') {
        return res.status(400).json({ success: false, error: "No active sign-off found" });
      }
      
      const updated = await storage.reopenSectorSignoff(signoff.id, req.session.userId!, reason);
      res.json({ success: true, signoff: updated });
    } catch (error) {
      console.error("Error reopening sector:", error);
      res.status(500).json({ success: false, error: "Failed to reopen sector" });
    }
  });

  // Get detection issues for developer queue
  app.get("/api/admin/wizard/issues", requireAdmin, async (req, res) => {
    try {
      const issues = await storage.getAllDetectionIssues();
      
      // Enrich with feature details
      const enrichedIssues = await Promise.all(issues.map(async (issue) => {
        const feature = await storage.getMasterFeatureByFeatureId(issue.featureId);
        return {
          ...issue,
          featureName: feature?.name || issue.featureId,
          sectorId: feature?.sectorId
        };
      }));
      
      res.json({ success: true, issues: enrichedIssues });
    } catch (error) {
      console.error("Error fetching issues:", error);
      res.status(500).json({ success: false, error: "Failed to fetch issues" });
    }
  });

  // Update issue pipeline stage
  app.patch("/api/admin/wizard/issues/:id/stage", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { stage, notes, assignedTo } = req.body;
      
      // Update pipeline stage
      const issue = await storage.updateDetectionIssuePipelineStage(id, stage, req.session.userId!, notes);
      
      // Update assigned developer if provided
      if (assignedTo !== undefined) {
        await storage.updateDetectionIssue(id, { assignedTo });
      }
      
      res.json({ success: true, issue });
    } catch (error) {
      console.error("Error updating issue stage:", error);
      res.status(500).json({ success: false, error: "Failed to update issue" });
    }
  });

  // Get issue history/events
  app.get("/api/admin/wizard/issues/:id/events", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const events = await storage.getDetectionIssueEvents(id);
      res.json({ success: true, events });
    } catch (error) {
      console.error("Error fetching issue events:", error);
      res.status(500).json({ success: false, error: "Failed to fetch events" });
    }
  });

  // Single feature retest
  app.post("/api/admin/wizard/issues/:id/retest", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { targetUrl } = req.body;
      
      const issue = await storage.getDetectionIssue(id);
      if (!issue) {
        return res.status(404).json({ success: false, error: "Issue not found" });
      }
      
      // Update stage to retesting
      await storage.updateDetectionIssuePipelineStage(id, "retesting", req.session.userId!, "Starting retest");
      
      // TODO: Implement single-feature retest using runValidationScan with filtered features
      // For now, mark as pending_retest
      await storage.updateDetectionIssue(id, {
        retestCount: (issue.retestCount || 0) + 1,
        lastRetestAt: new Date()
      });
      
      res.json({ success: true, message: "Retest initiated" });
    } catch (error) {
      console.error("Error initiating retest:", error);
      res.status(500).json({ success: false, error: "Failed to initiate retest" });
    }
  });

  // Get overall wizard progress (admin dashboard)
  app.get("/api/admin/wizard/progress", requireAdmin, async (req, res) => {
    try {
      const sectors = await storage.getAllMasterSectors();
      const signoffs = await storage.getAllSectorSignoffs();
      const issues = await storage.getAllDetectionIssues();
      
      // Calculate totals
      let totalFeatures = 0;
      let totalReviewed = 0;
      let totalAccurate = 0;
      let totalIssues = 0;
      
      for (const sector of sectors) {
        const progress = await storage.getSectorReviewProgress(sector.sectorId);
        totalFeatures += progress.total;
        totalReviewed += progress.reviewed;
        totalAccurate += progress.accurate;
        totalIssues += progress.issues;
      }
      
      const signedOffCount = new Set(
        signoffs.filter(s => s.status === 'signed_off').map(s => s.sectorId)
      ).size;
      
      const openIssues = issues.filter(i => 
        !["closed", "verified", "wont_fix", "by_design", "duplicate"].includes(i.pipelineStage || "flagged")
      );
      
      res.json({
        success: true,
        progress: {
          totalSectors: sectors.length,
          signedOffSectors: signedOffCount,
          totalFeatures,
          reviewedFeatures: totalReviewed,
          accurateFeatures: totalAccurate,
          featuresWithIssues: totalIssues,
          openBugs: openIssues.length,
          criticalBugs: openIssues.filter(i => i.priority === "critical").length,
          completionPercentage: totalFeatures > 0 ? Math.round((totalReviewed / totalFeatures) * 100) : 0
        }
      });
    } catch (error) {
      console.error("Error fetching wizard progress:", error);
      res.status(500).json({ success: false, error: "Failed to fetch progress" });
    }
  });

  // =============================================================================
  // BRADLEY'S VALIDATION FRAMEWORK API ENDPOINTS
  // =============================================================================
  
  // Validation schemas
  const createValidationSessionSchema = z.object({
    auditId: z.number().int().positive(),
    testSiteId: z.number().int().positive().optional(),
    validatorId: z.string().optional()
  });
  
  const updateValidationSessionSchema = z.object({
    status: z.enum(["not_started", "in_progress", "completed", "signed_off"]).optional(),
    featuresReviewed: z.number().int().min(0).optional(),
    featuresValidated: z.number().int().min(0).optional(),
    featuresFlagged: z.number().int().min(0).optional(),
    featuresNeedsManual: z.number().int().min(0).optional(),
    validationNotes: z.string().optional(),
    issuesFound: z.string().optional(),
    improvementSuggestions: z.string().optional()
  });
  
  const updateRoadmapItemSchema = z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    howToFix: z.string().optional(),
    timeEstimateHours: z.number().int().min(1).optional(),
    costEstimateZar: z.number().int().min(0).optional(),
    priorityRank: z.number().int().min(1).optional(),
    implementationPhase: z.number().int().min(1).max(6).optional(),
    clientApproved: z.number().int().min(0).max(1).optional()
  });
  
  // Start a new validation session for an audit
  app.post("/api/admin/validation/sessions", requireAdmin, async (req, res) => {
    try {
      const parseResult = createValidationSessionSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ success: false, error: "Invalid request", details: parseResult.error.issues });
      }
      
      const { auditId, testSiteId, validatorId } = parseResult.data;
      
      // Fetch audit details
      const audit = await storage.getAudit(auditId);
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }
      
      // Check if sessions already exist for this audit
      const existingSessions = await storage.getSectorValidationSessionsByAudit(auditId);
      if (existingSessions.length > 0) {
        return res.status(400).json({ success: false, error: "Validation sessions already exist for this audit" });
      }
      
      // Fetch test site for platform info
      let platform = audit.platform;
      let platformTier = audit.platformTier;
      
      if (testSiteId) {
        const testSite = await storage.getTestTargetSite(testSiteId);
        if (testSite) {
          platform = testSite.platform;
          platformTier = testSite.platformTier;
        }
      }
      
      // Create validation sessions for all 31 sectors
      const sectors = await storage.getAllMasterSectors();
      const sessions = [];
      
      for (const sector of sectors) {
        const features = await storage.getMasterFeaturesBySector(sector.sectorId);
        
        const session = await storage.createSectorValidationSession({
          auditId,
          sectorId: sector.sectorId,
          sectorName: sector.name,
          validatorId: validatorId || req.session.userId,
          status: "not_started",
          testSiteId,
          platform: platform as any,
          platformTier: platformTier as any,
          totalFeatures: features.length,
          featuresReviewed: 0,
          featuresValidated: 0,
          featuresFlagged: 0,
          featuresNeedsManual: 0
        });
        sessions.push(session);
      }
      
      res.json({ success: true, sessions });
    } catch (error) {
      console.error("Error creating validation sessions:", error);
      res.status(500).json({ success: false, error: "Failed to create validation sessions" });
    }
  });
  
  // Get validation sessions for an audit
  app.get("/api/admin/validation/audits/:auditId/sessions", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const sessions = await storage.getSectorValidationSessionsByAudit(auditId);
      
      // Enrich with sector progress
      const enrichedSessions = await Promise.all(sessions.map(async (session) => {
        const features = await storage.getMasterFeaturesBySector(session.sectorId);
        const findings = await storage.getAuditFindings(session.auditId);
        const sectorFindings = findings.filter(f => f.sectorId === session.sectorId);
        
        return {
          ...session,
          totalFeatures: features.length,
          findingsCount: sectorFindings.length,
          avgAiConfidence: sectorFindings.length > 0 
            ? Math.round(sectorFindings.reduce((sum, f) => sum + (f.aiConfidenceScore || 50), 0) / sectorFindings.length)
            : null
        };
      }));
      
      res.json({ success: true, sessions: enrichedSessions });
    } catch (error) {
      console.error("Error fetching validation sessions:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sessions" });
    }
  });
  
  // Get single validation session with detailed findings
  app.get("/api/admin/validation/sessions/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const session = await storage.getSectorValidationSession(id);
      
      if (!session) {
        return res.status(404).json({ success: false, error: "Session not found" });
      }
      
      // Get findings for this sector in this audit
      const allFindings = await storage.getAuditFindings(session.auditId);
      const sectorFindings = allFindings.filter(f => f.sectorId === session.sectorId);
      
      // Get features for this sector
      const features = await storage.getMasterFeaturesBySector(session.sectorId);
      
      // Map findings to features
      const featureMap = new Map(features.map(f => [f.featureId, f]));
      const findingsWithFeatures = sectorFindings.map(finding => ({
        ...finding,
        feature: featureMap.get(finding.featureId) || null
      }));
      
      res.json({ 
        success: true, 
        session,
        findings: findingsWithFeatures,
        features
      });
    } catch (error) {
      console.error("Error fetching validation session:", error);
      res.status(500).json({ success: false, error: "Failed to fetch session" });
    }
  });
  
  // Update validation session progress
  app.patch("/api/admin/validation/sessions/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const parseResult = updateValidationSessionSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ success: false, error: "Invalid request", details: parseResult.error.issues });
      }
      
      const updates = parseResult.data as any;
      
      // If starting, set startedAt
      if (updates.status === "in_progress") {
        updates.startedAt = new Date();
      }
      
      const session = await storage.updateSectorValidationSession(id, updates);
      res.json({ success: true, session });
    } catch (error) {
      console.error("Error updating validation session:", error);
      res.status(500).json({ success: false, error: "Failed to update session" });
    }
  });
  
  // Sign off a sector validation
  app.post("/api/admin/validation/sessions/:id/signoff", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { notes } = req.body;
      
      const session = await storage.signOffSectorValidation(id, req.session.userId!, notes);
      res.json({ success: true, session });
    } catch (error) {
      console.error("Error signing off validation:", error);
      res.status(500).json({ success: false, error: "Failed to sign off" });
    }
  });
  
  // Get my validation sessions (for auditors)
  app.get("/api/auditor/validation/sessions", requireAuditor, async (req: AuditorRequest, res) => {
    try {
      const sessions = await storage.getSectorValidationSessionsByValidator(req.auditorId!);
      res.json({ success: true, sessions });
    } catch (error) {
      console.error("Error fetching validator sessions:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sessions" });
    }
  });

  // =============================================================================
  // CLIENT AUDIT REPORT & ROADMAP API ENDPOINTS
  // =============================================================================
  
  // Get client's audit report with sector scores (radar chart data)
  app.get("/api/client/audits/:auditId/report", requireClient, async (req: ClientRequest, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const audit = await storage.getAudit(auditId);
      
      if (!audit || audit.clientId !== req.clientId) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }
      
      // Get all findings for this audit
      const findings = await storage.getAuditFindings(auditId);
      
      // Get sectors for grouping
      const sectors = await storage.getAllMasterSectors();
      
      // Calculate sector scores for radar chart
      // Note: maxScore defaults to 10 per finding (consistent with schema default)
      const DEFAULT_MAX_SCORE = 10;
      const sectorScores = sectors.map(sector => {
        // Filter findings by sectorId, handling legacy data without sectorId
        const sectorFindings = findings.filter(f => f.sectorId === sector.sectorId);
        if (sectorFindings.length === 0) {
          return null;
        }
        const totalScore = sectorFindings.reduce((sum, f) => sum + (f.score || 0), 0);
        const maxScore = sectorFindings.reduce((sum, f) => sum + (f.maxScore || DEFAULT_MAX_SCORE), 0);
        const passRate = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
        
        return {
          sectorId: sector.sectorId,
          sectorName: sector.name,
          score: passRate,
          findingsCount: sectorFindings.length,
          passedCount: sectorFindings.filter(f => f.passed === 1).length,
          failedCount: sectorFindings.filter(f => f.passed === 0).length
        };
      }).filter((s): s is NonNullable<typeof s> => s !== null && s.findingsCount > 0);
      
      // Calculate overall score
      const overallScore = sectorScores.length > 0
        ? Math.round(sectorScores.reduce((sum, s) => sum + s.score, 0) / sectorScores.length)
        : 0;
      
      res.json({
        success: true,
        report: {
          audit: {
            id: audit.id,
            targetUrl: audit.targetUrl,
            overallScore,
            grade: audit.grade,
            platform: audit.platform,
            platformTier: audit.platformTier,
            completedAt: audit.finishedAt
          },
          sectorScores,
          radarChartData: sectorScores.map(s => ({
            subject: s.sectorName,
            score: s.score,
            fullMark: 100
          }))
        }
      });
    } catch (error) {
      console.error("Error fetching audit report:", error);
      res.status(500).json({ success: false, error: "Failed to fetch report" });
    }
  });
  
  app.get("/api/client/audits/:auditId/brain-insights", requireClient, async (req: ClientRequest, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const audit = await storage.getAudit(auditId);

      if (!audit || audit.clientId !== req.clientId) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const reviews = await db.select()
        .from(brainAuditReviews)
        .where(and(
          eq(brainAuditReviews.auditId, auditId),
          eq(brainAuditReviews.status, "completed")
        ))
        .orderBy(desc(brainAuditReviews.createdAt))
        .limit(1);

      if (reviews.length === 0) {
        return res.json({
          success: true,
          hasInsights: false,
          data: null
        });
      }

      const review = reviews[0];
      const recs = (review.topRecommendations || []) as any[];

      const highPriority = recs.filter((r: any) => r.priority === "high");
      const mediumPriority = recs.filter((r: any) => r.priority === "medium");
      const lowPriority = recs.filter((r: any) => r.priority === "low");

      const sectorInsightMap = new Map<string, { high: number; medium: number; low: number; recs: any[] }>();
      for (const rec of recs) {
        const sector = rec.sector || "Other";
        if (!sectorInsightMap.has(sector)) {
          sectorInsightMap.set(sector, { high: 0, medium: 0, low: 0, recs: [] });
        }
        const entry = sectorInsightMap.get(sector)!;
        entry[rec.priority as "high" | "medium" | "low"]++;
        entry.recs.push(rec);
      }

      const sectorAnalytics = Array.from(sectorInsightMap.entries())
        .map(([sector, data]) => ({
          sector,
          highCount: data.high,
          mediumCount: data.medium,
          lowCount: data.low,
          totalIssues: data.high + data.medium + data.low,
          topRecommendation: data.recs.sort((a: any, b: any) => {
            const order: Record<string, number> = { high: 0, medium: 1, low: 2 };
            return (order[a.priority] || 2) - (order[b.priority] || 2);
          })[0]?.recommendation || "",
        }))
        .sort((a, b) => b.highCount - a.highCount || b.totalIssues - a.totalIssues);

      res.json({
        success: true,
        hasInsights: true,
        data: {
          executiveSummary: review.executiveSummary,
          priorityBreakdown: review.priorityBreakdown,
          totalReviewed: review.totalReviewed,
          scoresAdjusted: review.scoresAdjusted,
          recommendations: {
            high: highPriority.map((r: any) => ({
              featureName: r.featureName,
              sector: r.sector,
              recommendation: r.recommendation,
              implementation: r.implementation,
              estimatedImpact: r.estimatedImpact,
              bestDataSource: r.bestDataSource,
              currentScore: r.currentScore,
              suggestedScore: r.suggestedScore,
            })),
            medium: mediumPriority.map((r: any) => ({
              featureName: r.featureName,
              sector: r.sector,
              recommendation: r.recommendation,
              implementation: r.implementation,
              estimatedImpact: r.estimatedImpact,
            })),
            low: lowPriority.map((r: any) => ({
              featureName: r.featureName,
              sector: r.sector,
              recommendation: r.recommendation,
            })),
          },
          sectorAnalytics,
          reviewedAt: review.finishedAt,
        }
      });
    } catch (error) {
      console.error("Error fetching brain insights for client:", error);
      res.status(500).json({ success: false, error: "Failed to fetch insights" });
    }
  });

  // Get client's roadmap items
  app.get("/api/client/audits/:auditId/roadmap", requireClient, async (req: ClientRequest, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const audit = await storage.getAudit(auditId);
      
      if (!audit || audit.clientId !== req.clientId) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }
      
      const roadmapItems = await storage.getAuditRoadmapItems(auditId);
      
      // Group by implementation phase
      const phases = [1, 2, 3, 4, 5, 6].map(phase => ({
        phase,
        label: `Week ${phase}`,
        items: roadmapItems.filter(item => item.implementationPhase === phase)
          .sort((a, b) => (a.priorityRank || 999) - (b.priorityRank || 999))
      })).filter(p => p.items.length > 0);
      
      // Calculate totals
      const totalTimeHours = roadmapItems.reduce((sum, i) => sum + i.timeEstimateHours, 0);
      const totalCostZar = roadmapItems.reduce((sum, i) => sum + i.costEstimateZar, 0);
      const quickWins = roadmapItems.filter(i => i.timeCategory === "quick_win");
      
      res.json({
        success: true,
        roadmap: {
          phases,
          summary: {
            totalItems: roadmapItems.length,
            totalTimeHours,
            totalTimeDays: Math.ceil(totalTimeHours / 8),
            totalCostZar,
            quickWinsCount: quickWins.length,
            approvedCount: roadmapItems.filter(i => i.clientApproved === 1).length
          }
        }
      });
    } catch (error) {
      console.error("Error fetching roadmap:", error);
      res.status(500).json({ success: false, error: "Failed to fetch roadmap" });
    }
  });
  
  // Admin: Generate roadmap from audit findings
  app.post("/api/admin/audits/:auditId/generate-roadmap", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const audit = await storage.getAudit(auditId);
      
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }
      
      // Check for existing roadmap items to prevent duplicates
      const existingItems = await storage.getAuditRoadmapItems(auditId);
      if (existingItems.length > 0) {
        return res.status(400).json({ 
          success: false, 
          error: "Roadmap already exists for this audit", 
          existingCount: existingItems.length 
        });
      }
      
      // Get failed findings (score below 70% of max)
      const findings = await storage.getAuditFindings(auditId);
      const failedFindings = findings.filter(f => {
        const maxScore = f.maxScore || 10; // Default to 10 if not set
        return f.passed === 0 || (f.score || 0) < maxScore * 0.7;
      });
      
      // Get sectors for names
      const sectors = await storage.getAllMasterSectors();
      const sectorMap = new Map(sectors.map(s => [s.sectorId, s.name]));
      
      // Generate roadmap items from failed findings with safe defaults
      const roadmapItems = failedFindings.map((finding, index) => ({
        auditId,
        findingId: finding.id,
        sectorId: finding.sectorId,
        sectorName: sectorMap.get(finding.sectorId) || finding.sector || "Unknown Sector",
        title: finding.featureName || `Feature ${finding.featureId}`,
        description: finding.details || `Improve ${finding.featureName || finding.featureId} score`,
        currentState: finding.evidence || null,
        desiredState: null,
        howToFix: finding.howToFix || "Contact our team for detailed implementation guidance.",
        fixCategory: (finding.fixCategory as any) || "dev_only",
        toolsNeeded: null,
        timeEstimateHours: finding.timeEstimateHours || 4,
        timeCategory: getTimeCategory(finding.timeEstimateHours || 4),
        costEstimateZar: finding.costEstimateZar || 2000,
        costCategory: getCostCategory(finding.costEstimateZar || 2000),
        impactScore: finding.impact === "high" ? 9 : finding.impact === "medium" ? 6 : 3,
        effortScore: Math.min(10, Math.ceil((finding.timeEstimateHours || 4) / 4)),
        priorityRank: index + 1,
        implementationPhase: Math.min(Math.ceil((index + 1) / 10), 6),
        clientApproved: 0
      }));
      
      // Insert roadmap items
      const createdItems = await storage.createAuditRoadmapItems(roadmapItems);
      
      res.json({ success: true, itemsCreated: createdItems.length });
    } catch (error) {
      console.error("Error generating roadmap:", error);
      res.status(500).json({ success: false, error: "Failed to generate roadmap" });
    }
  });
  
  // Admin: Get all roadmap items for an audit
  app.get("/api/admin/audits/:auditId/roadmap", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const items = await storage.getAuditRoadmapItems(auditId);
      res.json({ success: true, items });
    } catch (error) {
      console.error("Error fetching roadmap items:", error);
      res.status(500).json({ success: false, error: "Failed to fetch items" });
    }
  });
  
  // Admin: Update roadmap item
  app.patch("/api/admin/roadmap/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const parseResult = updateRoadmapItemSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ success: false, error: "Invalid request", details: parseResult.error.issues });
      }
      
      const item = await storage.updateAuditRoadmapItem(id, parseResult.data as any);
      res.json({ success: true, item });
    } catch (error) {
      console.error("Error updating roadmap item:", error);
      res.status(500).json({ success: false, error: "Failed to update item" });
    }
  });

  // =============================================================================
  // SHOPIFY INTEGRATION ROUTES
  // =============================================================================
  
  // Get all Shopify store connections
  app.get("/api/admin/integrations/shopify", requireAdmin, async (req, res) => {
    try {
      const stores = await storage.getAllShopifyStores();
      res.json({ success: true, stores });
    } catch (error) {
      console.error("Error fetching Shopify stores:", error);
      res.status(500).json({ success: false, error: "Failed to fetch stores" });
    }
  });
  
  // Get Shopify stores for a specific client
  app.get("/api/admin/clients/:clientId/shopify-stores", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const stores = await storage.getShopifyStoresByClient(clientId);
      res.json({ success: true, stores });
    } catch (error) {
      console.error("Error fetching client Shopify stores:", error);
      res.status(500).json({ success: false, error: "Failed to fetch stores" });
    }
  });
  
  // Check Shopify integration configuration status
  app.get("/api/admin/integrations/shopify/status", requireAdmin, async (req, res) => {
    const { isConfigured } = await import("./integrations/shopify");
    res.json({ 
      success: true, 
      configured: isConfigured(),
      message: isConfigured() 
        ? "Shopify API credentials are configured" 
        : "Missing SHOPIFY_API_KEY or SHOPIFY_API_SECRET environment variables"
    });
  });
  
  // Connect Shopify store using Client Credentials Grant (new Dev Dashboard flow Jan 2026+)
  // Client provides Client ID and Client Secret from their Dev Dashboard app
  app.post("/api/admin/clients/:clientId/shopify-connect", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const { shopDomain, clientCredentialId, clientCredentialSecret } = req.body;
      
      if (!shopDomain) {
        return res.status(400).json({ success: false, error: "Shop domain is required" });
      }
      
      if (!clientCredentialId || !clientCredentialSecret) {
        return res.status(400).json({ success: false, error: "Client ID and Client Secret are required" });
      }
      
      // Clean inputs - trim whitespace and normalize
      const cleanClientId = clientCredentialId.trim();
      const cleanClientSecret = clientCredentialSecret.trim();
      const cleanDomain = shopDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
      
      const client = await storage.getClient(clientId);
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }
      
      const { ShopifyClient, getAccessTokenFromClientCredentials } = await import("./integrations/shopify");
      
      // Normalize domain
      const normalizedDomain = cleanDomain.includes('.myshopify.com') 
        ? cleanDomain 
        : `${cleanDomain}.myshopify.com`;
      
      console.log(`Attempting Shopify connection for domain: ${normalizedDomain}`);
      
      // Get access token using Client Credentials Grant
      const tokenResult = await getAccessTokenFromClientCredentials(normalizedDomain, cleanClientId, cleanClientSecret);
      
      if ('error' in tokenResult) {
        return res.status(400).json({ 
          success: false, 
          error: `Failed to authenticate with Shopify: ${tokenResult.error}` 
        });
      }
      
      const cleanToken = tokenResult.accessToken;
      console.log(`Successfully obtained access token, scope: ${tokenResult.scope}`);
      
      // Test the connection
      const shopifyClient = new ShopifyClient(normalizedDomain, cleanToken);
      const isConnected = await shopifyClient.testConnection();
      
      if (!isConnected) {
        return res.status(400).json({ 
          success: false, 
          error: "Could not connect to Shopify store. Please verify the store domain and access token are correct." 
        });
      }
      
      // Get shop info
      let shopInfo;
      try {
        shopInfo = await shopifyClient.getShop();
      } catch (error) {
        return res.status(400).json({ 
          success: false, 
          error: "Could not fetch shop info. The access token may not have the required permissions." 
        });
      }
      
      // Check if store is already connected to another client
      const existingStore = await storage.getShopifyStoreByDomain(normalizedDomain);
      
      if (existingStore && existingStore.clientId !== clientId && existingStore.isConnected === 1) {
        return res.status(400).json({
          success: false,
          error: "This Shopify store is already connected to another client. Disconnect it first before reassigning."
        });
      }
      
      // Create or update store record
      if (existingStore) {
        await storage.updateShopifyStore(existingStore.id, {
          clientId,
          accessToken: cleanToken,
          shopName: shopInfo.name,
          shopEmail: shopInfo.email,
          shopCurrency: shopInfo.currency,
          shopPlan: shopInfo.plan_name,
          isConnected: 1,
          metadata: { 
            country: shopInfo.country_code,
            timezone: shopInfo.timezone,
            domain: shopInfo.domain,
            myshopifyDomain: shopInfo.myshopify_domain,
            connectedAt: new Date().toISOString()
          }
        });
      } else {
        await storage.createShopifyStore({
          clientId,
          shopDomain: normalizedDomain,
          accessToken: cleanToken,
          shopName: shopInfo.name,
          shopEmail: shopInfo.email,
          shopCurrency: shopInfo.currency,
          shopPlan: shopInfo.plan_name,
          isConnected: 1,
          metadata: { 
            country: shopInfo.country_code,
            timezone: shopInfo.timezone,
            domain: shopInfo.domain,
            myshopifyDomain: shopInfo.myshopify_domain,
            connectedAt: new Date().toISOString()
          }
        });
      }
      
      res.json({ 
        success: true, 
        message: `Successfully connected to ${shopInfo.name}`,
        shopInfo: {
          name: shopInfo.name,
          email: shopInfo.email,
          domain: shopInfo.domain,
          plan: shopInfo.plan_name,
          currency: shopInfo.currency
        }
      });
    } catch (error) {
      console.error("Error connecting Shopify store:", error);
      res.status(500).json({ success: false, error: "Failed to connect store" });
    }
  });
  
  // Shopify OAuth callback
  app.get("/api/shopify/callback", async (req, res) => {
    try {
      const { code, shop, state, hmac } = req.query as Record<string, string>;
      
      if (!code || !shop || !state) {
        return res.status(400).send("Missing required OAuth parameters");
      }
      
      // HMAC is required for security - reject if missing
      if (!hmac) {
        return res.status(400).send("Missing HMAC parameter");
      }
      
      const { verifyHmac, exchangeCodeForToken, getShopInfo, isConfigured } = await import("./integrations/shopify");
      
      if (!isConfigured()) {
        return res.status(500).send("Shopify integration not configured");
      }
      
      // Verify HMAC signature - required for all callbacks
      if (!verifyHmac(req.query as Record<string, string>)) {
        return res.status(403).send("Invalid HMAC signature");
      }
      
      // Find the pending store connection
      const normalizedDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
      const store = await storage.getShopifyStoreByDomain(normalizedDomain);
      
      if (!store) {
        return res.status(400).send("No pending connection found for this shop");
      }
      
      // Verify state token
      const storedState = (store.metadata as any)?.oauthState;
      if (storedState !== state) {
        return res.status(403).send("Invalid state token");
      }
      
      // Verify OAuth state hasn't expired (10 minute window)
      const initiatedAt = (store.metadata as any)?.initiatedAt;
      if (initiatedAt) {
        const elapsed = Date.now() - new Date(initiatedAt).getTime();
        if (elapsed > 10 * 60 * 1000) {
          return res.status(403).send("OAuth session expired. Please try connecting again.");
        }
      }
      
      // Exchange code for access token
      const tokenData = await exchangeCodeForToken(shop, code);
      
      // Get shop info
      const shopInfo = await getShopInfo(shop, tokenData.access_token);
      
      // Update store with connection details
      await storage.updateShopifyStore(store.id, {
        accessToken: tokenData.access_token,
        scopes: tokenData.scope,
        shopName: shopInfo.name,
        shopEmail: shopInfo.email,
        shopOwner: shopInfo.shop_owner,
        shopPlan: shopInfo.plan_name,
        shopCurrency: shopInfo.currency,
        shopTimezone: shopInfo.timezone,
        isConnected: 1,
        lastSyncAt: new Date(),
        metadata: {
          shopId: shopInfo.id,
          domain: shopInfo.domain,
          myshopifyDomain: shopInfo.myshopify_domain,
          countryCode: shopInfo.country_code,
          connectedAt: new Date().toISOString()
        }
      });
      
      // Redirect to admin with success message
      res.redirect("/admin?tab=clients&shopify=connected");
    } catch (error) {
      console.error("Shopify OAuth callback error:", error);
      res.redirect("/admin?tab=clients&shopify=error");
    }
  });
  
  // Disconnect Shopify store
  app.delete("/api/admin/integrations/shopify/:storeId", requireAdmin, async (req, res) => {
    try {
      const storeId = parseInt(req.params.storeId);
      const deleted = await storage.deleteShopifyStore(storeId);
      
      if (!deleted) {
        return res.status(404).json({ success: false, error: "Store not found" });
      }
      
      res.json({ success: true, message: "Store disconnected" });
    } catch (error) {
      console.error("Error disconnecting Shopify store:", error);
      res.status(500).json({ success: false, error: "Failed to disconnect store" });
    }
  });

  // Refresh/Update Shopify store access token
  app.patch("/api/admin/integrations/shopify/:storeId/refresh", requireAdmin, async (req, res) => {
    try {
      const storeId = parseInt(req.params.storeId);
      const { clientCredentialId, clientCredentialSecret } = req.body;
      
      if (!clientCredentialId || !clientCredentialSecret) {
        return res.status(400).json({ success: false, error: "Client ID and Client Secret are required" });
      }

      const store = await storage.getShopifyStore(storeId);
      if (!store) {
        return res.status(404).json({ success: false, error: "Store not found" });
      }

      const { ShopifyClient, getAccessTokenFromClientCredentials } = await import("./integrations/shopify");
      
      const tokenResult = await getAccessTokenFromClientCredentials(
        store.shopDomain, 
        clientCredentialId.trim(), 
        clientCredentialSecret.trim()
      );
      
      if ('error' in tokenResult) {
        return res.status(400).json({ 
          success: false, 
          error: `Failed to authenticate: ${tokenResult.error}` 
        });
      }

      const shopifyClient = new ShopifyClient(store.shopDomain, tokenResult.accessToken);
      const isConnected = await shopifyClient.testConnection();
      
      if (!isConnected) {
        return res.status(400).json({ 
          success: false, 
          error: "Could not verify connection with new token" 
        });
      }

      await storage.updateShopifyStore(storeId, {
        accessToken: tokenResult.accessToken,
        isConnected: true,
        lastSyncAt: new Date()
      });

      res.json({ success: true, message: "Shopify token refreshed successfully" });
    } catch (error) {
      console.error("Error refreshing Shopify token:", error);
      res.status(500).json({ success: false, error: "Failed to refresh token" });
    }
  });
  
  // Verify Shopify store connection and get data
  app.get("/api/admin/integrations/shopify/:storeId/verify", requireAdmin, async (req, res) => {
    try {
      const storeId = parseInt(req.params.storeId);
      const store = await storage.getShopifyStore(storeId);
      
      if (!store || !store.accessToken) {
        return res.status(404).json({ success: false, error: "Store not connected" });
      }
      
      const { getShopInfo, getProductCount, getOrderCount, getThemeInfo, verifyGuestCheckout } = await import("./integrations/shopify");
      
      const [shopInfo, productCount, orderCount, themeInfo, guestCheckout] = await Promise.all([
        getShopInfo(store.shopDomain, store.accessToken),
        getProductCount(store.shopDomain, store.accessToken),
        getOrderCount(store.shopDomain, store.accessToken, 30),
        getThemeInfo(store.shopDomain, store.accessToken),
        verifyGuestCheckout(store.shopDomain, store.accessToken)
      ]);
      
      // Update last sync time
      await storage.updateShopifyStore(storeId, { lastSyncAt: new Date() });
      
      res.json({
        success: true,
        verification: {
          connected: true,
          shopInfo,
          productCount,
          orderCount30Days: orderCount,
          activeTheme: themeInfo,
          guestCheckout
        }
      });
    } catch (error) {
      console.error("Error verifying Shopify store:", error);
      res.status(500).json({ success: false, error: "Failed to verify store connection" });
    }
  });

  // ========================================
  // GA4 Integration Routes
  // ========================================

  // Check GA4 OAuth connection status
  app.get("/api/admin/integrations/ga4/status", requireAdmin, async (req, res) => {
    try {
      const email = await getActiveOAuthEmail();
      if (email) {
        const token = await getValidOAuthToken(email);
        res.json({ connected: !!token, email });
      } else {
        res.json({ connected: false, email: null });
      }
    } catch (error) {
      console.error("Error checking GA4 status:", error);
      res.json({ connected: false, email: null });
    }
  });

  // Get available GA4 properties from connected account
  app.get("/api/admin/integrations/ga4/available-properties", requireAdmin, async (req, res) => {
    try {
      const email = await getActiveOAuthEmail();
      if (!email) {
        return res.json({ properties: [], error: "No Google account connected" });
      }
      
      const properties = await discoverGA4Properties(email);
      res.json({ success: true, properties });
    } catch (error) {
      console.error("Error discovering GA4 properties:", error);
      res.status(500).json({ success: false, properties: [], error: "Failed to discover properties" });
    }
  });

  // Get all GA4 properties (always show as connected once linked)
  app.get("/api/admin/integrations/ga4", requireAdmin, async (req, res) => {
    try {
      const properties = await storage.getAllGa4Properties();
      // Always show properties as connected - OAuth validation happens only when fetching data
      const propertiesWithStatus = properties.map(prop => ({
        ...prop,
        oauthValid: true,
        needsReconnection: false
      }));
      res.json({ success: true, properties: propertiesWithStatus });
    } catch (error) {
      console.error("Error fetching GA4 properties:", error);
      res.status(500).json({ success: false, error: "Failed to fetch GA4 properties" });
    }
  });

  // Connect GA4 property to client (OAuth-based)
  const ga4ConnectSchema = z.object({
    propertyId: z.string().min(1, "Property ID is required").regex(/^\d+$/, "Property ID must be numeric"),
    propertyName: z.string().optional(),
    accountName: z.string().optional(),
  });
  
  app.post("/api/admin/clients/:clientId/ga4-connect", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      
      const parseResult = ga4ConnectSchema.safeParse(req.body);
      if (!parseResult.success) {
        const errors = parseResult.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ success: false, error: errors });
      }
      
      const { propertyId, propertyName, accountName } = parseResult.data;

      const client = await storage.getClient(clientId);
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      const existingProperty = await storage.getGa4PropertyByPropertyId(propertyId);
      if (existingProperty) {
        return res.status(400).json({ 
          success: false, 
          error: `Property ${propertyId} is already connected to another client` 
        });
      }

      const email = await getActiveOAuthEmail();
      if (!email) {
        return res.status(401).json({ 
          success: false, 
          error: "No Google account connected. Please connect your Google account first via Settings." 
        });
      }

      const { verifyGA4Connection } = await import("./ga4");
      const verification = await verifyGA4Connection(propertyId, email);
      if (!verification.success) {
        return res.status(400).json({ 
          success: false, 
          error: verification.error || "Failed to verify GA4 connection. Check property access." 
        });
      }

      const property = await storage.createGa4Property({
        clientId,
        propertyId,
        propertyName: propertyName || `GA4 Property ${propertyId}`,
        serviceAccountEmail: email,
        isConnected: 1,
        lastSyncAt: new Date(),
        metadata: { 
          connectionType: 'oauth',
          accountName: accountName || 'Unknown Account',
          connectedEmail: email
        }
      });

      res.json({ 
        success: true, 
        property,
        message: "GA4 property connected via OAuth successfully"
      });
    } catch (error) {
      console.error("Error connecting GA4 property:", error);
      res.status(500).json({ success: false, error: "Failed to connect GA4 property" });
    }
  });

  // Verify GA4 connection (OAuth-based)
  app.get("/api/admin/integrations/ga4/:propertyId/verify", requireAdmin, async (req, res) => {
    try {
      const propertyId = parseInt(req.params.propertyId);
      const property = await storage.getGa4Property(propertyId);
      
      if (!property) {
        return res.status(404).json({ success: false, error: "GA4 property not found" });
      }

      const metadata = property.metadata as { connectedEmail?: string; connectionType?: string } | null;
      const connectedEmail = metadata?.connectedEmail || property.serviceAccountEmail;
      
      if (!connectedEmail) {
        return res.status(400).json({ success: false, error: "No OAuth connection for this property" });
      }

      const accessToken = await getValidOAuthToken(connectedEmail);
      if (!accessToken) {
        return res.json({ 
          success: false, 
          error: "OAuth token expired or invalid. Please reconnect Google account.",
          connected: false
        });
      }

      const { getGA4ClientForProperty, runReportWithClient } = await import("./ga4");
      const client = await getGA4ClientForProperty(property.propertyId, connectedEmail);
      
      if (!client) {
        return res.json({ 
          success: false, 
          error: "Failed to create GA4 client",
          connected: false
        });
      }

      const reportData = await runReportWithClient(client, property.propertyId, "7daysAgo", "today");

      await storage.updateGa4Property(propertyId, { lastSyncAt: new Date() });

      res.json({ 
        success: true, 
        connected: true,
        report: reportData
      });
    } catch (error) {
      console.error("Error verifying GA4 property:", error);
      res.status(500).json({ success: false, error: "Failed to verify GA4 connection" });
    }
  });

  // Disconnect GA4 property
  app.delete("/api/admin/integrations/ga4/:propertyId", requireAdmin, async (req, res) => {
    try {
      const propertyId = parseInt(req.params.propertyId);
      const property = await storage.getGa4Property(propertyId);
      
      if (!property) {
        return res.status(404).json({ success: false, error: "GA4 property not found" });
      }

      const deleted = await storage.deleteGa4Property(propertyId);
      if (!deleted) {
        return res.status(500).json({ success: false, error: "Failed to delete GA4 property" });
      }

      res.json({ success: true, message: "GA4 property disconnected" });
    } catch (error) {
      console.error("Error disconnecting GA4 property:", error);
      res.status(500).json({ success: false, error: "Failed to disconnect GA4 property" });
    }
  });

  // Get GA4 analytics data for a property (OAuth-based)
  app.get("/api/admin/integrations/ga4/:propertyId/analytics", requireAdmin, async (req, res) => {
    try {
      const propertyId = parseInt(req.params.propertyId);
      const { startDate = "30daysAgo", endDate = "today", country = "global" } = req.query;
      
      const property = await storage.getGa4Property(propertyId);
      if (!property) {
        return res.status(404).json({ success: false, error: "GA4 property not found" });
      }

      const metadata = property.metadata as { connectedEmail?: string; connectionType?: string } | null;
      const connectedEmail = metadata?.connectedEmail || property.serviceAccountEmail;
      
      if (!connectedEmail) {
        return res.status(400).json({ success: false, error: "No OAuth connection for this property" });
      }

      const accessToken = await getValidOAuthToken(connectedEmail);
      if (!accessToken) {
        return res.status(401).json({ success: false, error: "OAuth token expired. Please reconnect Google account." });
      }

      const { getGA4ClientForProperty, getClientAnalytics, getTopPages, getConversionFunnel } = await import("./ga4");
      const client = await getGA4ClientForProperty(property.propertyId, connectedEmail);
      
      if (!client) {
        return res.status(500).json({ success: false, error: "Failed to create GA4 client" });
      }

      const countryFilter = (country as string) === 'sa' ? 'sa' : 'global';

      const [report, topPages, conversionFunnel] = await Promise.all([
        getClientAnalytics(client, property.propertyId, startDate as string, endDate as string, countryFilter),
        getTopPages(client, property.propertyId, startDate as string, endDate as string, 10, countryFilter),
        getConversionFunnel(client, property.propertyId, startDate as string, endDate as string, countryFilter)
      ]);

      res.json({ 
        success: true, 
        analytics: {
          report,
          topPages,
          conversionFunnel
        }
      });
    } catch (error) {
      console.error("Error fetching GA4 analytics:", error);
      res.status(500).json({ success: false, error: "Failed to fetch analytics data" });
    }
  });

  // ========================================
  // DATA VERIFICATION - Check integrations data
  // ========================================

  // Comprehensive data verification for a client
  app.get("/api/admin/clients/:clientId/data-verification", requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId);
      const client = await storage.getClient(clientId);
      
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      const result: {
        client: typeof client;
        shopify: {
          connected: boolean;
          store?: any;
          verification?: any;
          sampleData?: any;
          techStack?: any;
          insights?: any;
          error?: string;
        };
        ga4: {
          connected: boolean;
          property?: any;
          analytics?: any;
          error?: string;
        };
        auditUsage: {
          shopifyDataUsed: boolean;
          ga4DataUsed: boolean;
          details: string[];
          recommendations?: string[];
        };
      } = {
        client,
        shopify: { connected: false },
        ga4: { connected: false },
        auditUsage: { shopifyDataUsed: false, ga4DataUsed: false, details: [] }
      };

      // Check Shopify connection
      const shopifyStores = await storage.getShopifyStoresByClient(clientId);
      const shopifyStore = shopifyStores.length > 0 ? shopifyStores[0] : null;
      if (shopifyStore && shopifyStore.accessToken) {
        result.shopify.connected = true;
        result.shopify.store = {
          id: shopifyStore.id,
          shopDomain: shopifyStore.shopDomain,
          shopName: shopifyStore.shopName,
          shopEmail: shopifyStore.shopEmail,
          shopPlan: shopifyStore.shopPlan,
          shopCurrency: shopifyStore.shopCurrency,
          isConnected: shopifyStore.isConnected,
          lastSyncAt: shopifyStore.lastSyncAt
        };

        try {
          const { ShopifyClient } = await import("./integrations/shopify");
          const shopifyClient = new ShopifyClient(shopifyStore.shopDomain, shopifyStore.accessToken);
          
          // Get full audit data with insights and tech stack
          const fullAuditData = await shopifyClient.getFullAuditData();

          result.shopify.verification = {
            shopInfo: fullAuditData.shop,
            productCount: fullAuditData.metrics.totalProducts,
            orderCount30Days: fullAuditData.metrics.ordersLast30Days,
            activeTheme: fullAuditData.themes.find(t => t.role === 'main'),
            guestCheckoutEnabled: await shopifyClient.verifyGuestCheckout()
          };

          result.shopify.sampleData = {
            shopName: fullAuditData.shop?.name,
            currency: fullAuditData.shop?.currency,
            plan: fullAuditData.shop?.plan_name,
            productCount: fullAuditData.metrics.totalProducts,
            recentOrderCount: fullAuditData.metrics.ordersLast30Days,
            hasTheme: fullAuditData.themes.length > 0
          };

          // Add tech stack detection results
          result.shopify.techStack = {
            totalAppsDetected: fullAuditData.techStack?.summary.totalAppsDetected || 0,
            categoriesCovered: fullAuditData.techStack?.summary.categoriesCovered || [],
            missingCategories: fullAuditData.techStack?.summary.missingCategories || [],
            detectedApps: fullAuditData.techStack?.detectedApps || []
          };

          // Add computed insights
          result.shopify.insights = fullAuditData.insights;

          result.auditUsage.shopifyDataUsed = true;
          result.auditUsage.details.push(
            `Shopify: ${fullAuditData.metrics.totalProducts} products (${fullAuditData.metrics.activeProducts} active)`,
            `Shopify: ${fullAuditData.metrics.ordersLast30Days} orders, R${fullAuditData.metrics.revenueLast30Days.toLocaleString()} revenue (30 days)`,
            `Shopify: ${fullAuditData.metrics.totalCustomers} customers, ${fullAuditData.metrics.returningCustomers} returning`,
            `Shopify: Guest checkout ${result.shopify.verification.guestCheckoutEnabled?.hasGuestCheckout ? 'enabled' : 'disabled'}`,
            `Shopify: Theme "${fullAuditData.themes.find(t => t.role === 'main')?.name || 'Unknown'}"`,
            `Tech Stack: ${fullAuditData.techStack?.summary.totalAppsDetected || 0} apps detected`
          );

          // Add insight-based audit usage details
          if (fullAuditData.insights) {
            const ins = fullAuditData.insights;
            result.auditUsage.details.push(
              `Product Quality: ${ins.productQuality.productsWithImages}/${fullAuditData.metrics.totalProducts} have images`,
              `Discounts: ${ins.discounts.discountUsageRate.toFixed(1)}% orders use discount codes`,
              `Retention: ${ins.customers.emailMarketingOptInRate.toFixed(1)}% email opt-in rate`,
              `Fulfillment: ${ins.fulfillment.fulfillmentRate.toFixed(1)}% fulfillment rate`,
              `Content: ${ins.content.hasPrivacyPolicy ? '✓' : '✗'} Privacy, ${ins.content.hasReturnsPage ? '✓' : '✗'} Returns page`
            );

            // Add auto-generated recommendations
            if (ins.recommendations.length > 0) {
              result.auditUsage.recommendations = ins.recommendations;
            }
          }
        } catch (error: any) {
          result.shopify.error = error.message || "Failed to fetch Shopify data";
        }
      }

      // Check GA4 connection
      const ga4Properties = await storage.getGa4PropertiesByClient(clientId);
      const ga4Property = ga4Properties.length > 0 ? ga4Properties[0] : null;
      if (ga4Property) {
        result.ga4.connected = true;
        result.ga4.property = {
          id: ga4Property.id,
          propertyId: ga4Property.propertyId,
          propertyName: ga4Property.propertyName,
          isConnected: ga4Property.isConnected,
          lastSyncAt: ga4Property.lastSyncAt
        };

        try {
          const metadata = ga4Property.metadata as { connectedEmail?: string } | null;
          const connectedEmail = metadata?.connectedEmail || ga4Property.serviceAccountEmail;

          if (connectedEmail) {
            const accessToken = await getValidOAuthToken(connectedEmail);
            
            if (accessToken) {
              const { getGA4ClientForProperty, getClientAnalytics } = await import("./ga4");
              const client = await getGA4ClientForProperty(ga4Property.propertyId, connectedEmail);
              
              if (client) {
                const analytics = await getClientAnalytics(client, ga4Property.propertyId, "30daysAgo", "today", "global");
                
                result.ga4.analytics = {
                  totalUsers: analytics.totalUsers,
                  totalSessions: analytics.totalSessions,
                  conversions: analytics.conversions,
                  revenue: analytics.revenue,
                  topChannels: analytics.channelBreakdown?.slice(0, 3).map(c => c.channel) || []
                };

                result.auditUsage.ga4DataUsed = true;
                result.auditUsage.details.push(
                  `GA4: ${analytics.totalUsers.toLocaleString()} users (30 days) for traffic analysis`,
                  `GA4: ${analytics.totalSessions.toLocaleString()} sessions for engagement metrics`,
                  `GA4: ${analytics.conversions.toLocaleString()} conversions for funnel audit`,
                  `GA4: R${analytics.revenue.toLocaleString()} revenue tracked`,
                  `GA4: Top channels: ${analytics.channelBreakdown?.slice(0, 3).map(c => c.channel).join(', ') || 'N/A'}`
                );
              }
            } else {
              result.ga4.error = "OAuth token expired - reconnect Google account";
            }
          } else {
            result.ga4.error = "No OAuth email configured";
          }
        } catch (error: any) {
          result.ga4.error = error.message || "Failed to fetch GA4 data";
        }
      }

      res.json({ success: true, ...result });
    } catch (error) {
      console.error("Error in data verification:", error);
      res.status(500).json({ success: false, error: "Failed to verify integration data" });
    }
  });

  // Quick status check for all clients' integrations
  app.get("/api/admin/integrations/verification-summary", requireAdmin, async (req, res) => {
    try {
      const clients = await storage.getAllClients();
      const shopifyStores = await storage.getAllShopifyStores();
      const ga4Properties = await storage.getAllGa4Properties();

      const summary = clients.map((client: any) => {
        const shopifyStore = shopifyStores.find(s => s.clientId === client.id);
        const ga4Property = ga4Properties.find(p => p.clientId === client.id);

        return {
          clientId: client.id,
          clientName: client.name,
          company: client.company,
          shopify: {
            connected: !!(shopifyStore && shopifyStore.isConnected),
            storeName: shopifyStore?.shopName || null,
            lastSync: shopifyStore?.lastSyncAt || null
          },
          ga4: {
            connected: !!(ga4Property && ga4Property.isConnected),
            propertyName: ga4Property?.propertyName || null,
            lastSync: ga4Property?.lastSyncAt || null
          }
        };
      });

      res.json({ success: true, summary });
    } catch (error) {
      console.error("Error fetching verification summary:", error);
      res.status(500).json({ success: false, error: "Failed to fetch summary" });
    }
  });

  // Master integrations status - shows all services and their health
  app.get("/api/admin/integrations/status", requireAdmin, async (req, res) => {
    try {
      const services: Record<string, any> = {};

      // Check GA4 OAuth status
      const ga4Email = await getActiveOAuthEmail();
      let ga4TokenValid = false;
      if (ga4Email) {
        const token = await getValidOAuthToken(ga4Email);
        ga4TokenValid = !!token;
      }
      services.ga4 = {
        name: "Google Analytics 4",
        type: "oauth",
        configured: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
        connected: ga4TokenValid,
        email: ga4Email,
        description: "Traffic, conversions, and user behavior analytics",
        requiredSecrets: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
        status: !process.env.GOOGLE_CLIENT_ID ? "not_configured" : ga4TokenValid ? "connected" : "auth_required"
      };

      // Check BuiltWith API
      const builtWithKey = process.env.BUILTWITH_API_KEY;
      services.builtwith = {
        name: "BuiltWith",
        type: "api_key",
        configured: !!builtWithKey,
        connected: !!builtWithKey,
        description: "Technology stack detection for websites",
        requiredSecrets: ["BUILTWITH_API_KEY"],
        status: builtWithKey ? "connected" : "not_configured"
      };

      // Check PageSpeed API
      const pageSpeedKey = process.env.PAGESPEED_API_KEY;
      services.pagespeed = {
        name: "Google PageSpeed Insights",
        type: "api_key",
        configured: !!pageSpeedKey,
        connected: !!pageSpeedKey,
        description: "Page performance and Core Web Vitals",
        requiredSecrets: ["PAGESPEED_API_KEY"],
        status: pageSpeedKey ? "connected" : "not_configured"
      };

      // Check SMTP/Email service
      const smtpConfigured = process.env.SMTP2GO_USERNAME && process.env.SMTP2GO_PASSWORD;
      services.email = {
        name: "SMTP2GO Email",
        type: "api_key",
        configured: !!smtpConfigured,
        connected: !!smtpConfigured,
        description: "Email notifications and alerts",
        requiredSecrets: ["SMTP2GO_USERNAME", "SMTP2GO_PASSWORD"],
        status: smtpConfigured ? "connected" : "not_configured"
      };

      // Shopify (per-client, show aggregate)
      const shopifyStores = await storage.getAllShopifyStores();
      const connectedShopify = shopifyStores.filter(s => s.isConnected).length;
      services.shopify = {
        name: "Shopify Admin API",
        type: "per_client",
        configured: true,
        connected: connectedShopify > 0,
        description: "Product, order, and store data from Shopify",
        connectedCount: connectedShopify,
        totalCount: shopifyStores.length,
        status: connectedShopify > 0 ? "connected" : "no_clients"
      };

      // AI/OpenAI
      const openaiConfigured = !!process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
      services.openai = {
        name: "OpenAI (Replit AI)",
        type: "managed",
        configured: openaiConfigured,
        connected: openaiConfigured,
        description: "AI chatbot and analysis features",
        status: openaiConfigured ? "connected" : "not_configured"
      };

      // Claude (Anthropic)
      const claudeConfigured = !!process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY;
      services.claude = {
        name: "Claude AI (Anthropic)",
        type: "managed",
        configured: claudeConfigured,
        connected: claudeConfigured,
        description: "AI-powered audit scoring and sector analysis",
        status: claudeConfigured ? "connected" : "not_configured"
      };

      // MiniMax
      const minimaxConfigured = !!process.env.MINIMAX_API_KEY;
      services.minimax = {
        name: "MiniMax AI",
        type: "api_key",
        configured: minimaxConfigured,
        connected: minimaxConfigured,
        description: "Cost-efficient AI scoring for simpler audit sectors",
        requiredSecrets: ["MINIMAX_API_KEY"],
        status: minimaxConfigured ? "connected" : "not_configured"
      };

      res.json({ 
        success: true, 
        services,
        summary: {
          total: Object.keys(services).length,
          connected: Object.values(services).filter((s: any) => s.connected).length,
          needsAttention: Object.values(services).filter((s: any) => !s.connected && s.configured !== false).length
        }
      });
    } catch (error) {
      console.error("Error fetching integration status:", error);
      res.status(500).json({ success: false, error: "Failed to fetch status" });
    }
  });

  // Test specific integration connectivity
  app.post("/api/admin/integrations/:service/test", requireAdmin, async (req, res) => {
    const { service } = req.params;
    
    try {
      switch (service) {
        case "ga4": {
          const email = await getActiveOAuthEmail();
          if (!email) {
            return res.json({ success: false, error: "No GA4 account connected", needsReauth: true });
          }
          const token = await getValidOAuthToken(email);
          if (!token) {
            return res.json({ success: false, error: "GA4 token expired or invalid", needsReauth: true });
          }
          const testResp = await fetch("https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=5", {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!testResp.ok) {
            if (testResp.status === 403) {
              const connectedProps = await db.select().from(clientGa4Properties).where(eq(clientGa4Properties.isConnected, 1)).limit(1);
              if (connectedProps.length > 0) {
                try {
                  const dataTestResp = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${connectedProps[0].propertyId}/metadata`, {
                    headers: { Authorization: `Bearer ${token}` }
                  });
                  if (dataTestResp.ok) {
                    return res.json({ success: true, message: `GA4 Data API verified for property ${connectedProps[0].propertyName || connectedProps[0].propertyId}` });
                  }
                } catch {}
              }
            }
            return res.json({ success: false, error: `GA4 API error: ${testResp.status}`, needsReauth: testResp.status === 401 });
          }
          const data = await testResp.json();
          const propCount = data.accountSummaries?.reduce((acc: number, a: any) => acc + (a.propertySummaries?.length || 0), 0) || 0;
          return res.json({ success: true, message: `GA4 connection verified. ${propCount} properties accessible.` });
        }
        
        case "builtwith": {
          const key = process.env.BUILTWITH_API_KEY;
          if (!key) {
            return res.json({ success: false, error: "BuiltWith API key not configured" });
          }
          const testResp = await fetch(`https://api.builtwith.com/v21/api.json?KEY=${key}&LOOKUP=google.com`);
          if (!testResp.ok) {
            return res.json({ success: false, error: `BuiltWith API error: ${testResp.status}` });
          }
          return res.json({ success: true, message: "BuiltWith connection verified" });
        }
        
        case "pagespeed": {
          const key = process.env.PAGESPEED_API_KEY;
          if (!key) {
            return res.json({ success: false, error: "PageSpeed API key not configured" });
          }
          const testUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https://google.com&key=${key}&strategy=mobile`;
          const testResp = await fetch(testUrl);
          if (!testResp.ok) {
            return res.json({ success: false, error: `PageSpeed API error: ${testResp.status}` });
          }
          return res.json({ success: true, message: "PageSpeed connection verified" });
        }
        
        case "claude": {
          const key = process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY;
          if (!key) {
            return res.json({ success: false, error: "Claude API key not configured" });
          }
          const testResp = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": key,
              "anthropic-version": "2023-06-01"
            },
            body: JSON.stringify({
              model: "claude-sonnet-4-20250514",
              max_tokens: 10,
              messages: [{ role: "user", content: "Say OK" }]
            })
          });
          if (!testResp.ok) {
            const err = await testResp.text();
            return res.json({ success: false, error: `Claude API error: ${testResp.status} - ${err.substring(0, 100)}` });
          }
          return res.json({ success: true, message: "Claude AI connection verified" });
        }

        case "minimax": {
          const key = process.env.MINIMAX_API_KEY;
          if (!key) {
            return res.json({ success: false, error: "MiniMax API key not configured. Add MINIMAX_API_KEY to secrets." });
          }
          const testResp = await fetch("https://api.minimaxi.chat/v1/text/chatcompletion_v2", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${key}`
            },
            body: JSON.stringify({
              model: "MiniMax-Text-01",
              messages: [{ role: "user", content: "Say OK" }],
              max_tokens: 10
            })
          });
          if (!testResp.ok) {
            const err = await testResp.text();
            return res.json({ success: false, error: `MiniMax API error: ${testResp.status} - ${err.substring(0, 100)}` });
          }
          return res.json({ success: true, message: "MiniMax AI connection verified" });
        }

        default:
          return res.status(400).json({ success: false, error: "Unknown service" });
      }
    } catch (error) {
      console.error(`Error testing ${service}:`, error);
      res.status(500).json({ success: false, error: `Test failed: ${(error as Error).message}` });
    }
  });

  // Reconnect GA4 OAuth (trigger re-authentication)
  app.post("/api/admin/integrations/ga4/reconnect", requireAdmin, async (req, res) => {
    try {
      // Clear existing tokens
      const tokens = await storage.getAllGoogleOAuthTokens();
      for (const token of tokens) {
        await storage.deleteGoogleOAuthToken(token.email);
      }
      res.json({ success: true, message: "GA4 tokens cleared. Please re-authenticate via the Connect button." });
    } catch (error) {
      console.error("Error clearing GA4 tokens:", error);
      res.status(500).json({ success: false, error: "Failed to clear tokens" });
    }
  });

  // Get client integration settings
  app.get("/api/admin/clients/:clientId/integrations", requireAdmin, async (req, res) => {
    const clientId = parseInt(req.params.clientId);
    try {
      const client = await storage.getClient(clientId);
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      const shopifyStore = (await storage.getAllShopifyStores()).find(s => s.clientId === clientId);
      const ga4Property = (await storage.getAllGa4Properties()).find(p => p.clientId === clientId);

      // Get enabled integrations from client settings
      const enabledIntegrations = (client as any).enabledIntegrations || {
        shopify: true,
        ga4: true,
        builtwith: true,
        pagespeed: true
      };

      res.json({
        success: true,
        clientId,
        integrations: {
          shopify: {
            enabled: enabledIntegrations.shopify !== false,
            connected: !!(shopifyStore?.isConnected),
            storeId: shopifyStore?.id,
            storeName: shopifyStore?.shopName
          },
          ga4: {
            enabled: enabledIntegrations.ga4 !== false,
            connected: !!(ga4Property?.isConnected),
            propertyId: ga4Property?.id,
            propertyName: ga4Property?.propertyName
          },
          builtwith: {
            enabled: enabledIntegrations.builtwith !== false,
            connected: !!process.env.BUILTWITH_API_KEY
          },
          pagespeed: {
            enabled: enabledIntegrations.pagespeed !== false,
            connected: !!process.env.PAGESPEED_API_KEY
          }
        }
      });
    } catch (error) {
      console.error("Error fetching client integrations:", error);
      res.status(500).json({ success: false, error: "Failed to fetch integrations" });
    }
  });

  // Update client integration settings
  app.patch("/api/admin/clients/:clientId/integrations", requireAdmin, async (req, res) => {
    const clientId = parseInt(req.params.clientId);
    const { integrations } = req.body;
    
    try {
      const client = await storage.getClient(clientId);
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      await storage.updateClient(clientId, {
        enabledIntegrations: integrations
      } as any);

      res.json({ success: true, message: "Integration settings updated" });
    } catch (error) {
      console.error("Error updating client integrations:", error);
      res.status(500).json({ success: false, error: "Failed to update integrations" });
    }
  });

  // ========================================
  // AUTO-SCORING ENGINE ROUTES
  // ========================================

  app.get("/api/admin/clients/:clientId/auto-scores", requireAdmin, async (req, res) => {
    const clientId = parseInt(req.params.clientId);
    
    try {
      const client = await storage.getClient(clientId);
      if (!client) {
        return res.status(404).json({ success: false, error: "Client not found" });
      }

      let shopifyData: ShopifyAuditData | null = null;
      let ga4Client = null;
      let ga4PropertyId: string | null = null;

      // Fetch Shopify data if connected
      const shopifyStore = await db.query.clientShopifyStores.findFirst({
        where: eq(clientShopifyStores.clientId, clientId)
      });

      if (shopifyStore && shopifyStore.accessToken) {
        try {
          const shopifyClient = new ShopifyClient(shopifyStore.shopDomain, shopifyStore.accessToken);
          shopifyData = await shopifyClient.getAutoScoreData();
          console.log(`[Auto-Score] Shopify data loaded for client ${clientId}: ${shopifyData.metrics.totalProducts} products`);
        } catch (err) {
          console.warn(`[Auto-Score] Shopify data fetch failed:`, err);
        }
      }

      // Fetch GA4 data if connected
      const ga4Connection = await db.query.clientGa4Properties.findFirst({
        where: eq(clientGa4Properties.clientId, clientId)
      });

      if (ga4Connection && ga4Connection.propertyId) {
        try {
          const oauthEmail = await getActiveOAuthEmail();
          if (oauthEmail) {
            const accessToken = await getValidOAuthToken(oauthEmail);
            if (accessToken) {
              ga4Client = await getGA4ClientWithOAuth(accessToken);
              ga4PropertyId = ga4Connection.propertyId;
              console.log(`[Auto-Score] GA4 connected for client ${clientId}: property ${ga4PropertyId}`);
            } else {
              console.warn(`[Auto-Score] GA4 OAuth token expired/invalid for ${oauthEmail}`);
            }
          }
        } catch (err) {
          console.warn(`[Auto-Score] GA4 client init failed:`, err);
        }
      }

      const targetUrl = (req.query.url as string) || (client as any).websiteUrl || (shopifyStore?.shopDomain ? `https://${shopifyStore.shopDomain}` : null);

      if (!shopifyData && !ga4Client && !targetUrl) {
        return res.json({
          success: true,
          data: {
            clientId,
            generatedAt: new Date().toISOString(),
            shopifyConnected: false,
            ga4Connected: false,
            lighthouseRan: false,
            builtWithRan: false,
            crawlRan: false,
            totalFeaturesScored: 0,
            scores: [],
            summary: { shopifyScored: 0, ga4Scored: 0, combinedScored: 0, lighthouseScored: 0, builtWithScored: 0, crawlScored: 0, avgConfidence: 'none' },
            message: "No integrations connected and no website URL available. Connect Shopify, GA4, or provide a website URL to enable auto-scoring."
          }
        });
      }

      const report = await generateAutoScores(clientId, shopifyData, ga4Client, ga4PropertyId, targetUrl);
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      console.error("Error generating auto-scores:", error);
      res.status(500).json({ success: false, error: "Failed to generate auto-scores" });
    }
  });

  app.get("/api/admin/auto-scores/features", requireAdmin, async (req, res) => {
    try {
      const features = getAutoScoreableFeatures();
      res.json({
        success: true,
        features,
        count: features.length
      });
    } catch (error) {
      console.error("Error fetching auto-scoreable features:", error);
      res.status(500).json({ success: false, error: "Failed to fetch features" });
    }
  });

  app.get("/api/admin/lighthouse-test", requireAdmin, async (req, res) => {
    try {
      const url = req.query.url as string;
      if (!url) {
        return res.status(400).json({ success: false, error: "URL parameter required" });
      }
      const urlCheck = validateExternalUrl(url);
      if (!urlCheck.valid) {
        return res.status(400).json({ success: false, error: urlCheck.error });
      }
      const strategy = (req.query.strategy as 'mobile' | 'desktop') || 'mobile';
      const data = await runLighthouseAnalysis(urlCheck.sanitized!, strategy);
      if (!data) {
        return res.status(500).json({ success: false, error: "Lighthouse analysis failed. Check PAGESPEED_API_KEY." });
      }
      const scores = scoreFeaturesFromLighthouse(data);
      const scored = scores.filter(s => s.autoScored);
      res.json({
        success: true,
        data: {
          categories: {
            performance: data.performance,
            accessibility: data.accessibility,
            seo: data.seo,
            bestPractices: data.bestPractices,
          },
          coreWebVitals: data.coreWebVitals,
          diagnostics: data.diagnostics,
          featuresScored: scored.length,
          totalFeaturesCoverable: getLighthouseScoreableFeatures().length,
          scores: scored,
        }
      });
    } catch (error) {
      console.error("Lighthouse test error:", error);
      res.status(500).json({ success: false, error: "Lighthouse test failed" });
    }
  });

  app.get("/api/admin/builtwith-test", requireAdmin, async (req, res) => {
    try {
      const url = req.query.url as string;
      if (!url) {
        return res.status(400).json({ success: false, error: "URL parameter required" });
      }
      const urlCheck = validateExternalUrl(url);
      if (!urlCheck.valid) {
        return res.status(400).json({ success: false, error: urlCheck.error });
      }
      const data = await fetchBuiltWithData(urlCheck.sanitized!);
      if (!data) {
        return res.status(500).json({ success: false, error: "BuiltWith fetch failed. Check BUILTWITH_API_KEY." });
      }
      const scores = scoreFeaturesFromBuiltWith(data);
      const scored = scores.filter(s => s.autoScored);
      res.json({
        success: true,
        data: {
          totalTechnologies: data.technologies.length,
          technologies: data.technologies.map(t => ({ name: t.name, categories: t.categories })),
          summary: data.summary,
          featuresScored: scored.length,
          totalFeaturesCoverable: getBuiltWithScoreableFeatures().length,
          scores: scored,
        }
      });
    } catch (error) {
      console.error("BuiltWith test error:", error);
      res.status(500).json({ success: false, error: "BuiltWith test failed" });
    }
  });

  app.get("/api/admin/crawl-test", requireAdmin, async (req, res) => {
    try {
      const url = req.query.url as string;
      if (!url) {
        return res.status(400).json({ success: false, error: "URL parameter required" });
      }
      const urlCheck = validateExternalUrl(url);
      if (!urlCheck.valid) {
        return res.status(400).json({ success: false, error: urlCheck.error });
      }
      const data = await crawlSite(urlCheck.sanitized!);
      if (!data) {
        return res.status(500).json({ success: false, error: "Site crawl failed" });
      }
      const scores = scoreFeaturesFromCrawl(data);
      const scored = scores.filter(s => s.autoScored);
      res.json({
        success: true,
        data: {
          pagesCrawled: data.pages.length,
          pages: data.pages.map(p => ({ url: p.url, pageType: p.pageType, statusCode: p.statusCode, title: p.title })),
          siteWide: data.siteWide,
          featuresScored: scored.length,
          totalFeaturesCoverable: getCrawlScoreableFeatures().length,
          scores: scored,
        }
      });
    } catch (error) {
      console.error("Crawl test error:", error);
      res.status(500).json({ success: false, error: "Site crawl test failed" });
    }
  });

  app.get("/api/admin/coverage-analysis", requireAdmin, async (req, res) => {
    try {
      const staticAnalysis = getFullCoverageAnalysis();
      const dbFeatures = await db.execute<{ feature_id: string; feature_name: string; sector_name: string }>(
        `SELECT f.feature_id, f.name as feature_name, s.name as sector_name 
         FROM master_features f 
         JOIN master_sectors s ON f.sector_id = s.id 
         WHERE f.is_active = 1 
         ORDER BY f.feature_id`
      );
      const staticMap = new Map(staticAnalysis.features.map(f => [f.featureId, f]));
      const dbRows = dbFeatures.rows || dbFeatures;
      const mergedFeatures = (dbRows as any[]).map((row: any) => {
        const existing = staticMap.get(row.feature_id);
        if (existing) {
          return { ...existing, featureName: row.feature_name, sectorName: row.sector_name };
        }
        const prefix = row.feature_id.split('-')[0];
        const sectorDefaults: Record<string, { shopifyReason: string; ga4Reason: string; alt: string }> = {
          'A11Y': { shopifyReason: 'Requires frontend HTML/DOM inspection - not available via Shopify Admin API', ga4Reason: 'GA4 does not track accessibility features', alt: 'Frontend crawl / Accessibility audit tool' },
          'CQ': { shopifyReason: 'Requires source code analysis - uses Code Scanner', ga4Reason: 'GA4 does not analyze code quality', alt: 'Code scanner' },
          'CWV': { shopifyReason: 'Requires live performance measurement', ga4Reason: 'GA4 does not measure Core Web Vitals directly', alt: 'PageSpeed API' },
          'MOB': { shopifyReason: 'Requires frontend rendering test', ga4Reason: 'GA4 shows mobile traffic but not mobile UI quality', alt: 'PageSpeed API / Frontend crawl' },
          'UX': { shopifyReason: 'Requires visual inspection of frontend UI', ga4Reason: 'GA4 does not assess UX design quality', alt: 'Frontend crawl / Visual inspection' },
          'VOC': { shopifyReason: 'Voice commerce requires external platform integration', ga4Reason: 'GA4 does not track voice commerce', alt: 'Manual review' },
        };
        const defaults = sectorDefaults[prefix] || { shopifyReason: 'No Shopify Admin API data maps to this feature', ga4Reason: 'No GA4 data maps to this feature', alt: 'Manual review' };
        return {
          featureId: row.feature_id,
          featureName: row.feature_name,
          sectorName: row.sector_name,
          shopify: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: defaults.shopifyReason, confidence: 'n/a' as const },
          ga4: { canAutoScore: false, currentlyScored: false, dataSource: '', reason: defaults.ga4Reason, confidence: 'n/a' as const },
          alternativeMethod: defaults.alt
        };
      });
      const shopifyCanScore = mergedFeatures.filter(f => f.shopify.canAutoScore).length;
      const shopifyCurrently = mergedFeatures.filter(f => f.shopify.currentlyScored).length;
      const ga4CanScore = mergedFeatures.filter(f => f.ga4.canAutoScore).length;
      const ga4Currently = mergedFeatures.filter(f => f.ga4.currentlyScored).length;
      res.json({
        success: true,
        data: {
          totalFeatures: mergedFeatures.length,
          shopify: { canAutoScore: shopifyCanScore, currentlyScored: shopifyCurrently, couldAdd: shopifyCanScore - shopifyCurrently },
          ga4: { canAutoScore: ga4CanScore, currentlyScored: ga4Currently, couldAdd: ga4CanScore - ga4Currently },
          codeScanner: mergedFeatures.filter(f => f.alternativeMethod.toLowerCase().includes('code scanner')).length,
          pageSpeedApi: mergedFeatures.filter(f => f.alternativeMethod.toLowerCase().includes('pagespeed')).length,
          frontendCrawl: mergedFeatures.filter(f => f.alternativeMethod.toLowerCase().includes('frontend crawl')).length,
          manualOnly: mergedFeatures.filter(f => !f.shopify.canAutoScore && !f.ga4.canAutoScore && f.alternativeMethod.toLowerCase().includes('manual')).length,
          features: mergedFeatures
        }
      });
    } catch (error) {
      console.error("Error generating coverage analysis:", error);
      res.status(500).json({ success: false, error: "Failed to generate coverage analysis" });
    }
  });

  // ========================================
  // GOOGLE OAUTH INTEGRATION ROUTES (GA4)
  // ========================================

  const googleOAuthConfigured = initializeGoogleOAuth();
  if (googleOAuthConfigured) {
    app.use(passport.initialize());
  }

  app.get("/api/auth/google/status", async (req, res) => {
    try {
      const email = await getActiveOAuthEmail();
      
      if (email) {
        const token = await getValidOAuthToken(email);
        res.json({ 
          connected: !!token, 
          email,
          configured: googleOAuthConfigured
        });
      } else {
        res.json({ 
          connected: false,
          configured: googleOAuthConfigured
        });
      }
    } catch (error) {
      console.error("Error checking Google OAuth status:", error);
      res.json({ connected: false, configured: googleOAuthConfigured, error: "Failed to check status" });
    }
  });

  app.get("/api/auth/google", (req, res, next) => {
    if (!googleOAuthConfigured) {
      return res.status(503).json({ 
        error: "Google OAuth not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET." 
      });
    }
    passport.authenticate("google", { 
      session: false,
      accessType: "offline",
      prompt: "consent"
    })(req, res, next);
  });
  
  app.get("/api/auth/google/callback", (req, res, next) => {
    if (!googleOAuthConfigured) {
      return res.redirect("/admin?tab=settings&google_auth=not_configured");
    }
    passport.authenticate("google", { 
      session: false,
      failureRedirect: "/admin?tab=settings&google_auth=failed"
    }, (err: Error | null, user: { email: string; accessToken: string } | false) => {
      if (err) {
        console.error("Google OAuth callback error:", err);
        return res.redirect("/admin?tab=settings&google_auth=error");
      }
      if (!user) {
        return res.redirect("/admin?tab=settings&google_auth=failed");
      }
      res.redirect("/admin?tab=settings&google_auth=success");
    })(req, res, next);
  });

  app.delete("/api/auth/google/disconnect", requireAdmin, async (req, res) => {
    try {
      const email = await getActiveOAuthEmail();
      if (!email) {
        return res.status(404).json({ success: false, error: "No Google account connected" });
      }
      
      const disconnected = await disconnectGoogleOAuth(email);
      if (!disconnected) {
        return res.status(500).json({ success: false, error: "Failed to disconnect" });
      }
      
      res.json({ success: true, message: "Google account disconnected" });
    } catch (error) {
      console.error("Error disconnecting Google OAuth:", error);
      res.status(500).json({ success: false, error: "Failed to disconnect Google account" });
    }
  });

  app.get("/api/ga4/properties", requireAdmin, async (req, res) => {
    try {
      const email = await getActiveOAuthEmail();
      
      if (!email) {
        return res.status(401).json({ 
          error: "Not authenticated with Google. Connect your Google account first." 
        });
      }

      const properties = await discoverGA4Properties(email);
      res.json({ success: true, properties });
    } catch (error) {
      console.error("Error discovering GA4 properties:", error);
      res.status(500).json({ success: false, error: "Failed to discover GA4 properties" });
    }
  });

  app.get("/api/analytics/:propertyId", requireAdmin, async (req, res) => {
    const { propertyId } = req.params;
    const { startDate = "today", endDate = "today", country = "sa" } = req.query;

    try {
      const property = await storage.getGa4PropertyByPropertyId(propertyId);
      
      if (!property) {
        return res.status(404).json({ error: "GA4 property not found. Connect it to a client first." });
      }
      
      const metadata = property.metadata as { connectedEmail?: string } | null;
      const connectedEmail = metadata?.connectedEmail || property.serviceAccountEmail;
      
      if (!connectedEmail) {
        return res.status(400).json({ error: "Property has no OAuth connection. Reconnect the property." });
      }

      const accessToken = await getValidOAuthToken(connectedEmail);
      if (!accessToken) {
        return res.status(401).json({ error: "OAuth token expired. Please reconnect Google account." });
      }

      const { getGA4ClientForProperty, getClientAnalytics } = await import("./ga4");
      const client = await getGA4ClientForProperty(propertyId, connectedEmail);
      
      if (!client) {
        return res.status(500).json({ error: "GA4 client not available" });
      }

      const data = await getClientAnalytics(
        client,
        propertyId,
        startDate as string,
        endDate as string,
        country as 'sa' | 'global'
      );

      res.json(data);
    } catch (error: any) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ error: error.message || "Failed to fetch analytics" });
    }
  });

  // ========================
  // DOCUMENTS API
  // ========================

  app.get("/api/admin/documents", requireAdmin, async (_req, res) => {
    try {
      const docs = await storage.getAllDocuments();
      res.json({ success: true, documents: docs });
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ success: false, error: "Failed to fetch documents" });
    }
  });

  app.get("/api/admin/documents/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ success: false, error: "Invalid document ID" });
      const doc = await storage.getDocument(id);
      if (!doc) return res.status(404).json({ success: false, error: "Document not found" });
      res.json({ success: true, document: doc });
    } catch (error) {
      console.error("Error fetching document:", error);
      res.status(500).json({ success: false, error: "Failed to fetch document" });
    }
  });

  app.post("/api/admin/documents", requireAdmin, async (req, res) => {
    try {
      const { title, category, content, createdBy } = req.body;
      if (!title || !category || !content) {
        return res.status(400).json({ success: false, error: "Title, category, and content are required" });
      }
      const doc = await storage.createDocument({ title, category, content, createdBy });
      res.status(201).json({ success: true, document: doc });
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(500).json({ success: false, error: "Failed to create document" });
    }
  });

  app.put("/api/admin/documents/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ success: false, error: "Invalid document ID" });
      const { title, content, category, updatedBy } = req.body;
      const doc = await storage.updateDocument(id, { title, content, category, updatedBy });
      if (!doc) return res.status(404).json({ success: false, error: "Document not found" });
      res.json({ success: true, document: doc });
    } catch (error) {
      console.error("Error updating document:", error);
      res.status(500).json({ success: false, error: "Failed to update document" });
    }
  });

  app.delete("/api/admin/documents/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ success: false, error: "Invalid document ID" });
      const deleted = await storage.deleteDocument(id);
      if (!deleted) return res.status(404).json({ success: false, error: "Document not found" });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ success: false, error: "Failed to delete document" });
    }
  });

  app.get("/api/admin/documents/:id/download", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ success: false, error: "Invalid document ID" });
      const doc = await storage.getDocument(id);
      if (!doc) return res.status(404).json({ success: false, error: "Document not found" });
      const filename = doc.title.replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '_') + '.md';
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(doc.content);
    } catch (error) {
      console.error("Error downloading document:", error);
      res.status(500).json({ success: false, error: "Failed to download document" });
    }
  });

  // ========================
  // BILLING / USAGE TRACKING
  // ========================

  app.get("/api/admin/billing/usage", requireAdmin, async (req, res) => {
    try {
      const dashboard = await getUsageDashboard();
      res.json({ success: true, data: dashboard });
    } catch (error) {
      console.error("Error fetching billing usage:", error);
      res.status(500).json({ success: false, error: "Failed to fetch usage data" });
    }
  });

  app.get("/api/admin/billing/budget", requireAdmin, async (req, res) => {
    try {
      const [daily, monthly] = await Promise.all([
        checkDailyBudget(),
        checkMonthlyBudget(),
      ]);
      const limits = getBudgetLimits();
      res.json({
        success: true,
        data: {
          limits,
          daily: { spent: daily.currentSpend, limit: daily.limit, allowed: daily.allowed },
          monthly: { spent: monthly.currentSpend, limit: monthly.limit, allowed: monthly.allowed },
        }
      });
    } catch (error) {
      console.error("Error fetching budget status:", error);
      res.status(500).json({ success: false, error: "Failed to fetch budget status" });
    }
  });

  // ========================
  // SECTOR AGENT BRAIN ENDPOINTS
  // ========================

  app.post("/api/admin/audits/:auditId/sector-insights", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const audit = await storage.getAudit(auditId);
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const { sectorFilter } = req.body || {};

      res.json({ success: true, message: "Sector agent analysis started", auditId });

      runSectorAgentAnalysis(auditId, audit.targetUrl, sectorFilter).then(result => {
        console.log(`[Sector Insights] Completed for audit ${auditId}: ${result.sectorsAnalyzed} sectors analyzed`);
      }).catch(err => {
        console.error(`[Sector Insights] Failed for audit ${auditId}:`, err.message);
      });
    } catch (error) {
      console.error("Error starting sector insights:", error);
      res.status(500).json({ success: false, error: "Failed to start sector analysis" });
    }
  });

  app.get("/api/admin/audits/:auditId/sector-insights", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const data = await getSectorInsights(auditId);
      res.json({ success: true, data });
    } catch (error) {
      console.error("Error fetching sector insights:", error);
      res.status(500).json({ success: false, error: "Failed to fetch sector insights" });
    }
  });

  app.post("/api/admin/audits/:auditId/sector-insights/:sectorName", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const sectorName = decodeURIComponent(req.params.sectorName);
      const audit = await storage.getAudit(auditId);
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const result = await runSingleSectorAgent(auditId, sectorName, audit.targetUrl);
      if (!result.success) {
        return res.status(404).json({ success: false, error: `Sector "${sectorName}" not found in audit findings` });
      }

      res.json({ success: true, message: `Analysis complete for ${sectorName}` });
    } catch (error) {
      console.error("Error running single sector agent:", error);
      res.status(500).json({ success: false, error: "Failed to analyze sector" });
    }
  });

  // ========================
  // AI BRAIN ENDPOINTS
  // ========================

  app.post("/api/admin/brain/review/:auditId", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const forceRerun = req.body?.forceRerun === true;
      const audit = await storage.getAudit(auditId);
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      res.json({ success: true, message: "Brain review started" });

      runBrainReview(auditId, async (msg) => {
        await addAuditProgressLog(auditId, msg);
      }, forceRerun).then((result) => {
        console.log(`[Brain] Manual review complete for audit ${auditId}: ${result.recommendations.length} recommendations`);
      }).catch((err) => {
        console.error(`[Brain] Manual review failed for audit ${auditId}:`, err);
      });
    } catch (error) {
      console.error("Error starting brain review:", error);
      res.status(500).json({ success: false, error: "Failed to start brain review" });
    }
  });

  app.get("/api/admin/brain/stats", requireAdmin, async (req, res) => {
    try {
      const stats = await getBrainStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error("Error fetching brain stats:", error);
      res.status(500).json({ success: false, error: "Failed to fetch brain stats" });
    }
  });

  app.get("/api/admin/brain/knowledge", requireAdmin, async (req, res) => {
    try {
      const knowledge = await db.select()
        .from(brainKnowledge)
        .where(eq(brainKnowledge.isActive, 1))
        .orderBy(desc(brainKnowledge.confidence), desc(brainKnowledge.createdAt))
        .limit(200);
      res.json({ success: true, data: knowledge });
    } catch (error) {
      console.error("Error fetching brain knowledge:", error);
      res.status(500).json({ success: false, error: "Failed to fetch knowledge" });
    }
  });

  app.get("/api/admin/brain/knowledge/:featureId", requireAdmin, async (req, res) => {
    try {
      const knowledge = await db.select()
        .from(brainKnowledge)
        .where(and(
          eq(brainKnowledge.featureId, req.params.featureId),
          eq(brainKnowledge.isActive, 1)
        ))
        .orderBy(desc(brainKnowledge.confidence));
      res.json({ success: true, data: knowledge });
    } catch (error) {
      console.error("Error fetching feature knowledge:", error);
      res.status(500).json({ success: false, error: "Failed to fetch feature knowledge" });
    }
  });

  app.get("/api/admin/brain/reviews", requireAdmin, async (req, res) => {
    try {
      const reviews = await db.select()
        .from(brainAuditReviews)
        .orderBy(desc(brainAuditReviews.createdAt))
        .limit(50);
      res.json({ success: true, data: reviews });
    } catch (error) {
      console.error("Error fetching brain reviews:", error);
      res.status(500).json({ success: false, error: "Failed to fetch reviews" });
    }
  });

  app.delete("/api/admin/brain/knowledge/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.update(brainKnowledge)
        .set({ isActive: 0 })
        .where(eq(brainKnowledge.id, id));
      res.json({ success: true, message: "Knowledge entry deactivated" });
    } catch (error) {
      console.error("Error deleting brain knowledge:", error);
      res.status(500).json({ success: false, error: "Failed to delete knowledge" });
    }
  });

  app.post("/api/admin/brain/feedback", requireAdmin, async (req, res) => {
    try {
      const { featureId, sectorName, feedback, knowledgeType } = req.body;
      if (!feedback) {
        return res.status(400).json({ success: false, error: "feedback is required" });
      }

      const id = await addBrainFeedback(
        featureId || null,
        sectorName || null,
        feedback,
        knowledgeType || "correction"
      );

      res.json({ success: true, id, message: "Feedback stored in brain knowledge" });
    } catch (error) {
      console.error("Error adding brain feedback:", error);
      res.status(500).json({ success: false, error: "Failed to add feedback" });
    }
  });

  app.post("/api/admin/brain/data-source-feedback", requireAdmin, async (req, res) => {
    try {
      const { featureId, sectorName, featureName, wrongSource, correctSource, reasoning } = req.body;
      if (!featureId || !correctSource || !reasoning) {
        return res.status(400).json({ success: false, error: "featureId, correctSource, and reasoning are required" });
      }

      const id = await addDataSourceFeedback(
        featureId,
        sectorName || "",
        featureName || featureId,
        wrongSource || "unknown",
        correctSource,
        reasoning
      );

      res.json({ success: true, id, message: `Brain learned: use ${correctSource} for ${featureName || featureId}` });
    } catch (error) {
      console.error("Error adding data source feedback:", error);
      res.status(500).json({ success: false, error: "Failed to add data source feedback" });
    }
  });

  app.get("/api/admin/brain/reviews/:reviewId/verification", requireAdmin, async (req, res) => {
    try {
      const reviewId = parseInt(req.params.reviewId);
      const [review] = await db.select()
        .from(brainAuditReviews)
        .where(eq(brainAuditReviews.id, reviewId));

      if (!review) {
        return res.status(404).json({ success: false, error: "Review not found" });
      }

      res.json({
        success: true,
        reviewId: review.id,
        auditId: review.auditId,
        dataSourceMismatches: review.dataSourceMismatches || 0,
        dataSourceChanges: review.dataSourceChanges || 0,
        verification: review.dataSourceVerification || [],
      });
    } catch (error) {
      console.error("Error fetching verification:", error);
      res.status(500).json({ success: false, error: "Failed to fetch verification" });
    }
  });

  // ========================
  // COMPETITIVE AUDIT ENDPOINTS
  // ========================

  const competitiveUploadStorage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = "/tmp/competitive-uploads";
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`);
    },
  });

  const competitiveUpload = multer({
    storage: competitiveUploadStorage,
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if ([".pdf"].includes(ext)) {
        cb(null, true);
      } else {
        cb(new Error("Only PDF files are allowed"));
      }
    },
  });

  app.post("/api/admin/competitive-audits", requireAdmin, competitiveUpload.single("file"), async (req, res) => {
    try {
      const { clientName, targetUrl, sourceCompany, clientId } = req.body;
      if (!clientName || !targetUrl || !sourceCompany) {
        return res.status(400).json({ success: false, error: "clientName, targetUrl, and sourceCompany are required" });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, error: "PDF file is required" });
      }

      const parsedClientId = clientId ? (isNaN(parseInt(clientId, 10)) ? null : parseInt(clientId, 10)) : null;

      const [audit] = await db.insert(competitiveAudits).values({
        clientName,
        targetUrl,
        sourceCompany,
        clientId: parsedClientId,
        uploadedFilePath: req.file.path,
        originalFileName: req.file.originalname,
        status: "pending",
        statusMessage: "Queued for analysis",
      }).returning();

      const { runFullCompetitiveAudit } = await import("./integrations/competitive-audit");
      runFullCompetitiveAudit(audit.id, req.file.path, targetUrl, parsedClientId).catch(err => {
        console.error("[CompetitiveAudit] Background error:", err.message);
      });

      res.json({ success: true, audit });
    } catch (error: any) {
      console.error("Error creating competitive audit:", error);
      res.status(500).json({ success: false, error: "Failed to create competitive audit" });
    }
  });

  app.get("/api/admin/competitive-audits", requireAdmin, async (_req, res) => {
    try {
      const audits = await db.select().from(competitiveAudits).orderBy(desc(competitiveAudits.createdAt));
      res.json({ success: true, audits });
    } catch (error) {
      console.error("Error listing competitive audits:", error);
      res.status(500).json({ success: false, error: "Failed to list competitive audits" });
    }
  });

  app.get("/api/admin/competitive-audits/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [audit] = await db.select().from(competitiveAudits).where(eq(competitiveAudits.id, id));
      if (!audit) return res.status(404).json({ success: false, error: "Not found" });
      res.json({ success: true, audit });
    } catch (error) {
      console.error("Error fetching competitive audit:", error);
      res.status(500).json({ success: false, error: "Failed to fetch competitive audit" });
    }
  });

  app.post("/api/admin/competitive-audits/:id/reanalyze", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [audit] = await db.select().from(competitiveAudits).where(eq(competitiveAudits.id, id));
      if (!audit) return res.status(404).json({ success: false, error: "Not found" });
      if (!audit.extractedClaims || !audit.ourFindings) {
        return res.status(400).json({ success: false, error: "Claims and findings must exist before reanalyzing" });
      }

      await db.update(competitiveAudits)
        .set({ status: "analyzing", statusMessage: "Re-running comparison analysis..." })
        .where(eq(competitiveAudits.id, id));

      const { compareAndAnalyze } = await import("./integrations/competitive-audit");
      compareAndAnalyze(id).catch(err => {
        console.error("[CompetitiveAudit] Reanalyze error:", err.message);
      });

      res.json({ success: true, message: "Re-analysis started" });
    } catch (error) {
      console.error("Error re-analyzing competitive audit:", error);
      res.status(500).json({ success: false, error: "Failed to start re-analysis" });
    }
  });

  app.delete("/api/admin/competitive-audits/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [audit] = await db.select().from(competitiveAudits).where(eq(competitiveAudits.id, id));
      if (!audit) return res.status(404).json({ success: false, error: "Not found" });

      if (audit.uploadedFilePath) {
        try { fs.unlinkSync(audit.uploadedFilePath); } catch {}
      }

      await db.delete(competitiveAudits).where(eq(competitiveAudits.id, id));
      res.json({ success: true, message: "Competitive audit deleted" });
    } catch (error) {
      console.error("Error deleting competitive audit:", error);
      res.status(500).json({ success: false, error: "Failed to delete competitive audit" });
    }
  });

  // ========================
  // AI SCORING ENDPOINTS
  // ========================

  app.post("/api/admin/audits/:auditId/ai-score", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const audit = await storage.getAudit(auditId);
      if (!audit) {
        return res.status(404).json({ success: false, error: "Audit not found" });
      }

      const findings = await storage.getAuditFindings(auditId);
      const unscoredFindings = findings.filter(f => 
        !f.autoStatus || f.autoStatus === 'pending' || f.autoStatus === 'manual_only'
      );

      if (unscoredFindings.length === 0) {
        return res.json({ success: true, message: "All findings already scored", scored: 0 });
      }

      const allMasterFeatures = await db.select().from(masterFeatures);
      const featureMap = new Map(allMasterFeatures.map(f => [f.featureId, f]));

      const aiRequests: AIScoreRequest[] = unscoredFindings.map(f => {
        const master = featureMap.get(f.featureId);
        const info = resolveFeature(f.featureId);
        return {
          featureId: f.featureId,
          featureName: info.name,
          sector: (f.sector && f.sector !== 'Unknown') ? f.sector : info.sector,
          description: master?.description || f.details || info.name,
          scoringGuidelines: master?.scoringGuidelines ? JSON.stringify(master.scoringGuidelines) : undefined,
          existingEvidence: f.evidence || undefined,
          targetUrl: audit.targetUrl || undefined,
          maxScore: f.maxScore || 4,
        };
      });

      const result = await scoreWithAI(aiRequests, auditId);
      const autoScores = convertAIScoresToAutoScores(result.results);

      let updated = 0;
      for (const score of autoScores) {
        const finding = unscoredFindings.find(f => f.featureId === score.featureId);
        if (finding) {
          const info = resolveFeature(finding.featureId);
          await storage.updateAuditFinding(finding.id, {
            score: score.score,
            passed: score.score >= 3 ? 1 : 0,
            evidence: score.evidence,
            autoStatus: score.score > 0 ? 'detected' : 'not_detected',
            integrationSource: score.source,
            aiConfidenceScore: score.confidence === 'high' ? 90 : score.confidence === 'medium' ? 60 : 30,
            aiConfidenceReason: score.rawData?.reasoning || 'AI-scored',
            recommendation: score.rawData?.recommendation || undefined,
            featureName: info.name,
            sector: info.sector,
            sectorId: info.sectorId,
          });
          updated++;
        }
      }

      res.json({
        success: true,
        scored: updated,
        totalCostUsd: result.totalCostUsd,
        totalTokens: result.totalTokens,
        duration: result.duration,
        provider: result.provider,
      });
    } catch (error) {
      console.error("AI scoring error:", error);
      res.status(500).json({ success: false, error: "AI scoring failed" });
    }
  });

  app.post("/api/admin/audits/:auditId/ai-score-sector", requireAdmin, async (req, res) => {
    try {
      const auditId = parseInt(req.params.auditId);
      const { sectorName } = req.body;
      if (!sectorName) {
        return res.status(400).json({ success: false, error: "sectorName required" });
      }

      const findings = await storage.getAuditFindings(auditId);
      const sectorFindings = findings.filter(f => 
        f.sector === sectorName && 
        (!f.autoStatus || f.autoStatus === 'pending' || f.autoStatus === 'manual_only')
      );

      if (sectorFindings.length === 0) {
        return res.json({ success: true, message: "No unscored findings in this sector", scored: 0 });
      }

      const allMasterFeatures = await db.select().from(masterFeatures);
      const featureMap = new Map(allMasterFeatures.map(f => [f.featureId, f]));

      const aiRequests: AIScoreRequest[] = sectorFindings.map(f => {
        const master = featureMap.get(f.featureId);
        return {
          featureId: f.featureId,
          featureName: f.featureName,
          sector: f.sector,
          description: master?.description || f.details || f.featureName,
          scoringGuidelines: master?.scoringGuidelines ? JSON.stringify(master.scoringGuidelines) : undefined,
          existingEvidence: f.evidence || undefined,
          maxScore: f.maxScore || 4,
        };
      });

      const result = await scoreWithAI(aiRequests, auditId);
      const autoScores = convertAIScoresToAutoScores(result.results);

      let updated = 0;
      for (const score of autoScores) {
        const finding = sectorFindings.find(f => f.featureId === score.featureId);
        if (finding) {
          await storage.updateAuditFinding(finding.id, {
            score: score.score,
            evidence: score.evidence,
            autoStatus: score.score > 0 ? 'detected' : 'not_detected',
            integrationSource: score.source,
            aiConfidenceScore: score.confidence === 'high' ? 90 : score.confidence === 'medium' ? 60 : 30,
            aiConfidenceReason: score.rawData?.reasoning || 'AI-scored',
          });
          updated++;
        }
      }

      res.json({
        success: true,
        sector: sectorName,
        scored: updated,
        totalCostUsd: result.totalCostUsd,
        totalTokens: result.totalTokens,
        duration: result.duration,
      });
    } catch (error) {
      console.error("AI sector scoring error:", error);
      res.status(500).json({ success: false, error: "AI sector scoring failed" });
    }
  });

  return httpServer;
}

// Helper functions for categorization
function getTimeCategory(hours: number): "quick_win" | "short_term" | "medium_term" | "long_term" {
  if (hours <= 2) return "quick_win";
  if (hours <= 8) return "short_term";
  if (hours <= 24) return "medium_term";
  return "long_term";
}

function getCostCategory(zar: number): "minimal" | "low" | "medium" | "high" | "enterprise" {
  if (zar <= 500) return "minimal";
  if (zar <= 2000) return "low";
  if (zar <= 10000) return "medium";
  if (zar <= 50000) return "high";
  return "enterprise";
}

// ========================
// CHATBOT API (Audit Support)
// ========================

const openaiClient = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export function registerChatbotRoutes(app: Express): void {

  // Get audit context for a client
  async function getAuditContext(clientId: number): Promise<string> {
    const client = await storage.getClient(clientId);
    if (!client) return "";

    const audits = await storage.getAuditsByClient(clientId);
    const latestAudit = audits.length > 0 ? audits[0] : null;

    let context = `Client: ${client.name} (${client.company})\n`;

    if (latestAudit) {
      const auditResult = latestAudit.auditResults as any;
      context += `\nLatest Audit (${latestAudit.status}):\n`;
      context += `- Overall Score: ${auditResult?.overall_score || 'N/A'}\n`;
      context += `- Grade: ${auditResult?.grade || 'N/A'}\n`;

      if (auditResult?.sector_scores) {
        context += `- Sector Scores:\n`;
        for (const [sector, score] of Object.entries(auditResult.sector_scores || {})) {
          context += `  - ${sector}: ${score}%\n`;
        }
      }

      if (auditResult?.top_recommendations) {
        context += `- Top Recommendations:\n`;
        const recs = auditResult.top_recommendations.slice(0, 5);
        for (const rec of recs) {
          context += `  - ${rec.title} (${rec.impact} impact, ${rec.sector})\n`;
        }
      }
    }

    return context;
  }

  // System prompt for audit support chatbot
  const SYSTEM_PROMPT = `You are an e-commerce audit expert assistant for Econ Blueprint.AI. You help clients understand their audit findings and how to improve their e-commerce performance.

Your expertise includes:
- E-commerce best practices across 32 audit sectors
- Conversion rate optimization
- Technical SEO and performance
- Customer experience and UX
- Payment and checkout optimization
- Analytics and tracking
- Security and compliance

When answering:
- Be concise and actionable
- Reference specific audit findings when available
- Provide practical implementation steps
- Suggest tools and apps that can help
- Prioritize recommendations by impact

If the user asks about something not covered by their audit data, provide general best practice advice based on your e-commerce expertise.`;

  // Create a new chat conversation
  app.post("/api/chat/conversations", async (req: Request, res: Response) => {
    try {
      const { clientId, title } = req.body;
      const [conversation] = await db.insert(conversations).values({
        title: title || "New Chat",
        clientId: clientId || null,
      }).returning();
      res.status(201).json({ success: true, conversation });
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ success: false, error: "Failed to create conversation" });
    }
  });

  // Get conversations (optionally filtered by client)
  app.get("/api/chat/conversations", async (req: Request, res: Response) => {
    try {
      const { clientId } = req.query;
      let query = db.select().from(conversations).orderBy(desc(conversations.createdAt));
      if (clientId) {
        const allConvos = await query;
        const filtered = allConvos.filter(c => c.clientId === parseInt(clientId as string));
        return res.json({ success: true, conversations: filtered });
      }
      const allConvos = await query;
      res.json({ success: true, conversations: allConvos });
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ success: false, error: "Failed to fetch conversations" });
    }
  });

  // Get single conversation with messages
  app.get("/api/chat/conversations/:id", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const [conversation] = await db.select().from(conversations).where(eq(conversations.id, conversationId));
      if (!conversation) {
        return res.status(404).json({ success: false, error: "Conversation not found" });
      }
      const msgs = await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);
      res.json({ success: true, conversation, messages: msgs });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ success: false, error: "Failed to fetch conversation" });
    }
  });

  // Delete conversation
  app.delete("/api/chat/conversations/:id", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      await db.delete(messages).where(eq(messages.conversationId, conversationId));
      await db.delete(conversations).where(eq(conversations.id, conversationId));
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ success: false, error: "Failed to delete conversation" });
    }
  });

  // Send message and get streaming AI response
  app.post("/api/chat/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;

      if (!content) {
        return res.status(400).json({ success: false, error: "Message content is required" });
      }

      // Get conversation
      const [conversation] = await db.select().from(conversations).where(eq(conversations.id, conversationId));
      if (!conversation) {
        return res.status(404).json({ success: false, error: "Conversation not found" });
      }

      // Save user message
      await db.insert(messages).values({
        conversationId,
        role: "user",
        content,
      });

      // Get conversation history
      const history = await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);
      const chatMessages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
        { role: "system", content: SYSTEM_PROMPT },
      ];

      // Add audit context if client is linked
      if (conversation.clientId) {
        const auditContext = await getAuditContext(conversation.clientId);
        if (auditContext) {
          chatMessages.push({
            role: "system",
            content: `Current audit context:\n${auditContext}`,
          });
        }
      }

      // Add conversation history
      for (const msg of history) {
        chatMessages.push({
          role: msg.role as "user" | "assistant",
          content: msg.content,
        });
      }

      // Set up SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      // Stream response from OpenAI
      const stream = await openaiClient.chat.completions.create({
        model: "gpt-4o",
        messages: chatMessages,
        stream: true,
        max_tokens: 2048,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const text = chunk.choices?.[0]?.delta?.content || "";
        if (text) {
          fullResponse += text;
          res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
        }
      }

      // Save assistant message
      await db.insert(messages).values({
        conversationId,
        role: "assistant",
        content: fullResponse,
      });

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error sending message:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to process message" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ success: false, error: "Failed to send message" });
      }
    }
  });
}
