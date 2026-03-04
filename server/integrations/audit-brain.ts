import Anthropic from "@anthropic-ai/sdk";
import { db } from "../db";
import {
  auditFindings,
  brainKnowledge,
  brainAuditReviews,
} from "@shared/schema";
import type { AuditFinding, BrainKnowledge } from "@shared/schema";
import { eq, and, desc, sql, inArray, isNotNull } from "drizzle-orm";
import { trackApiUsage } from "./billing-tracker";
import { buildSectorExpertisePrompt, SECTOR_EXPERTISE } from "./sector-expertise";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

const CLAUDE_COST_PER_INPUT = 0.003 / 1000;
const CLAUDE_COST_PER_OUTPUT = 0.015 / 1000;
const BATCH_SIZE = 12;

const VALID_DATA_SOURCES = [
  "shopify_admin_api",
  "ga4",
  "lighthouse",
  "builtwith",
  "frontend_crawler",
  "ai_analysis",
  "manual_review",
] as const;

interface BrainRecommendation {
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
}

interface BrainLearning {
  featureId: string;
  sectorName: string;
  knowledgeType: "scoring_rule" | "data_source_preference" | "correction" | "pattern" | "recommendation_template" | "integration_insight";
  title: string;
  content: Record<string, any>;
  confidence: number;
}

interface DataSourceVerification {
  featureId: string;
  featureName: string;
  sector: string;
  currentSource: string;
  recommendedSource: string;
  isCorrect: boolean;
  confidence: number;
  reasoning: string;
  correctionApplied: boolean;
}

function parseJSON<T>(text: string, fallback: T): T {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return fallback;
    const parsed = JSON.parse(jsonMatch[0]);
    return typeof parsed === "object" && parsed !== null ? parsed : fallback;
  } catch {
    const arrayMatch = text.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      try {
        const parsed = JSON.parse(arrayMatch[0]);
        return Array.isArray(parsed) ? (parsed as any) : fallback;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

async function callClaude(
  systemPrompt: string,
  userPrompt: string,
  auditId: number,
  label: string
): Promise<{ text: string; inputTokens: number; outputTokens: number; costUsd: number }> {
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 4096,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });

    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");

    const inputTokens = response.usage?.input_tokens || 0;
    const outputTokens = response.usage?.output_tokens || 0;
    const costUsd = inputTokens * CLAUDE_COST_PER_INPUT + outputTokens * CLAUDE_COST_PER_OUTPUT;

    await trackApiUsage({
      integration: "claude_brain",
      endpoint: "messages.create",
      model: "claude-sonnet-4-5",
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      costUsd,
      auditId,
      batchSize: 1,
      success: true,
    });

    return { text, inputTokens, outputTokens, costUsd };
  } catch (error: any) {
    await trackApiUsage({
      integration: "claude_brain",
      endpoint: "messages.create",
      model: "claude-sonnet-4-5",
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      costUsd: 0,
      auditId,
      batchSize: 1,
      success: false,
      errorMessage: error.message,
    });
    throw error;
  }
}

async function loadKnowledgeBase(sectorName?: string, featureIds?: string[]): Promise<BrainKnowledge[]> {
  const conditions = [eq(brainKnowledge.isActive, 1)];
  if (sectorName) {
    conditions.push(eq(brainKnowledge.sectorName, sectorName));
  }

  const knowledge = await db.select()
    .from(brainKnowledge)
    .where(and(...conditions))
    .orderBy(desc(brainKnowledge.confidence), desc(brainKnowledge.appliedCount))
    .limit(50);

  return knowledge;
}

async function loadGlobalKnowledge(): Promise<BrainKnowledge[]> {
  const knowledge = await db.select()
    .from(brainKnowledge)
    .where(and(
      eq(brainKnowledge.isActive, 1),
      sql`confidence >= 70`
    ))
    .orderBy(desc(brainKnowledge.confidence), desc(brainKnowledge.appliedCount))
    .limit(100);

  return knowledge;
}

function getExpectedDataSource(sectorPrefix: string, featureId: string): string[] {
  const expertise = SECTOR_EXPERTISE[sectorPrefix];
  if (!expertise) return [];
  return expertise.bestDataSources || [];
}

function buildBrainSystemPrompt(knowledge: BrainKnowledge[], globalKnowledge: BrainKnowledge[]): string {
  let knowledgeContext = "";

  const allKnowledge = [...knowledge];
  for (const gk of globalKnowledge) {
    if (!allKnowledge.find(k => k.id === gk.id)) {
      allKnowledge.push(gk);
    }
  }

  if (allKnowledge.length > 0) {
    const corrections = allKnowledge.filter(k => k.knowledgeType === "correction");
    const dataSourcePrefs = allKnowledge.filter(k => k.knowledgeType === "data_source_preference");
    const scoringRules = allKnowledge.filter(k => k.knowledgeType === "scoring_rule");
    const patterns = allKnowledge.filter(k => !["correction", "data_source_preference", "scoring_rule"].includes(k.knowledgeType));

    const formatEntries = (entries: BrainKnowledge[]) => entries.map(k => {
      const content = k.content as Record<string, any>;
      return `  - [${k.knowledgeType}] ${k.title} (confidence: ${k.confidence}%, applied ${k.appliedCount}x)
    Feature: ${k.featureId || "general"} | Sector: ${k.sectorName || "all"}
    ${content.rule || content.correction || content.pattern || content.reasoning || content.preferredSource || ""}`;
    }).join("\n");

    knowledgeContext = `

## YOUR LEARNED KNOWLEDGE BASE (MANDATORY — APPLY THESE)

These are corrections and rules learned from previous audits and admin feedback.
You MUST apply these — they override your default reasoning when applicable.

${corrections.length > 0 ? `### CORRECTIONS (HIGHEST PRIORITY — from admin feedback and past mistakes):
${formatEntries(corrections)}` : ""}

${dataSourcePrefs.length > 0 ? `### DATA SOURCE RULES (apply when choosing best data source):
${formatEntries(dataSourcePrefs)}` : ""}

${scoringRules.length > 0 ? `### SCORING RULES (apply when evaluating scores):
${formatEntries(scoringRules)}` : ""}

${patterns.length > 0 ? `### PATTERNS & INSIGHTS (from cross-audit analysis):
${formatEntries(patterns)}` : ""}`;
  }

  return `You are the Master Audit Brain — an expert e-commerce auditor with PhD-level knowledge across all 32 sectors.

You have TWO critical responsibilities:

## RESPONSIBILITY 1: DATA SOURCE VERIFICATION
For EVERY finding, you must verify whether the correct integration/data source was used.
The available data sources are:
- shopify_admin_api — Store configuration, products, apps, checkout, payment gateways, themes
- ga4 — Conversion data, traffic, user behaviour, analytics events, funnels
- lighthouse — Performance, Core Web Vitals, accessibility, SEO scores, best practices
- builtwith — Technology stack detection, payment tools, marketing platforms, CDN, security
- frontend_crawler — On-page HTML analysis, meta tags, structured data, social links, UX elements
- ai_analysis — Complex contextual analysis requiring expert judgement
- manual_review — Features requiring human expert assessment

For each finding, determine:
1. Was the RIGHT data source used to score this feature?
2. If not, which data source SHOULD have been used?
3. Could the score be more accurate with a different data source?

## RESPONSIBILITY 2: SCORING REVIEW & RECOMMENDATIONS
1. REVIEW each finding: Is the score accurate? Does the evidence support it?
2. PRIORITIZE: Classify each finding as high/medium/low priority based on revenue impact, implementation difficulty, cost, ROI timeline
3. RECOMMEND: Provide specific, actionable implementation steps
4. LEARN: Identify patterns, corrections, and insights for the knowledge base

Priority Rules:
- HIGH: Direct revenue impact >5%, quick wins (<1 week), broken core functionality
- MEDIUM: Moderate revenue impact 1-5%, standard implementation (1-4 weeks)  
- LOW: Minor improvements <1%, nice-to-have, long-term strategic
${knowledgeContext}

CRITICAL: Always respond with valid JSON. No markdown code blocks.`;
}

function buildBatchReviewPrompt(findings: AuditFinding[], sectorExpertise: string, expectedSources: string[]): string {
  const findingsText = findings.map((f, i) => {
    return `[${i + 1}] Feature: ${f.featureName} (ID: ${f.featureId})
  Sector: ${f.sector}
  Score: ${f.score}/${f.maxScore} | Passed: ${f.passed ? "Yes" : "No"}
  Impact: ${f.impact} | Priority: ${f.priorityCategory || "unset"}
  Evidence Source: ${f.evidenceSource || "unknown"} | Integration Used: ${f.integrationSource || "none"}
  Evidence: ${f.evidence || "None provided"}
  Details: ${f.details || "None"}
  Current Recommendation: ${f.recommendation || "None"}
  Manual Override: ${f.manualOverride ? "YES — do not change score" : "No"}`;
  }).join("\n\n");

  const sourcesHint = expectedSources.length > 0
    ? `\nExpected best data sources for this sector: ${expectedSources.join(", ")}`
    : "";

  return `Review these ${findings.length} audit findings. For EACH finding:
1. Verify the data source/integration used is correct for this type of feature
2. Evaluate if the score is accurate given the evidence
3. Generate recommendations if the feature is underperforming

${sectorExpertise ? `SECTOR EXPERTISE:\n${sectorExpertise}` : ""}
${sourcesHint}

FINDINGS:
${findingsText}

Respond with JSON:
{
  "recommendations": [
    {
      "featureId": "feature_id",
      "featureName": "name",
      "sector": "sector",
      "priority": "high|medium|low",
      "currentScore": 0,
      "suggestedScore": null,
      "recommendation": "specific actionable recommendation",
      "implementation": "step-by-step implementation guide",
      "estimatedImpact": "expected revenue/conversion impact",
      "bestDataSource": "shopify_admin_api|ga4|lighthouse|builtwith|frontend_crawler|ai_analysis|manual_review",
      "reasoning": "why this priority and data source"
    }
  ],
  "learnings": [
    {
      "featureId": "feature_id or null for general",
      "sectorName": "sector",
      "knowledgeType": "scoring_rule|data_source_preference|correction|pattern|recommendation_template|integration_insight",
      "title": "concise learning title",
      "content": {
        "rule": "the learned rule or pattern",
        "preferredSource": "best data source for this feature",
        "reasoning": "why this is the best approach",
        "wrongSource": "what source was incorrectly used (if applicable)"
      },
      "confidence": 70
    }
  ],
  "scoreAdjustments": [
    {
      "featureId": "feature_id",
      "currentScore": 0,
      "suggestedScore": 0,
      "reason": "why the score should change"
    }
  ],
  "dataSourceVerification": [
    {
      "featureId": "feature_id",
      "featureName": "name",
      "currentSource": "what integration was used",
      "recommendedSource": "what integration SHOULD be used",
      "isCorrect": true,
      "confidence": 85,
      "reasoning": "why this source is correct/incorrect"
    }
  ]
}`;
}

export async function runBrainReview(
  auditId: number,
  progressCallback?: (msg: string) => Promise<void>,
  forceRerun: boolean = false
): Promise<{ reviewId: number; recommendations: BrainRecommendation[]; learningsCount: number; dataSourceMismatches: number }> {
  const log = async (msg: string) => {
    console.log(`[Brain] ${msg}`);
    if (progressCallback) await progressCallback(msg);
  };

  const { checkAllBudgets } = await import("./billing-tracker");

  const existingReviews = await db.select()
    .from(brainAuditReviews)
    .where(and(
      eq(brainAuditReviews.auditId, auditId),
      eq(brainAuditReviews.status, "completed")
    ));

  if (existingReviews.length > 0 && !forceRerun) {
    await log(`AI Brain: Review already completed for audit ${auditId} (review #${existingReviews[0].id}). Use force-rerun to override.`);
    return { reviewId: existingReviews[0].id, recommendations: [], learningsCount: 0, dataSourceMismatches: 0 };
  }

  const runningReviews = await db.select()
    .from(brainAuditReviews)
    .where(and(
      eq(brainAuditReviews.auditId, auditId),
      eq(brainAuditReviews.status, "running")
    ));

  if (runningReviews.length > 0) {
    const staleMinutes = (Date.now() - new Date(runningReviews[0].startedAt!).getTime()) / 60000;
    if (staleMinutes < 90) {
      await log(`AI Brain: Review already in progress for audit ${auditId} (started ${Math.round(staleMinutes)}min ago). Skipping duplicate.`);
      return { reviewId: runningReviews[0].id, recommendations: [], learningsCount: 0, dataSourceMismatches: 0 };
    }
    await db.update(brainAuditReviews)
      .set({ status: "failed", executiveSummary: "Timed out after 90 minutes" })
      .where(eq(brainAuditReviews.id, runningReviews[0].id));
    await log(`AI Brain: Previous review timed out. Starting fresh.`);
  }

  const budgetCheck = await checkAllBudgets(auditId, "claude_brain");
  if (!budgetCheck.allowed) {
    await log(`AI Brain: BUDGET LIMIT — ${budgetCheck.reason}`);
    throw new Error(`Budget limit reached: ${budgetCheck.reason}`);
  }

  const [review] = await db.insert(brainAuditReviews).values({
    auditId,
    status: "running",
    startedAt: new Date(),
  }).returning();

  try {
    await log("AI Brain: Loading audit findings...");

    const findings = await db.select()
      .from(auditFindings)
      .where(eq(auditFindings.auditId, auditId));

    if (findings.length === 0) {
      await db.update(brainAuditReviews)
        .set({ status: "failed", executiveSummary: "No findings to review" })
        .where(eq(brainAuditReviews.id, review.id));
      return { reviewId: review.id, recommendations: [], learningsCount: 0, dataSourceMismatches: 0 };
    }

    await log(`AI Brain: Loading master knowledge base (${findings.length} findings to review)...`);

    const globalKnowledge = await loadGlobalKnowledge();
    await log(`AI Brain: Loaded ${globalKnowledge.length} global knowledge entries to apply.`);

    const sectorGroups = new Map<string, AuditFinding[]>();
    for (const f of findings) {
      const existing = sectorGroups.get(f.sector) || [];
      existing.push(f);
      sectorGroups.set(f.sector, existing);
    }

    const allRecommendations: BrainRecommendation[] = [];
    const allLearnings: BrainLearning[] = [];
    const allVerifications: DataSourceVerification[] = [];
    let totalTokens = 0;
    let totalCost = 0;
    let scoresAdjusted = 0;
    let dataSourceChanges = 0;
    let sectorsProcessed = 0;

    for (const [sectorName, sectorFindings] of Array.from(sectorGroups.entries())) {
      sectorsProcessed++;
      await log(`AI Brain: Analyzing sector ${sectorsProcessed}/${sectorGroups.size} — ${sectorName} (${sectorFindings.length} features)...`);

      const rawId = sectorFindings[0]?.featureId || "";
      const sectorPrefix = rawId.match(/^([A-Z]{2,5})[-_]/)?.[1] || rawId.split(/[-_]/)[0] || "";
      const sectorKnowledge = await loadKnowledgeBase(sectorName);
      const sectorExpertise = buildSectorExpertisePrompt(sectorName);
      const expectedSources = getExpectedDataSource(sectorPrefix, "");
      const systemPrompt = buildBrainSystemPrompt(sectorKnowledge, globalKnowledge);

      for (let i = 0; i < sectorFindings.length; i += BATCH_SIZE) {
        const batch = sectorFindings.slice(i, i + BATCH_SIZE);

        const batchBudget = await checkAllBudgets(auditId, "claude_brain");
        if (!batchBudget.allowed) {
          await log(`AI Brain: Budget limit reached mid-review ($${batchBudget.currentSpend.toFixed(2)}/$${batchBudget.limit}). Stopping with partial results.`);
          break;
        }

        try {
          const result = await callClaude(
            systemPrompt,
            buildBatchReviewPrompt(batch, sectorExpertise || "", expectedSources),
            auditId,
            `brain-review-${sectorName}-batch-${Math.floor(i / BATCH_SIZE)}`
          );

          totalTokens += result.inputTokens + result.outputTokens;
          totalCost += result.costUsd;

          const parsed = parseJSON<any>(result.text, { recommendations: [], learnings: [], scoreAdjustments: [], dataSourceVerification: [] });

          if (Array.isArray(parsed.recommendations)) {
            for (const rec of parsed.recommendations) {
              if (rec.featureId && rec.recommendation) {
                allRecommendations.push({
                  featureId: rec.featureId,
                  featureName: rec.featureName || "",
                  sector: rec.sector || sectorName,
                  priority: ["high", "medium", "low"].includes(rec.priority) ? rec.priority : "medium",
                  currentScore: typeof rec.currentScore === "number" ? rec.currentScore : 0,
                  suggestedScore: typeof rec.suggestedScore === "number" ? rec.suggestedScore : undefined,
                  recommendation: rec.recommendation,
                  implementation: rec.implementation || "",
                  estimatedImpact: rec.estimatedImpact || "",
                  bestDataSource: rec.bestDataSource || "ai_analysis",
                  reasoning: rec.reasoning || "",
                });
              }
            }
          }

          if (Array.isArray(parsed.learnings)) {
            for (const learn of parsed.learnings) {
              if (learn.title && learn.content) {
                allLearnings.push({
                  featureId: learn.featureId || null,
                  sectorName: learn.sectorName || sectorName,
                  knowledgeType: learn.knowledgeType || "pattern",
                  title: learn.title,
                  content: learn.content,
                  confidence: typeof learn.confidence === "number" ? Math.min(100, Math.max(0, learn.confidence)) : 50,
                });
              }
            }
          }

          if (Array.isArray(parsed.dataSourceVerification)) {
            for (const dsv of parsed.dataSourceVerification) {
              if (dsv.featureId) {
                const verification: DataSourceVerification = {
                  featureId: dsv.featureId,
                  featureName: dsv.featureName || "",
                  sector: sectorName,
                  currentSource: dsv.currentSource || "unknown",
                  recommendedSource: dsv.recommendedSource || dsv.currentSource || "unknown",
                  isCorrect: dsv.isCorrect !== false,
                  confidence: typeof dsv.confidence === "number" ? dsv.confidence : 50,
                  reasoning: dsv.reasoning || "",
                  correctionApplied: false,
                };

                if (!verification.isCorrect && verification.confidence >= 70 && VALID_DATA_SOURCES.includes(verification.recommendedSource as any)) {
                  const finding = batch.find(f => f.featureId === dsv.featureId);
                  if (finding) {
                    await db.update(auditFindings)
                      .set({
                        integrationSource: verification.recommendedSource,
                        details: `${finding.details || ""}\n[Brain: Data source corrected from "${verification.currentSource}" to "${verification.recommendedSource}" — ${verification.reasoning}]`.trim(),
                      })
                      .where(and(
                        eq(auditFindings.auditId, auditId),
                        eq(auditFindings.featureId, dsv.featureId)
                      ));
                    verification.correctionApplied = true;
                    dataSourceChanges++;

                    allLearnings.push({
                      featureId: dsv.featureId,
                      sectorName: sectorName,
                      knowledgeType: "data_source_preference",
                      title: `Data source for ${dsv.featureName || dsv.featureId}: use ${verification.recommendedSource}`,
                      content: {
                        preferredSource: verification.recommendedSource,
                        wrongSource: verification.currentSource,
                        reasoning: verification.reasoning,
                        rule: `Feature ${dsv.featureId} should be scored using ${verification.recommendedSource}, not ${verification.currentSource}`,
                      },
                      confidence: verification.confidence,
                    });
                  }
                }

                allVerifications.push(verification);
              }
            }
          }

          if (Array.isArray(parsed.scoreAdjustments)) {
            for (const adj of parsed.scoreAdjustments) {
              if (adj.featureId && typeof adj.suggestedScore === "number" && adj.suggestedScore !== adj.currentScore) {
                const finding = batch.find((f) => f.featureId === adj.featureId);
                if (finding && !finding.manualOverride) {
                  await db.update(auditFindings)
                    .set({
                      score: Math.max(0, Math.min(adj.suggestedScore, finding.maxScore || 100)),
                      passed: adj.suggestedScore >= (finding.maxScore || 100) * 0.5 ? 1 : 0,
                      details: `${finding.details || ""}\n[Brain Adjustment: ${adj.reason}]`.trim(),
                    })
                    .where(and(
                      eq(auditFindings.auditId, auditId),
                      eq(auditFindings.featureId, adj.featureId)
                    ));
                  scoresAdjusted++;
                }
              }
            }
          }

          if (sectorKnowledge.length > 0) {
            const appliedIds = sectorKnowledge.map((k) => k.id);
            await db.update(brainKnowledge)
              .set({ appliedCount: sql`${brainKnowledge.appliedCount} + 1` })
              .where(inArray(brainKnowledge.id, appliedIds));
          }

        } catch (batchError: any) {
          console.error(`[Brain] Batch error in ${sectorName}:`, batchError.message);
        }

        if (i + BATCH_SIZE < sectorFindings.length) {
          await new Promise((r) => setTimeout(r, 800));
        }
      }
    }

    await log(`AI Brain: Storing ${allLearnings.length} new learnings...`);

    let learningsStored = 0;
    for (const learning of allLearnings) {
      try {
        const existing = await db.select()
          .from(brainKnowledge)
          .where(and(
            eq(brainKnowledge.featureId, learning.featureId || ""),
            eq(brainKnowledge.title, learning.title)
          ))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(brainKnowledge).values({
            featureId: learning.featureId,
            sectorName: learning.sectorName,
            knowledgeType: learning.knowledgeType,
            title: learning.title,
            content: learning.content,
            sourceAuditId: auditId,
            confidence: learning.confidence,
            appliedCount: 0,
            isActive: 1,
          });
          learningsStored++;
        } else {
          const current = existing[0];
          const newConfidence = Math.min(100, (current.confidence + learning.confidence) / 2 + 5);
          await db.update(brainKnowledge)
            .set({
              confidence: Math.round(newConfidence),
              appliedCount: sql`${brainKnowledge.appliedCount} + 1`,
              updatedAt: new Date(),
              content: learning.content,
            })
            .where(eq(brainKnowledge.id, current.id));
        }
      } catch (err: any) {
        console.error("[Brain] Error storing learning:", err.message);
      }
    }

    const mismatchCount = allVerifications.filter(v => !v.isCorrect).length;
    await log(`AI Brain: Data source verification complete — ${mismatchCount} mismatches found, ${dataSourceChanges} corrections applied.`);

    await log(`AI Brain: Generating executive summary...`);

    const priorityBreakdown = {
      high: allRecommendations.filter((r) => r.priority === "high").length,
      medium: allRecommendations.filter((r) => r.priority === "medium").length,
      low: allRecommendations.filter((r) => r.priority === "low").length,
    };

    const topRecs = allRecommendations
      .sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      })
      .slice(0, 20);

    let executiveSummary = "";
    try {
      const summaryResult = await callClaude(
        "You are an e-commerce audit executive summary writer. Be concise and actionable. Include data source verification results.",
        `Summarize the brain review of this audit in 3-4 paragraphs:
- Total findings reviewed: ${findings.length}
- Scores adjusted: ${scoresAdjusted}
- Data source mismatches found: ${mismatchCount}
- Data source corrections applied: ${dataSourceChanges}
- High priority issues: ${priorityBreakdown.high}
- Medium priority: ${priorityBreakdown.medium}
- Low priority: ${priorityBreakdown.low}
- Learnings extracted: ${learningsStored}
- Knowledge entries applied from past audits: ${globalKnowledge.length}
- Top 5 recommendations: ${topRecs.slice(0, 5).map((r) => `${r.featureName}: ${r.recommendation}`).join("; ")}
${mismatchCount > 0 ? `- Key data source issues: ${allVerifications.filter(v => !v.isCorrect).slice(0, 5).map(v => `${v.featureName}: was using ${v.currentSource}, should use ${v.recommendedSource}`).join("; ")}` : ""}

Write a professional executive summary covering scoring accuracy, data source verification results, top recommendations, and what the brain learned from this audit. No JSON needed, just plain text.`,
        auditId,
        "brain-executive-summary"
      );
      executiveSummary = summaryResult.text;
      totalTokens += summaryResult.inputTokens + summaryResult.outputTokens;
      totalCost += summaryResult.costUsd;
    } catch {
      executiveSummary = `Brain reviewed ${findings.length} findings across ${sectorGroups.size} sectors. Found ${priorityBreakdown.high} high-priority, ${priorityBreakdown.medium} medium-priority, and ${priorityBreakdown.low} low-priority issues. Adjusted ${scoresAdjusted} scores, identified ${mismatchCount} data source mismatches (${dataSourceChanges} corrected), and extracted ${learningsStored} learnings.`;
    }

    await db.update(brainAuditReviews)
      .set({
        status: "completed",
        totalReviewed: findings.length,
        scoresAdjusted,
        dataSourceChanges,
        dataSourceMismatches: mismatchCount,
        dataSourceVerification: allVerifications,
        recommendationsGenerated: allRecommendations.length,
        learningsExtracted: learningsStored,
        priorityBreakdown,
        executiveSummary,
        topRecommendations: topRecs,
        costUsd: totalCost.toFixed(6),
        totalTokens,
        finishedAt: new Date(),
      })
      .where(eq(brainAuditReviews.id, review.id));

    await log(`AI Brain: Review complete! ${allRecommendations.length} recommendations, ${learningsStored} learnings, ${scoresAdjusted} score adjustments, ${mismatchCount} data source mismatches (${dataSourceChanges} corrected).`);

    return { reviewId: review.id, recommendations: allRecommendations, learningsCount: learningsStored, dataSourceMismatches: mismatchCount };

  } catch (error: any) {
    console.error("[Brain] Review failed:", error.message);
    await db.update(brainAuditReviews)
      .set({ status: "failed", executiveSummary: `Review failed: ${error.message}` })
      .where(eq(brainAuditReviews.id, review.id));
    throw error;
  }
}

export async function addBrainFeedback(
  featureId: string | null,
  sectorName: string | null,
  feedback: string,
  knowledgeType: "correction" | "scoring_rule" | "data_source_preference" = "correction",
  metadata?: {
    wrongSource?: string;
    correctSource?: string;
    wrongScore?: number;
    correctScore?: number;
  }
): Promise<number> {
  const content: Record<string, any> = {
    correction: feedback,
    reasoning: "Provided by admin as manual correction — HIGH PRIORITY",
  };

  if (metadata?.wrongSource) content.wrongSource = metadata.wrongSource;
  if (metadata?.correctSource) {
    content.preferredSource = metadata.correctSource;
    content.rule = `Use ${metadata.correctSource} instead of ${metadata.wrongSource || "current source"} for this feature`;
  }
  if (metadata?.wrongScore !== undefined) content.beforeScore = metadata.wrongScore;
  if (metadata?.correctScore !== undefined) content.afterScore = metadata.correctScore;

  const [entry] = await db.insert(brainKnowledge).values({
    featureId,
    sectorName,
    knowledgeType,
    title: `Admin correction: ${feedback.substring(0, 80)}`,
    content,
    confidence: 95,
    appliedCount: 0,
    isActive: 1,
  }).returning();

  return entry.id;
}

export async function addDataSourceFeedback(
  featureId: string,
  sectorName: string,
  featureName: string,
  wrongSource: string,
  correctSource: string,
  reasoning: string
): Promise<number> {
  const [entry] = await db.insert(brainKnowledge).values({
    featureId,
    sectorName,
    knowledgeType: "data_source_preference",
    title: `Data source correction for ${featureName}: ${wrongSource} → ${correctSource}`,
    content: {
      preferredSource: correctSource,
      wrongSource: wrongSource,
      reasoning: reasoning,
      rule: `Feature ${featureId} (${featureName}) in sector ${sectorName} MUST be scored using ${correctSource}, NOT ${wrongSource}. Reason: ${reasoning}`,
    },
    confidence: 95,
    appliedCount: 0,
    isActive: 1,
  }).returning();

  return entry.id;
}

export async function getBrainStats(): Promise<{
  totalKnowledge: number;
  totalReviews: number;
  totalRecommendations: number;
  totalLearnings: number;
  avgConfidence: number;
  totalDataSourceMismatches: number;
  totalDataSourceCorrections: number;
  knowledgeByType: Array<{ type: string; count: number }>;
  topSectors: Array<{ sector: string; count: number }>;
}> {
  const [knowledgeCount] = await db.select({ count: sql<number>`count(*)` })
    .from(brainKnowledge)
    .where(eq(brainKnowledge.isActive, 1));

  const [reviewCount] = await db.select({ count: sql<number>`count(*)` })
    .from(brainAuditReviews);

  const [reviewStats] = await db.select({
    totalRecs: sql<number>`COALESCE(SUM(recommendations_generated), 0)`,
    totalLearnings: sql<number>`COALESCE(SUM(learnings_extracted), 0)`,
    totalDsMismatches: sql<number>`COALESCE(SUM(data_source_mismatches), 0)`,
    totalDsChanges: sql<number>`COALESCE(SUM(data_source_changes), 0)`,
  }).from(brainAuditReviews)
    .where(eq(brainAuditReviews.status, "completed"));

  const [avgConf] = await db.select({
    avg: sql<number>`COALESCE(AVG(confidence), 0)`,
  }).from(brainKnowledge)
    .where(eq(brainKnowledge.isActive, 1));

  const knowledgeByType = await db.select({
    type: brainKnowledge.knowledgeType,
    count: sql<number>`count(*)`,
  })
    .from(brainKnowledge)
    .where(eq(brainKnowledge.isActive, 1))
    .groupBy(brainKnowledge.knowledgeType)
    .orderBy(desc(sql`count(*)`));

  const topSectors = await db.select({
    sector: brainKnowledge.sectorName,
    count: sql<number>`count(*)`,
  })
    .from(brainKnowledge)
    .where(and(eq(brainKnowledge.isActive, 1), sql`sector_name IS NOT NULL`))
    .groupBy(brainKnowledge.sectorName)
    .orderBy(desc(sql`count(*)`))
    .limit(10);

  return {
    totalKnowledge: Number(knowledgeCount?.count || 0),
    totalReviews: Number(reviewCount?.count || 0),
    totalRecommendations: Number(reviewStats?.totalRecs || 0),
    totalLearnings: Number(reviewStats?.totalLearnings || 0),
    avgConfidence: Math.round(Number(avgConf?.avg || 0)),
    totalDataSourceMismatches: Number(reviewStats?.totalDsMismatches || 0),
    totalDataSourceCorrections: Number(reviewStats?.totalDsChanges || 0),
    knowledgeByType: knowledgeByType.map(k => ({ type: k.type, count: Number(k.count) })),
    topSectors: topSectors.map((s) => ({ sector: s.sector || "Unknown", count: Number(s.count) })),
  };
}

export async function getKnowledgeForScoring(sectorName: string, featureIds: string[]): Promise<string> {
  const sectorKnowledge = await loadKnowledgeBase(sectorName);
  const globalCorrections = await db.select()
    .from(brainKnowledge)
    .where(and(
      eq(brainKnowledge.isActive, 1),
      eq(brainKnowledge.knowledgeType, "correction"),
      sql`confidence >= 80`
    ))
    .orderBy(desc(brainKnowledge.confidence))
    .limit(20);

  const featureSpecific = await db.select()
    .from(brainKnowledge)
    .where(and(
      eq(brainKnowledge.isActive, 1),
      inArray(brainKnowledge.featureId, featureIds.filter(Boolean))
    ))
    .orderBy(desc(brainKnowledge.confidence))
    .limit(30);

  const allKnowledge = new Map<number, BrainKnowledge>();
  for (const k of [...sectorKnowledge, ...globalCorrections, ...featureSpecific]) {
    allKnowledge.set(k.id, k);
  }

  if (allKnowledge.size === 0) return "";

  const entries = Array.from(allKnowledge.values());
  const formatted = entries.map(k => {
    const content = k.content as Record<string, any>;
    const rule = content.rule || content.correction || content.pattern || content.reasoning || "";
    const source = content.preferredSource ? ` [Use: ${content.preferredSource}]` : "";
    return `- [${k.knowledgeType}] ${k.title}${source}: ${rule} (confidence: ${k.confidence}%)`;
  }).join("\n");

  const appliedIds = entries.map(k => k.id);
  if (appliedIds.length > 0) {
    await db.update(brainKnowledge)
      .set({ appliedCount: sql`${brainKnowledge.appliedCount} + 1` })
      .where(inArray(brainKnowledge.id, appliedIds));
  }

  return `
## BRAIN KNOWLEDGE — APPLY THESE RULES (from previous audits and admin corrections)
${formatted}

IMPORTANT: These rules override your default reasoning. If a knowledge entry says to use a specific data source or score, follow it.`;
}
