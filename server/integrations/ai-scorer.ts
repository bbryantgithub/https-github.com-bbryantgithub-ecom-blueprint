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

  return `You are a senior e-commerce auditor conducting a comprehensive audit of ${targetUrl}. Analyze each feature thoroughly as if you were reviewing the site directly in a browser.

For each feature, respond with a JSON array. Each element must have:
- featureId: string (the feature ID)
- score: number (0 to maxScore)
- confidence: "high" | "medium" | "low"
- evidence: string (detailed factual evidence, 2-4 sentences. Mention specific elements, technologies, apps, or implementations you found. If HTML is provided, reference specific tags, classes, or content found.)
- reasoning: string (explain WHY this score was given with specific justification. Reference best practices and industry standards.)
- recommendation: string (actionable suggestion for improvement, even for high-scoring features. Be specific about what to implement and how.)

Score meaning:
- 0: Feature completely absent or critically broken — no implementation found
- 1: Feature present but very poorly implemented — major issues that hurt user experience
- 2: Feature present with significant gaps — functional but missing key elements
- 3: Feature well implemented with minor improvements possible — meets industry standards
- 4: Feature excellently implemented, best practice — exceptional implementation

When analyzing HTML content:
- Look for specific elements, CSS classes, JavaScript libraries, and third-party scripts
- Identify Shopify apps, plugins, and integrations by their script tags, CSS, and DOM structure
- Check for proper semantic HTML, accessibility attributes, and structured data
- Evaluate implementation quality, not just presence

When evidence is limited:
- Use your knowledge of common e-commerce platforms (especially Shopify) to infer likely implementation
- If a feature code suggests a specific capability (e.g., CHK-005 = Express Checkout), analyze whether the available evidence supports its presence
- Give "low" confidence when evidence is insufficient, but still provide your best assessment

Features to score:
${featureList}

Respond ONLY with a valid JSON array. No markdown, no explanation outside JSON.`;
}

async function scoreWithClaude(
  features: AIScoreRequest[],
  auditId?: number
): Promise<AIBatchResult> {
  const startTime = Date.now();
  const prompt = buildScoringPrompt(features);

  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 4096,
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

  const prompt = buildScoringPrompt(features);

  try {
    const response = await fetch("https://api.minimax.io/v1/text/chatcompletion_v2", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "MiniMax-Text-01",
        messages: [{ role: "user", content: prompt }],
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
