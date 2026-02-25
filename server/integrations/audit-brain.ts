import Anthropic from "@anthropic-ai/sdk";
import { db } from "../db";
import {
  auditFindings,
  brainKnowledge,
  brainAuditReviews,
} from "@shared/schema";
import type { AuditFinding, BrainKnowledge } from "@shared/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import { trackApiUsage } from "./billing-tracker";
import { buildSectorExpertisePrompt } from "./sector-expertise";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

const CLAUDE_COST_PER_INPUT = 0.003 / 1000;
const CLAUDE_COST_PER_OUTPUT = 0.015 / 1000;
const BATCH_SIZE = 12;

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
  const startTime = Date.now();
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

function buildBrainSystemPrompt(knowledge: BrainKnowledge[]): string {
  let knowledgeContext = "";
  if (knowledge.length > 0) {
    const knowledgeEntries = knowledge.map((k) => {
      const content = k.content as Record<string, any>;
      return `- [${k.knowledgeType}] ${k.title} (confidence: ${k.confidence}%, applied ${k.appliedCount}x)
  Feature: ${k.featureId || "general"} | Sector: ${k.sectorName || "all"}
  ${content.rule || content.correction || content.pattern || content.reasoning || ""}`;
    }).join("\n");

    knowledgeContext = `

## YOUR LEARNED KNOWLEDGE BASE
You have accumulated the following insights from previous audits. Apply these learnings:
${knowledgeEntries}`;
  }

  return `You are the AI Audit Brain — an expert e-commerce auditor that reviews audit findings, determines the best data sources, generates prioritized recommendations, and continuously learns to improve.

Your responsibilities:
1. REVIEW each finding: Is the score accurate? Does the evidence support it?
2. DETERMINE the best data source for each feature (Shopify Admin API, GA4, Lighthouse, BuiltWith, Frontend Crawler, or AI analysis)
3. PRIORITIZE: Classify each failed/underperforming finding as high/medium/low priority based on:
   - Revenue impact potential
   - Implementation difficulty
   - Cost to fix
   - ROI timeline
4. RECOMMEND: Provide specific, actionable implementation steps
5. LEARN: Identify patterns, corrections, and insights for future audits

Priority Rules:
- HIGH: Direct revenue impact >5%, quick wins (<1 week), broken core functionality
- MEDIUM: Moderate revenue impact 1-5%, standard implementation (1-4 weeks)
- LOW: Minor improvements <1%, nice-to-have, long-term strategic
${knowledgeContext}

IMPORTANT: Always respond with valid JSON. No markdown code blocks.`;
}

function buildBatchReviewPrompt(findings: AuditFinding[]): string {
  const findingsText = findings.map((f, i) => {
    return `[${i + 1}] Feature: ${f.featureName} (ID: ${f.featureId})
  Sector: ${f.sector}
  Score: ${f.score}/${f.maxScore} | Passed: ${f.passed ? "Yes" : "No"}
  Impact: ${f.impact} | Priority: ${f.priorityCategory || "unset"}
  Evidence Source: ${f.evidenceSource || "unknown"} | Integration: ${f.integrationSource || "none"}
  Evidence: ${f.evidence || "None provided"}
  Details: ${f.details || "None"}
  Current Recommendation: ${f.recommendation || "None"}`;
  }).join("\n\n");

  return `Review these ${findings.length} audit findings and provide your analysis.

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
      "bestDataSource": "shopify|ga4|lighthouse|builtwith|crawler|ai",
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
        "preferredSource": "best data source",
        "reasoning": "why this is the best approach"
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
  ]
}`;
}

export async function runBrainReview(
  auditId: number,
  progressCallback?: (msg: string) => Promise<void>,
  forceRerun: boolean = false
): Promise<{ reviewId: number; recommendations: BrainRecommendation[]; learningsCount: number }> {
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
    return { reviewId: existingReviews[0].id, recommendations: [], learningsCount: 0 };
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
      return { reviewId: runningReviews[0].id, recommendations: [], learningsCount: 0 };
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
      return { reviewId: review.id, recommendations: [], learningsCount: 0 };
    }

    await log(`AI Brain: Reviewing ${findings.length} findings across sectors...`);

    const sectorGroups = new Map<string, AuditFinding[]>();
    for (const f of findings) {
      const existing = sectorGroups.get(f.sector) || [];
      existing.push(f);
      sectorGroups.set(f.sector, existing);
    }

    const allRecommendations: BrainRecommendation[] = [];
    const allLearnings: BrainLearning[] = [];
    let totalTokens = 0;
    let totalCost = 0;
    let scoresAdjusted = 0;
    let sectorsProcessed = 0;

    for (const [sectorName, sectorFindings] of Array.from(sectorGroups.entries())) {
      sectorsProcessed++;
      await log(`AI Brain: Analyzing sector ${sectorsProcessed}/${sectorGroups.size} — ${sectorName} (${sectorFindings.length} features)...`);

      const knowledge = await loadKnowledgeBase(sectorName);
      const sectorExpertise = buildSectorExpertisePrompt(sectorName);
      const systemPrompt = buildBrainSystemPrompt(knowledge) + (sectorExpertise ? `\n\n${sectorExpertise}` : '');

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
            buildBatchReviewPrompt(batch),
            auditId,
            `brain-review-${sectorName}-batch-${Math.floor(i / BATCH_SIZE)}`
          );

          totalTokens += result.inputTokens + result.outputTokens;
          totalCost += result.costUsd;

          const parsed = parseJSON<any>(result.text, { recommendations: [], learnings: [], scoreAdjustments: [] });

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
                  bestDataSource: rec.bestDataSource || "ai",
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

          if (knowledge.length > 0) {
            const appliedIds = knowledge.map((k) => k.id);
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
        "You are an e-commerce audit executive summary writer. Be concise and actionable.",
        `Summarize the brain review of this audit in 3-4 paragraphs:
- Total findings reviewed: ${findings.length}
- Scores adjusted: ${scoresAdjusted}
- High priority issues: ${priorityBreakdown.high}
- Medium priority: ${priorityBreakdown.medium}  
- Low priority: ${priorityBreakdown.low}
- Learnings extracted: ${learningsStored}
- Top 5 recommendations: ${topRecs.slice(0, 5).map((r) => `${r.featureName}: ${r.recommendation}`).join("; ")}

Write a professional executive summary. No JSON needed, just plain text.`,
        auditId,
        "brain-executive-summary"
      );
      executiveSummary = summaryResult.text;
      totalTokens += summaryResult.inputTokens + summaryResult.outputTokens;
      totalCost += summaryResult.costUsd;
    } catch {
      executiveSummary = `Brain reviewed ${findings.length} findings across ${sectorGroups.size} sectors. Found ${priorityBreakdown.high} high-priority, ${priorityBreakdown.medium} medium-priority, and ${priorityBreakdown.low} low-priority issues. Adjusted ${scoresAdjusted} scores and extracted ${learningsStored} learnings.`;
    }

    await db.update(brainAuditReviews)
      .set({
        status: "completed",
        totalReviewed: findings.length,
        scoresAdjusted,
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

    await log(`AI Brain: Review complete! ${allRecommendations.length} recommendations, ${learningsStored} learnings, ${scoresAdjusted} score adjustments.`);

    return { reviewId: review.id, recommendations: allRecommendations, learningsCount: learningsStored };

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
  knowledgeType: "correction" | "scoring_rule" | "data_source_preference" = "correction"
): Promise<number> {
  const [entry] = await db.insert(brainKnowledge).values({
    featureId,
    sectorName,
    knowledgeType,
    title: `Admin feedback: ${feedback.substring(0, 80)}`,
    content: {
      correction: feedback,
      reasoning: "Provided by admin as manual correction",
    },
    confidence: 90,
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
  }).from(brainAuditReviews)
    .where(eq(brainAuditReviews.status, "completed"));

  const [avgConf] = await db.select({
    avg: sql<number>`COALESCE(AVG(confidence), 0)`,
  }).from(brainKnowledge)
    .where(eq(brainKnowledge.isActive, 1));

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
    topSectors: topSectors.map((s) => ({ sector: s.sector || "Unknown", count: Number(s.count) })),
  };
}
