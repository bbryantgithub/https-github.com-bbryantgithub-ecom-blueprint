import Anthropic from "@anthropic-ai/sdk";
import { db } from "../db";
import { competitiveAudits } from "@shared/schema";
import { eq } from "drizzle-orm";
import { trackApiUsage } from "./billing-tracker";
import { runLighthouseAnalysis } from "./lighthouse";
import { fetchBuiltWithData } from "./builtwith";
import { crawlSite } from "./frontend-crawler";
import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

const CLAUDE_COST_PER_INPUT = 0.003 / 1000;
const CLAUDE_COST_PER_OUTPUT = 0.015 / 1000;

interface ExtractedClaim {
  id: number;
  category: string;
  claim: string;
  severity: "critical" | "warning" | "info" | "positive";
  recommendation?: string;
  pageNumber: number;
  rawText?: string;
}

interface OurFinding {
  source: string;
  category: string;
  metric: string;
  value: string | number;
  details: string;
}

interface ComparisonResult {
  claimId: number;
  claim: string;
  category: string;
  verdict: "verified" | "disputed" | "partially_true" | "not_assessed";
  ourEvidence: string;
  confidence: number;
  action: "implement" | "skip" | "modify";
  reasoning: string;
  priority: "high" | "medium" | "low";
}

function parseJSON<T>(text: string, fallback: T): T {
  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    const objMatch = text.match(/\{[\s\S]*\}/);
    if (objMatch) return JSON.parse(objMatch[0]);
    return fallback;
  } catch {
    return fallback;
  }
}

async function updateStatus(id: number, status: string, statusMessage?: string) {
  await db.update(competitiveAudits)
    .set({ status: status as any, statusMessage })
    .where(eq(competitiveAudits.id, id));
}

async function convertPdfToImages(pdfPath: string): Promise<string[]> {
  const tmpDir = `/tmp/competitive-audit-${Date.now()}`;
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    execSync(`pdftoppm -png -r 200 "${pdfPath}" "${tmpDir}/page"`, { timeout: 60000 });
    const files = fs.readdirSync(tmpDir)
      .filter(f => f.endsWith('.png'))
      .sort()
      .map(f => path.join(tmpDir, f));
    return files;
  } catch (err: any) {
    console.error("[CompetitiveAudit] PDF conversion error:", err.message);
    return [];
  }
}

export async function extractClaimsFromPdf(auditId: number, pdfPath: string): Promise<ExtractedClaim[]> {
  await updateStatus(auditId, "extracting", "Converting PDF to images...");

  const imageFiles = await convertPdfToImages(pdfPath);
  if (imageFiles.length === 0) {
    await updateStatus(auditId, "failed", "Could not convert PDF to images. Ensure the file is a valid PDF.");
    return [];
  }

  await updateStatus(auditId, "extracting", `Analyzing ${imageFiles.length} pages with AI vision...`);

  const allClaims: ExtractedClaim[] = [];
  let claimCounter = 0;
  let totalCost = 0;

  for (let i = 0; i < imageFiles.length; i++) {
    const imageData = fs.readFileSync(imageFiles[i]);
    const base64 = imageData.toString("base64");
    const mediaType = "image/png";

    try {
      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 4096,
        messages: [{
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: base64 },
            },
            {
              type: "text",
              text: `You are analyzing page ${i + 1} of an e-commerce website audit report. Extract ALL specific claims, findings, issues, and recommendations made by the auditor.

For each claim found, provide:
- category: The area (e.g., "SEO", "Performance", "UX/Design", "Security", "Accessibility", "Content", "Technical", "Mobile", "Conversion", "Analytics", "Legal/Compliance", "Navigation", "Search", "Checkout", "Product Pages", "Trust & Social Proof", "Email Marketing", "Speed", "Images", "Forms")
- claim: The specific claim or finding (be detailed and precise)
- severity: "critical" (major issue), "warning" (should address), "info" (nice to have), or "positive" (something done well)
- recommendation: Any specific fix or action recommended (if mentioned)

If the page contains no audit claims (e.g., it's a cover page, table of contents, or legal disclaimer), return an empty array.

Respond with ONLY a JSON array of claims. No markdown, no code fences.
Example: [{"category": "SEO", "claim": "Missing meta descriptions on 15 product pages", "severity": "critical", "recommendation": "Add unique meta descriptions to each product page"}]`,
            },
          ],
        }],
      });

      const textContent = response.content.find(c => c.type === "text");
      const text = textContent?.text || "[]";
      const inputTokens = response.usage.input_tokens;
      const outputTokens = response.usage.output_tokens;
      const cost = (inputTokens * CLAUDE_COST_PER_INPUT) + (outputTokens * CLAUDE_COST_PER_OUTPUT);
      totalCost += cost;

      await trackApiUsage({
        service: "claude_ai",
        endpoint: "competitive-audit-extract",
        inputTokens,
        outputTokens,
        costUsd: cost,
        auditId,
        batchSize: 1,
        success: true,
      });

      const pageClaims = parseJSON<any[]>(text, []);
      for (const c of pageClaims) {
        if (c.claim) {
          claimCounter++;
          allClaims.push({
            id: claimCounter,
            category: c.category || "General",
            claim: c.claim,
            severity: ["critical", "warning", "info", "positive"].includes(c.severity) ? c.severity : "info",
            recommendation: c.recommendation || undefined,
            pageNumber: i + 1,
          });
        }
      }

      await updateStatus(auditId, "extracting", `Extracted ${allClaims.length} claims from ${i + 1}/${imageFiles.length} pages...`);

    } catch (err: any) {
      console.error(`[CompetitiveAudit] Error extracting page ${i + 1}:`, err.message);
    }

    if (i < imageFiles.length - 1) {
      await new Promise(r => setTimeout(r, 500));
    }
  }

  for (const file of imageFiles) {
    try { fs.unlinkSync(file); } catch {}
  }
  try {
    const tmpDir = path.dirname(imageFiles[0]);
    fs.rmdirSync(tmpDir);
  } catch {}

  await db.update(competitiveAudits)
    .set({
      extractedClaims: allClaims,
      totalClaims: allClaims.length,
      costUsd: totalCost.toFixed(6),
    })
    .where(eq(competitiveAudits.id, auditId));

  return allClaims;
}

export async function runOurScan(auditId: number, targetUrl: string): Promise<OurFinding[]> {
  await updateStatus(auditId, "scanning", "Running our technology against the target URL...");

  const findings: OurFinding[] = [];
  let url: URL;
  try {
    url = new URL(targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`);
  } catch {
    await updateStatus(auditId, "failed", "Invalid target URL provided.");
    return [];
  }

  const fullUrl = url.toString();
  const domain = url.hostname;

  await updateStatus(auditId, "scanning", "Running Lighthouse performance analysis...");
  try {
    const lighthouse = await runLighthouseAnalysis(fullUrl, "mobile");
    if (lighthouse) {
      findings.push(
        { source: "lighthouse", category: "Performance", metric: "Performance Score", value: lighthouse.performanceScore, details: `Overall performance: ${lighthouse.performanceScore}/100` },
        { source: "lighthouse", category: "Performance", metric: "LCP", value: lighthouse.lcp, details: `Largest Contentful Paint: ${lighthouse.lcp}ms (target: <2500ms)` },
        { source: "lighthouse", category: "Performance", metric: "FCP", value: lighthouse.fcp, details: `First Contentful Paint: ${lighthouse.fcp}ms (target: <1800ms)` },
        { source: "lighthouse", category: "Performance", metric: "CLS", value: lighthouse.cls, details: `Cumulative Layout Shift: ${lighthouse.cls} (target: <0.1)` },
        { source: "lighthouse", category: "Performance", metric: "TBT", value: lighthouse.tbt || 0, details: `Total Blocking Time: ${lighthouse.tbt || 0}ms (target: <200ms)` },
        { source: "lighthouse", category: "Performance", metric: "Speed Index", value: lighthouse.speedIndex || 0, details: `Speed Index: ${lighthouse.speedIndex || 0}ms` },
        { source: "lighthouse", category: "Accessibility", metric: "Accessibility Score", value: lighthouse.accessibilityScore, details: `Accessibility: ${lighthouse.accessibilityScore}/100` },
        { source: "lighthouse", category: "SEO", metric: "SEO Score", value: lighthouse.seoScore, details: `SEO: ${lighthouse.seoScore}/100` },
        { source: "lighthouse", category: "Technical", metric: "Best Practices Score", value: lighthouse.bestPracticesScore, details: `Best Practices: ${lighthouse.bestPracticesScore}/100` },
      );
      if (lighthouse.diagnostics) {
        for (const diag of lighthouse.diagnostics) {
          findings.push({
            source: "lighthouse",
            category: diag.category || "Performance",
            metric: diag.title,
            value: diag.score ?? diag.displayValue ?? "N/A",
            details: `${diag.title}: ${diag.description || diag.displayValue || ""}`,
          });
        }
      }
    }
  } catch (err: any) {
    console.error("[CompetitiveAudit] Lighthouse error:", err.message);
    findings.push({ source: "lighthouse", category: "Performance", metric: "Error", value: "failed", details: `Lighthouse analysis failed: ${err.message}` });
  }

  await updateStatus(auditId, "scanning", "Running BuiltWith technology detection...");
  try {
    const builtWith = await fetchBuiltWithData(domain);
    if (builtWith) {
      if (builtWith.analytics?.length) {
        findings.push({ source: "builtwith", category: "Analytics", metric: "Analytics Tools", value: builtWith.analytics.length, details: `Detected: ${builtWith.analytics.join(", ")}` });
      }
      if (builtWith.cdn?.length) {
        findings.push({ source: "builtwith", category: "Performance", metric: "CDN", value: builtWith.cdn.join(", "), details: `CDN detected: ${builtWith.cdn.join(", ")}` });
      }
      if (builtWith.payments?.length) {
        findings.push({ source: "builtwith", category: "Checkout", metric: "Payment Providers", value: builtWith.payments.length, details: `Payment methods: ${builtWith.payments.join(", ")}` });
      }
      if (builtWith.crm?.length) {
        findings.push({ source: "builtwith", category: "Email Marketing", metric: "CRM Tools", value: builtWith.crm.length, details: `CRM: ${builtWith.crm.join(", ")}` });
      }
      if (builtWith.emailMarketing?.length) {
        findings.push({ source: "builtwith", category: "Email Marketing", metric: "Email Marketing", value: builtWith.emailMarketing.length, details: `Email: ${builtWith.emailMarketing.join(", ")}` });
      }
      if (builtWith.framework) {
        findings.push({ source: "builtwith", category: "Technical", metric: "Framework", value: builtWith.framework, details: `Platform/framework: ${builtWith.framework}` });
      }
      if (builtWith.allTechnologies?.length) {
        findings.push({ source: "builtwith", category: "Technical", metric: "Total Technologies", value: builtWith.allTechnologies.length, details: `${builtWith.allTechnologies.length} technologies detected` });
      }
    }
  } catch (err: any) {
    console.error("[CompetitiveAudit] BuiltWith error:", err.message);
  }

  await updateStatus(auditId, "scanning", "Running frontend crawl analysis...");
  try {
    const crawl = await crawlSite(fullUrl);
    if (crawl) {
      if (crawl.siteWide) {
        const sw = crawl.siteWide;
        if (sw.hasMainNav !== undefined) findings.push({ source: "crawler", category: "Navigation", metric: "Main Navigation", value: sw.hasMainNav ? "Present" : "Missing", details: sw.hasMainNav ? "Main navigation detected" : "No main navigation found" });
        if (sw.hasStickyHeader !== undefined) findings.push({ source: "crawler", category: "UX/Design", metric: "Sticky Header", value: sw.hasStickyHeader ? "Present" : "Missing", details: sw.hasStickyHeader ? "Sticky header implemented" : "No sticky header" });
        if (sw.hasFooter !== undefined) findings.push({ source: "crawler", category: "UX/Design", metric: "Footer", value: sw.hasFooter ? "Present" : "Missing", details: sw.hasFooter ? "Footer present" : "No footer detected" });
        if (sw.hasSocialLinks !== undefined) findings.push({ source: "crawler", category: "Trust & Social Proof", metric: "Social Links", value: sw.hasSocialLinks ? "Present" : "Missing", details: sw.hasSocialLinks ? "Social media links found" : "No social links detected" });
        if (sw.hasSearch !== undefined) findings.push({ source: "crawler", category: "Search", metric: "Search", value: sw.hasSearch ? "Present" : "Missing", details: sw.hasSearch ? "Site search present" : "No search functionality detected" });
        if (sw.hasRobotsTxt !== undefined) findings.push({ source: "crawler", category: "SEO", metric: "robots.txt", value: sw.hasRobotsTxt ? "Present" : "Missing", details: sw.hasRobotsTxt ? "robots.txt present" : "Missing robots.txt" });
        if (sw.hasSitemap !== undefined) findings.push({ source: "crawler", category: "SEO", metric: "Sitemap", value: sw.hasSitemap ? "Present" : "Missing", details: sw.hasSitemap ? "Sitemap present" : "Missing sitemap" });
        if (sw.hasSSL !== undefined) findings.push({ source: "crawler", category: "Security", metric: "SSL Certificate", value: sw.hasSSL ? "Active" : "Missing", details: sw.hasSSL ? "SSL/HTTPS active" : "No SSL detected" });
      }
      if (crawl.pages) {
        for (const [pageUrl, pageData] of Object.entries(crawl.pages)) {
          if (pageData && typeof pageData === "object") {
            const pd = pageData as any;
            if (pd.title) findings.push({ source: "crawler", category: "SEO", metric: `Page Title (${pageUrl})`, value: pd.title, details: `Title: "${pd.title}"` });
            if (pd.metaDescription) findings.push({ source: "crawler", category: "SEO", metric: `Meta Description (${pageUrl})`, value: pd.metaDescription.length + " chars", details: `Meta description: "${pd.metaDescription.substring(0, 100)}..."` });
            if (pd.h1Count !== undefined) findings.push({ source: "crawler", category: "SEO", metric: `H1 Tags (${pageUrl})`, value: pd.h1Count, details: `${pd.h1Count} H1 tags found` });
            if (pd.imagesWithoutAlt !== undefined && pd.imagesWithoutAlt > 0) findings.push({ source: "crawler", category: "Accessibility", metric: `Missing Alt Text (${pageUrl})`, value: pd.imagesWithoutAlt, details: `${pd.imagesWithoutAlt} images missing alt text` });
          }
        }
      }
    }
  } catch (err: any) {
    console.error("[CompetitiveAudit] Crawler error:", err.message);
  }

  await db.update(competitiveAudits)
    .set({ ourFindings: findings })
    .where(eq(competitiveAudits.id, auditId));

  return findings;
}

export async function compareAndAnalyze(auditId: number): Promise<void> {
  await updateStatus(auditId, "analyzing", "Comparing external claims against our findings...");

  const [audit] = await db.select().from(competitiveAudits).where(eq(competitiveAudits.id, auditId));
  if (!audit || !audit.extractedClaims || !audit.ourFindings) {
    await updateStatus(auditId, "failed", "Missing claims or findings for comparison.");
    return;
  }

  const claims = audit.extractedClaims as ExtractedClaim[];
  const findings = audit.ourFindings as OurFinding[];

  if (claims.length === 0) {
    await updateStatus(auditId, "failed", "No claims were extracted from the uploaded document.");
    return;
  }

  const BATCH_SIZE = 10;
  const allComparisons: ComparisonResult[] = [];
  let totalCost = parseFloat(audit.costUsd || "0");

  for (let i = 0; i < claims.length; i += BATCH_SIZE) {
    const batch = claims.slice(i, i + BATCH_SIZE);

    try {
      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 6000,
        system: `You are an expert e-commerce auditor working for eComBlueprint, the leading e-commerce audit firm. A client has sent us an audit report from another company ("${audit.sourceCompany}"). We have run our own technology (Lighthouse, BuiltWith tech detection, and Frontend Crawler) against the same website (${audit.targetUrl}) to verify their claims.

Your job is to compare each of their claims against our actual findings and determine:
1. Whether their claim is factually accurate
2. Whether their recommendation should actually be implemented
3. What we found with our own tools

Be thorough, fair, and evidence-based. If we don't have direct evidence to verify or dispute a claim, mark it as "not_assessed" rather than guessing.`,
        messages: [{
          role: "user",
          content: `Here are the claims from the external audit to verify:
${JSON.stringify(batch, null, 2)}

Here are OUR findings from scanning ${audit.targetUrl}:
${JSON.stringify(findings, null, 2)}

For each claim, provide a comparison result. Respond with ONLY a JSON array:
[{
  "claimId": number (matching the claim id),
  "claim": string (the original claim text),
  "category": string,
  "verdict": "verified" | "disputed" | "partially_true" | "not_assessed",
  "ourEvidence": string (what our tools actually found — be specific),
  "confidence": number (0-100, how confident we are in our verdict),
  "action": "implement" | "skip" | "modify",
  "reasoning": string (explain why we agree/disagree and what the client should actually do),
  "priority": "high" | "medium" | "low"
}]

Verdicts:
- "verified": Our tools confirm their finding is accurate
- "disputed": Our tools show their claim is inaccurate, exaggerated, or misleading
- "partially_true": There's some truth but the severity or details are off
- "not_assessed": We don't have the right data to verify this specific claim

Actions:
- "implement": This is a real issue the client should fix
- "skip": This is not a real issue or not worth addressing
- "modify": The issue exists but the recommended fix should be different`,
        }],
      });

      const textContent = response.content.find(c => c.type === "text");
      const text = textContent?.text || "[]";
      const inputTokens = response.usage.input_tokens;
      const outputTokens = response.usage.output_tokens;
      const cost = (inputTokens * CLAUDE_COST_PER_INPUT) + (outputTokens * CLAUDE_COST_PER_OUTPUT);
      totalCost += cost;

      await trackApiUsage({
        service: "claude_ai",
        endpoint: "competitive-audit-compare",
        inputTokens,
        outputTokens,
        costUsd: cost,
        auditId,
        batchSize: batch.length,
        success: true,
      });

      const results = parseJSON<ComparisonResult[]>(text, []);
      for (const r of results) {
        if (r.claimId && r.verdict) {
          allComparisons.push({
            claimId: r.claimId,
            claim: r.claim || "",
            category: r.category || "",
            verdict: ["verified", "disputed", "partially_true", "not_assessed"].includes(r.verdict) ? r.verdict : "not_assessed",
            ourEvidence: r.ourEvidence || "",
            confidence: typeof r.confidence === "number" ? r.confidence : 50,
            action: ["implement", "skip", "modify"].includes(r.action) ? r.action : "implement",
            reasoning: r.reasoning || "",
            priority: ["high", "medium", "low"].includes(r.priority) ? r.priority : "medium",
          });
        }
      }

      await updateStatus(auditId, "analyzing", `Compared ${Math.min(i + BATCH_SIZE, claims.length)}/${claims.length} claims...`);

    } catch (err: any) {
      console.error(`[CompetitiveAudit] Comparison batch error:`, err.message);
    }

    if (i + BATCH_SIZE < claims.length) {
      await new Promise(r => setTimeout(r, 800));
    }
  }

  const verified = allComparisons.filter(c => c.verdict === "verified").length;
  const disputed = allComparisons.filter(c => c.verdict === "disputed").length;
  const partiallyTrue = allComparisons.filter(c => c.verdict === "partially_true").length;
  const notAssessed = allComparisons.filter(c => c.verdict === "not_assessed").length;
  const implementCount = allComparisons.filter(c => c.action === "implement").length;
  const skipCount = allComparisons.filter(c => c.action === "skip").length;
  const modifyCount = allComparisons.filter(c => c.action === "modify").length;
  const overallAccuracy = claims.length > 0 ? Math.round(((verified + partiallyTrue * 0.5) / claims.length) * 100) : 0;

  let executiveSummary = "";
  try {
    const summaryResponse = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 2000,
      messages: [{
        role: "user",
        content: `Write a concise executive summary (3-5 paragraphs) of our competitive audit analysis.

Context:
- Client website: ${audit.targetUrl}
- External audit by: ${audit.sourceCompany}
- Total claims analyzed: ${claims.length}
- Verified (accurate): ${verified}
- Disputed (inaccurate/exaggerated): ${disputed}
- Partially true: ${partiallyTrue}
- Not assessed (insufficient data): ${notAssessed}
- Recommendations: ${implementCount} to implement, ${skipCount} to skip, ${modifyCount} to modify
- Overall accuracy: ${overallAccuracy}%

Key disputed claims:
${allComparisons.filter(c => c.verdict === "disputed").slice(0, 5).map(c => `- "${c.claim}" — ${c.reasoning}`).join("\n")}

Key verified claims:
${allComparisons.filter(c => c.verdict === "verified").slice(0, 5).map(c => `- "${c.claim}" — ${c.reasoning}`).join("\n")}

Write the summary from eComBlueprint's perspective — professional, evidence-based, and helpful. Don't be adversarial toward the other auditor, but be honest about inaccuracies. Focus on what the client should actually do.`,
      }],
    });

    const summaryText = summaryResponse.content.find(c => c.type === "text");
    executiveSummary = summaryText?.text || "";
    const sumCost = (summaryResponse.usage.input_tokens * CLAUDE_COST_PER_INPUT) + (summaryResponse.usage.output_tokens * CLAUDE_COST_PER_OUTPUT);
    totalCost += sumCost;
  } catch (err: any) {
    executiveSummary = `Analysis of ${claims.length} claims from ${audit.sourceCompany}'s audit: ${verified} verified, ${disputed} disputed, ${partiallyTrue} partially true. Overall accuracy: ${overallAccuracy}%.`;
  }

  const summary = {
    totalClaims: claims.length,
    verified,
    disputed,
    partiallyTrue,
    notAssessed,
    implementRecommended: implementCount,
    skipRecommended: skipCount,
    modifyRecommended: modifyCount,
    executiveSummary,
    overallAccuracy,
  };

  await db.update(competitiveAudits)
    .set({
      comparisonResults: allComparisons,
      summary,
      claimsVerified: verified,
      claimsDisputed: disputed,
      claimsMissed: notAssessed,
      costUsd: totalCost.toFixed(6),
      status: "completed",
      statusMessage: `Analysis complete: ${verified} verified, ${disputed} disputed out of ${claims.length} claims`,
      completedAt: new Date(),
    })
    .where(eq(competitiveAudits.id, auditId));
}

export async function runFullCompetitiveAudit(
  auditId: number,
  pdfPath: string,
  targetUrl: string
): Promise<void> {
  try {
    const claims = await extractClaimsFromPdf(auditId, pdfPath);
    if (claims.length === 0) return;

    await runOurScan(auditId, targetUrl);

    await compareAndAnalyze(auditId);
  } catch (err: any) {
    console.error("[CompetitiveAudit] Full audit error:", err.message);
    await updateStatus(auditId, "failed", `Analysis failed: ${err.message}`);
  }
}
