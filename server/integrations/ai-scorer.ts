import Anthropic from "@anthropic-ai/sdk";
import { type AutoScoreResult } from "./auto-scorer";
import { trackApiUsage } from "./billing-tracker";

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

function buildScoringPrompt(features: AIScoreRequest[]): string {
  const targetUrl = features[0]?.targetUrl || 'the target website';
  const featureList = features.map((f, i) => `
Feature ${i + 1}:
- ID: ${f.featureId}
- Name: ${f.featureName}
- Sector: ${f.sector}
- Description: ${f.description}
- Max Score: ${f.maxScore}
${f.scoringGuidelines ? `- Scoring Guidelines: ${f.scoringGuidelines}` : ""}
${f.existingEvidence ? `- Existing Evidence: ${f.existingEvidence}` : ""}
${f.htmlContent ? `- Page HTML (truncated): ${f.htmlContent.substring(0, 3000)}` : ""}
${f.crawlEvidence ? `- Crawl/Detection Evidence: ${f.crawlEvidence}` : ""}
`).join("\n---\n");

  return `You are an expert e-commerce auditor acting as an advanced browser extension, conducting a deep technical audit of ${targetUrl}.

AUDIT TARGET: ${targetUrl}

YOUR ROLE: Analyze this e-commerce website as if you are a Chrome DevTools extension with access to the page DOM, network requests, scripts, stylesheets, and all page elements. Use your deep knowledge of:
- Shopify themes, apps, and Liquid templates
- Common e-commerce platforms and their tech stacks
- Third-party integrations (Klarna, Afterpay, Yotpo, Klaviyo, Judge.me, etc.)
- JavaScript libraries, tracking pixels, and analytics implementations
- Accessibility standards (WCAG 2.1), SEO best practices, Core Web Vitals
- E-commerce UX patterns, conversion optimization, and industry benchmarks

For each feature below, provide a thorough analysis. Respond with a JSON array where each element has:
- featureId: string (the feature ID exactly as given)
- score: number (0 to maxScore, integer only)
- confidence: "high" | "medium" | "low"
- evidence: string (3-5 sentences of detailed factual evidence. Name specific apps, scripts, HTML elements, CSS classes, meta tags, or implementations found. Example: "Found Klarna on-site messaging widget loaded via klarna-placement script tag. The checkout page includes express payment buttons for Shop Pay, Apple Pay, and Google Pay via Shopify's dynamic checkout buttons.")
- reasoning: string (2-3 sentences explaining the score. Reference specific industry standards, best practices, or benchmarks. Example: "Score of 3 because BNPL is present via Klarna but lacks Afterpay/Zip integration which is standard for AU/NZ markets.")
- recommendation: string (1-3 actionable sentences. Be specific about WHAT to implement and HOW. Example: "Install Afterpay Shopify app and enable it as a payment method. Add BNPL messaging widgets on product pages showing installment amounts. Consider adding PayPal Pay in 4 for US customers.")

SCORING RUBRIC:
- 0: Feature completely absent — no evidence of implementation whatsoever
- 1: Minimal/broken implementation — present in code but non-functional or severely lacking
- 2: Basic implementation with significant gaps — works but missing key components
- 3: Good implementation — meets industry standards with room for improvement
- 4: Excellent implementation — best-in-class, exceeds industry standards

CRITICAL — URL CONTEXT AWARENESS:
Different features require checking different pages, NOT just the homepage:
- Checkout features (CHK-*): Check /checkout page — Contact, Delivery, Shipping, Payment all on one page for Shopify
- Cart features (CRT-*): Check /cart page — cart drawer, mini cart, cart page
- Delivery features (DEL-*): Check /checkout shipping step — delivery options, shipping methods, pickup
- Payment features (PAY-*): Check /checkout payment step — payment gateways, BNPL, express pay
- Thank You features (TYP-*): Check /thank-you or order confirmation page
- Product features (PRD-*): Check /products/* pages
- Collection features (COL-*): Check /collections/* pages
DO NOT use homepage evidence for features that belong to other pages. If you only have homepage HTML, state that the feature requires checking the actual checkout/cart/product page and score based on Shopify platform defaults and installed apps.

ANALYSIS APPROACH:
1. For each feature, first determine WHICH PAGE should be checked based on the feature's sector and ID prefix
2. If evidence is from the wrong page (e.g., homepage HTML for a checkout feature), note this and score based on platform knowledge
3. If evidence is available from the correct page, evaluate implementation quality and completeness
4. Always provide specific, actionable recommendations even for well-scoring features
5. Reference specific Shopify apps, tools, or implementations by name when relevant

Features to analyze:
${featureList}

Respond ONLY with a valid JSON array. No markdown, no code fences, no explanation outside JSON.`;
}

async function scoreWithClaude(
  features: AIScoreRequest[],
  auditId?: number
): Promise<AIBatchResult> {
  const startTime = Date.now();
  const prompt = buildScoringPrompt(features);

  try {
    const targetUrl = features[0]?.targetUrl || '';
    const systemPrompt = targetUrl
      ? `You are eComBlueprint AI — a Chrome extension-style e-commerce auditor. You have been installed on ${targetUrl} and have full access to analyze the DOM, network requests, scripts, stylesheets, cookies, localStorage, and all page elements. You analyze Shopify stores with the precision of a browser DevTools expert. Always be specific and reference actual technologies, apps, and implementations by name.`
      : `You are eComBlueprint AI — an expert e-commerce auditor specializing in Shopify store analysis. You evaluate implementations with the precision of a browser DevTools expert. Always be specific and reference actual technologies, apps, and implementations by name.`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 4096,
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
  const systemMsg = `You are an e-commerce website auditor. You are analyzing ${targetUrl}. You can browse this URL and inspect its pages, HTML structure, scripts, and technologies. Analyze each feature with specific evidence from the website. Reference actual apps, scripts, and implementations by name. Be thorough and specific in your evidence and recommendations.`;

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
        max_tokens: 4096,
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

  const allResults: AIScoreResponse[] = [];
  let totalTokens = 0;
  let totalCost = 0;
  let totalDuration = 0;

  const BATCH_SIZE = 15;

  for (let i = 0; i < claudeFeatures.length; i += BATCH_SIZE) {
    const batch = claudeFeatures.slice(i, i + BATCH_SIZE);
    const result = await scoreWithClaude(batch, auditId);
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
  return aiResults.map(r => ({
    featureId: r.featureId,
    score: r.score,
    maxScore: r.maxScore,
    confidence: r.confidence,
    source: (r.provider === "minimax" ? "ai_minimax" : "ai_claude") as any,
    evidence: `[AI/${r.provider}] ${r.evidence}`,
    rawData: { reasoning: r.reasoning, recommendation: r.recommendation, provider: r.provider, tokensUsed: r.tokensUsed },
    autoScored: true,
  }));
}
