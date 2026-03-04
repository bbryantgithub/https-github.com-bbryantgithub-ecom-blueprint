import Anthropic from "@anthropic-ai/sdk";
import { type AutoScoreResult } from "./auto-scorer";
import { trackApiUsage } from "./billing-tracker";
import { buildMultiSectorExpertisePrompt, getPageContextForFeature } from "./sector-expertise";
import { getKnowledgeForScoring } from "./audit-brain";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

export type AIProvider = "claude" | "minimax";

export interface AIScoreRequest {
  featureId: string;
  featureName: string;
  sector: string;
  description: string;
  scoringGuidelines?: string;
  htmlContent?: string;
  crawlEvidence?: string;
  existingEvidence?: string;
  targetUrl?: string;
  maxScore: number;
}

export interface AIScoreResponse {
  featureId: string;
  score: number;
  maxScore: number;
  confidence: "high" | "medium" | "low";
  evidence: string;
  reasoning: string;
  recommendation?: string;
  provider: AIProvider;
  tokensUsed: number;
  costUsd: number;
}

export interface AIBatchResult {
  results: AIScoreResponse[];
  totalTokens: number;
  totalCostUsd: number;
  provider: AIProvider;
  duration: number;
}

const CLAUDE_COST_PER_INPUT_TOKEN = 0.003 / 1000;
const CLAUDE_COST_PER_OUTPUT_TOKEN = 0.015 / 1000;
const MINIMAX_COST_PER_INPUT_TOKEN = 0.0004 / 1000;
const MINIMAX_COST_PER_OUTPUT_TOKEN = 0.0016 / 1000;

const COMPLEX_SECTORS: Set<string> = new Set([
  "UX & Design",
  "Conversion Rate Optimization",
  "Checkout Process",
  "Customer Experience",
  "Merchandising",
  "Customer Support",
  "Customer Retention & CRM",
  "Omnichannel Experience",
  "Advanced E-commerce",
  "Voice Commerce",
]);

export function selectProvider(sector: string): AIProvider {
  const miniMaxKey = process.env.MINIMAX_API_KEY;
  if (!miniMaxKey) return "claude";

  if (COMPLEX_SECTORS.has(sector)) return "claude";

  const lowerSector = sector.toLowerCase();
  for (const complex of COMPLEX_SECTORS) {
    if (lowerSector.includes(complex.toLowerCase().split(" ")[0]) && complex.toLowerCase().split(" ")[0] !== "customer") {
      return "claude";
    }
  }

  return "minimax";
}

function buildScoringPrompt(features: AIScoreRequest[], brainKnowledgeContext?: string): string {
  const targetUrl = features[0]?.targetUrl || 'the target website';
  
  const sectorNames = [...new Set(features.map(f => f.sector))];
  const sectorExpertise = buildMultiSectorExpertisePrompt(sectorNames);
  
  const featureList = features.map((f, i) => {
    const pageCtx = getPageContextForFeature(f.featureId);
    return `
Feature ${i + 1}:
- ID: ${f.featureId}
- Name: ${f.featureName}
- Sector: ${f.sector}
- Description: ${f.description}
- Max Score: ${f.maxScore}
- Check URL: ${pageCtx.checkedUrl}
- Best Data Source: ${pageCtx.evidenceMethod}
${f.scoringGuidelines ? `- Scoring Guidelines: ${f.scoringGuidelines}` : ""}
${f.existingEvidence ? `- Existing Evidence: ${f.existingEvidence}` : ""}
${f.htmlContent ? `- Page HTML (truncated): ${f.htmlContent.substring(0, 3000)}` : ""}
${f.crawlEvidence ? `- Crawl/Detection Evidence: ${f.crawlEvidence}` : ""}`;
  }).join("\n---\n");

  return `You are a PhD-level e-commerce auditor with deep specialization across all e-commerce sectors. You are conducting a rigorous technical audit of ${targetUrl}.

AUDIT TARGET: ${targetUrl}

YOUR EXPERTISE: You hold doctorate-level knowledge in:
- Shopify platform architecture: themes (OS 2.0), Liquid templating, Admin API, Storefront API, Checkout Extensibility, Shopify Functions, Shopify Markets
- E-commerce technology stacks: payment gateways, CDNs, analytics, marketing automation, CRM, ERP integrations
- Third-party ecosystem: 8,000+ Shopify apps — you know the market leaders, emerging tools, and deprecated solutions by name
- Performance engineering: Core Web Vitals, Lighthouse auditing, JavaScript profiling, image optimization, CDN caching strategies
- Conversion science: funnel optimization, A/B testing methodology, behavioral psychology, pricing psychology, urgency/scarcity principles
- Digital marketing: SEO (technical + on-page), paid media attribution, email lifecycle marketing, social commerce, influencer marketing
- Legal compliance: GDPR, CCPA, ADA/WCAG 2.1, PCI DSS, cookie consent regulations
- Operations: inventory management, fulfillment optimization, returns logistics, omnichannel orchestration
- UX/UI: mobile-first design, accessibility, information architecture, micro-interactions, conversion-centered design

${sectorExpertise}

${brainKnowledgeContext ? `LEARNED RULES & CORRECTIONS (from previous audits — follow these strictly):
${brainKnowledgeContext}
` : ''}For each feature, provide expert-level analysis. Respond with a JSON array:
- featureId: string (exact ID as given)
- score: number (0 to maxScore, integer)
- confidence: "high" | "medium" | "low"
- evidence: string (3-5 sentences with SPECIFIC evidence. Name actual apps, scripts, HTML elements, APIs, configurations found. Reference the correct page/data source for this feature. Example: "Shopify Admin API shows 3 payment gateways configured: Shopify Payments (credit cards), PayPal Express, and Shop Pay. No BNPL provider detected in installed apps. Dynamic checkout buttons found on product pages enabling accelerated checkout.")
- reasoning: string (2-3 sentences referencing specific industry benchmarks from your expertise. Example: "Score of 2 because only 3 payment methods are configured. Industry benchmark is 5-7 methods for optimal conversion. Missing BNPL which increases AOV by 20-30% per Baymard Institute research.")
- recommendation: string (1-3 actionable sentences naming specific tools/apps. Example: "Install Klarna Shopify app ($0/month, commission-based) to add BNPL. Enable Apple Pay and Google Pay via Shopify Payments settings. Consider Affirm for high-AOV products to offer 0% financing.")

SCORING RUBRIC:
- 0: Feature completely absent — no evidence of implementation whatsoever
- 1: Minimal/broken implementation — present in code but non-functional or severely lacking
- 2: Basic implementation with significant gaps — works but missing key components
- 3: Good implementation — meets industry standards with room for improvement
- 4: Excellent implementation — best-in-class, exceeds industry standards

CRITICAL RULES:
1. Each feature has a "Check URL" and "Best Data Source" — use these to determine where evidence should come from
2. If HTML evidence is from the wrong page (e.g., homepage HTML for a checkout feature), explicitly state this and score based on Shopify platform defaults + installed apps
3. Shopify provides strong defaults for many features (SSL, responsive design, checkout security) — never score these as 0
4. Reference specific benchmarks from your sector expertise (conversion rates, industry averages, best practices)
5. Name specific Shopify apps, tools, and implementations — generic advice like "consider improving" is unacceptable
6. When evidence is limited, use your deep platform knowledge to provide informed scoring (not guessing)

Features to analyze:
${featureList}

Respond ONLY with a valid JSON array. No markdown, no code fences, no explanation outside JSON.`;
}

async function scoreWithClaude(
  features: AIScoreRequest[],
  auditId?: number,
  brainKnowledgeContext?: string
): Promise<AIBatchResult> {
  const startTime = Date.now();
  const prompt = buildScoringPrompt(features, brainKnowledgeContext);

  try {
    const targetUrl = features[0]?.targetUrl || '';
    const systemPrompt = `You are eComBlueprint AI — a PhD-level e-commerce auditor with deep expertise across all 32 audit sectors. ${targetUrl ? `You are auditing ${targetUrl} with` : 'You have'} full access to analyze Shopify stores including DOM, network requests, scripts, stylesheets, Admin API data, and installed apps. You score with the precision of an industry expert who knows exact benchmarks, best-in-class implementations, and every major Shopify app by name. Never give generic advice — always reference specific tools, benchmarks, and implementations. Your evidence must be factual and reference the correct data source for each feature type.`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 8192,
      system: systemPrompt,
      messages: [{ role: "user", content: prompt }],
    });

    const textContent = response.content.find(c => c.type === "text");
    const text = textContent?.text || "[]";

    const inputTokens = response.usage.input_tokens;
    const outputTokens = response.usage.output_tokens;
    const totalTokens = inputTokens + outputTokens;
    const costUsd = (inputTokens * CLAUDE_COST_PER_INPUT_TOKEN) + (outputTokens * CLAUDE_COST_PER_OUTPUT_TOKEN);

    await trackApiUsage({
      integration: "claude",
      endpoint: "messages.create",
      model: "claude-sonnet-4-5",
      inputTokens,
      outputTokens,
      totalTokens,
      costUsd,
      auditId,
      batchSize: features.length,
      success: true,
    });

    let parsed: any[];
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      console.error("Failed to parse Claude response:", text.substring(0, 500));
      parsed = [];
    }

    const results: AIScoreResponse[] = parsed.map((r: any) => ({
      featureId: r.featureId,
      score: Math.min(Math.max(0, r.score || 0), 4),
      maxScore: features.find(f => f.featureId === r.featureId)?.maxScore || 4,
      confidence: (["high", "medium", "low"].includes(r.confidence) ? r.confidence : "low") as "high" | "medium" | "low",
      evidence: r.evidence || "AI analysis completed",
      reasoning: r.reasoning || "",
      recommendation: r.recommendation || "",
      provider: "claude" as AIProvider,
      tokensUsed: Math.round(totalTokens / features.length),
      costUsd: costUsd / features.length,
    }));

    return {
      results,
      totalTokens,
      totalCostUsd: costUsd,
      provider: "claude",
      duration: Date.now() - startTime,
    };
  } catch (error: any) {
    console.error("Claude scoring error:", error.message);
    await trackApiUsage({
      integration: "claude",
      endpoint: "messages.create",
      model: "claude-sonnet-4-5",
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      costUsd: 0,
      auditId,
      batchSize: features.length,
      success: false,
      errorMessage: error.message,
    });
    return {
      results: [],
      totalTokens: 0,
      totalCostUsd: 0,
      provider: "claude",
      duration: Date.now() - startTime,
    };
  }
}

async function scoreWithMiniMax(
  features: AIScoreRequest[],
  auditId?: number
): Promise<AIBatchResult> {
  const startTime = Date.now();
  const apiKey = process.env.MINIMAX_API_KEY;

  if (!apiKey) {
    console.warn("MINIMAX_API_KEY not set, falling back to Claude");
    return scoreWithClaude(features, auditId);
  }

  const targetUrl = features[0]?.targetUrl || 'the target website';
  const prompt = buildScoringPrompt(features);
  const systemMsg = `You are eComBlueprint AI — an expert-level e-commerce auditor analyzing ${targetUrl}. You have deep knowledge of Shopify's platform, 8,000+ app ecosystem, industry benchmarks, and best practices across all e-commerce sectors. Score each feature with specific evidence referencing actual apps, technologies, configurations, and measured metrics. Use industry benchmarks to justify scores. Name specific tools and implementations — never give generic recommendations. Your evidence must reference the correct data source and page for each feature type.`;

  try {
    const response = await fetch("https://api.minimax.io/v1/text/chatcompletion_v2", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "MiniMax-Text-01",
        messages: [
          { role: "system", content: systemMsg },
          { role: "user", content: prompt }
        ],
        max_tokens: 8192,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      throw new Error(`MiniMax API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "[]";
    const inputTokens = data.usage?.prompt_tokens || 0;
    const outputTokens = data.usage?.completion_tokens || 0;
    const totalTokens = inputTokens + outputTokens;
    const costUsd = (inputTokens * MINIMAX_COST_PER_INPUT_TOKEN) + (outputTokens * MINIMAX_COST_PER_OUTPUT_TOKEN);

    await trackApiUsage({
      integration: "minimax",
      endpoint: "chatcompletion_v2",
      model: "MiniMax-Text-01",
      inputTokens,
      outputTokens,
      totalTokens,
      costUsd,
      auditId,
      batchSize: features.length,
      success: true,
    });

    let parsed: any[];
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      console.error("Failed to parse MiniMax response:", text.substring(0, 500));
      parsed = [];
    }

    const results: AIScoreResponse[] = parsed.map((r: any) => ({
      featureId: r.featureId,
      score: Math.min(Math.max(0, r.score || 0), 4),
      maxScore: features.find(f => f.featureId === r.featureId)?.maxScore || 4,
      confidence: (["high", "medium", "low"].includes(r.confidence) ? r.confidence : "low") as "high" | "medium" | "low",
      evidence: r.evidence || "AI analysis completed",
      reasoning: r.reasoning || "",
      recommendation: r.recommendation || "",
      provider: "minimax" as AIProvider,
      tokensUsed: Math.round(totalTokens / features.length),
      costUsd: costUsd / features.length,
    }));

    return {
      results,
      totalTokens,
      totalCostUsd: costUsd,
      provider: "minimax",
      duration: Date.now() - startTime,
    };
  } catch (error: any) {
    console.error("MiniMax scoring error:", error.message);
    await trackApiUsage({
      integration: "minimax",
      endpoint: "chatcompletion_v2",
      model: "MiniMax-Text-01",
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      costUsd: 0,
      auditId,
      batchSize: features.length,
      success: false,
      errorMessage: error.message,
    });
    return {
      results: [],
      totalTokens: 0,
      totalCostUsd: 0,
      provider: "minimax",
      duration: Date.now() - startTime,
    };
  }
}

export async function scoreWithAI(
  features: AIScoreRequest[],
  auditId?: number
): Promise<AIBatchResult> {
  if (features.length === 0) {
    return { results: [], totalTokens: 0, totalCostUsd: 0, provider: "claude", duration: 0 };
  }

  const { checkAllBudgets } = await import("./billing-tracker");

  if (auditId) {
    const budgetCheck = await checkAllBudgets(auditId, "claude");
    if (!budgetCheck.allowed) {
      console.warn(`[AI-Scorer] BUDGET LIMIT — ${budgetCheck.reason}. Skipping AI scoring.`);
      return { results: [], totalTokens: 0, totalCostUsd: 0, provider: "claude", duration: 0 };
    }
  }

  const claudeFeatures: AIScoreRequest[] = [];
  const minimaxFeatures: AIScoreRequest[] = [];

  for (const f of features) {
    const provider = selectProvider(f.sector);
    if (provider === "claude") {
      claudeFeatures.push(f);
    } else {
      minimaxFeatures.push(f);
    }
  }

  let brainKnowledgeContext: string | undefined;
  try {
    const sectorNames = [...new Set(features.map(f => f.sector))];
    const featureIds = features.map(f => f.featureId);
    const knowledgeParts: string[] = [];
    for (const sector of sectorNames) {
      const sectorFeatureIds = features.filter(f => f.sector === sector).map(f => f.featureId);
      const knowledge = await getKnowledgeForScoring(sector, sectorFeatureIds);
      if (knowledge) knowledgeParts.push(knowledge);
    }
    if (knowledgeParts.length > 0) {
      brainKnowledgeContext = knowledgeParts.join("\n");
      console.log(`[AI-Scorer] Injected brain knowledge from ${knowledgeParts.length} sectors into scoring prompts`);
    }
  } catch (err: any) {
    console.warn(`[AI-Scorer] Failed to load brain knowledge (non-fatal): ${err.message}`);
  }

  const allResults: AIScoreResponse[] = [];
  let totalTokens = 0;
  let totalCost = 0;
  let totalDuration = 0;

  const BATCH_SIZE = 15;

  for (let i = 0; i < claudeFeatures.length; i += BATCH_SIZE) {
    if (auditId) {
      const batchBudget = await checkAllBudgets(auditId, "claude");
      if (!batchBudget.allowed) {
        console.warn(`[AI-Scorer] Budget limit reached after ${allResults.length} features. Stopping.`);
        break;
      }
    }

    const batch = claudeFeatures.slice(i, i + BATCH_SIZE);
    const result = await scoreWithClaude(batch, auditId, brainKnowledgeContext);
    allResults.push(...result.results);
    totalTokens += result.totalTokens;
    totalCost += result.totalCostUsd;
    totalDuration += result.duration;

    if (i + BATCH_SIZE < claudeFeatures.length) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }

  for (let i = 0; i < minimaxFeatures.length; i += BATCH_SIZE) {
    const batch = minimaxFeatures.slice(i, i + BATCH_SIZE);
    const result = await scoreWithMiniMax(batch, auditId);
    allResults.push(...result.results);
    totalTokens += result.totalTokens;
    totalCost += result.totalCostUsd;
    totalDuration += result.duration;

    if (i + BATCH_SIZE < minimaxFeatures.length) {
      await new Promise(r => setTimeout(r, 500));
    }
  }

  return {
    results: allResults,
    totalTokens,
    totalCostUsd: totalCost,
    provider: claudeFeatures.length > minimaxFeatures.length ? "claude" : "minimax",
    duration: totalDuration,
  };
}

export function convertAIScoresToAutoScores(aiResults: AIScoreResponse[]): AutoScoreResult[] {
  return aiResults.map(r => {
    const pageCtx = getPageContextForFeature(r.featureId);
    return {
      featureId: r.featureId,
      score: r.score,
      maxScore: r.maxScore,
      confidence: r.confidence,
      source: (r.provider === "minimax" ? "ai_minimax" : "ai_claude") as any,
      evidence: `[AI/${r.provider}] ${r.evidence}`,
      rawData: { reasoning: r.reasoning, recommendation: r.recommendation, provider: r.provider, tokensUsed: r.tokensUsed },
      autoScored: true,
      checkedUrl: pageCtx.checkedUrl,
      evidenceMethod: `ai_${r.provider}`,
    };
  });
}
