import Anthropic from "@anthropic-ai/sdk";
import { db } from "../db";
import { auditFindings, sectorAgentInsights, auditInsightReports, masterSectors } from "@shared/schema";
import type { SectorInsight, CrossSectorLink, PriorityAction } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { trackApiUsage } from "./billing-tracker";
import { selectProvider } from "./ai-scorer";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

interface SectorData {
  sectorName: string;
  sectorScore: number;
  totalFeatures: number;
  passedFeatures: number;
  failedFeatures: number;
  findings: Array<{
    featureId: string;
    featureName: string;
    passed: number;
    score: number;
    maxScore: number;
    details: string | null;
    evidence: string | null;
    recommendation: string | null;
    impact: string | null;
  }>;
}

interface SectorAgentOutput {
  strengths: string[];
  weaknesses: string[];
  aovInsights: SectorInsight[];
  croInsights: SectorInsight[];
  revenueInsights: SectorInsight[];
  trafficInsights: SectorInsight[];
  crossSectorLinks: CrossSectorLink[];
  executiveSummary: string;
  priorityActions: PriorityAction[];
}

function buildSectorContextSummary(allSectors: SectorData[]): string {
  return allSectors.map(s => {
    const passRate = s.totalFeatures > 0 ? Math.round((s.passedFeatures / s.totalFeatures) * 100) : 0;
    const topIssues = s.findings
      .filter(f => f.passed === 0)
      .slice(0, 5)
      .map(f => `- ${f.featureName}: ${f.details || 'Failed'}`)
      .join('\n');
    return `[${s.sectorName}] Score: ${s.sectorScore}% | ${s.passedFeatures}/${s.totalFeatures} passed (${passRate}%)
Key issues:\n${topIssues || '- No major issues'}`;
  }).join('\n\n');
}

function buildSectorAnalysisPrompt(
  sector: SectorData,
  allSectorsContext: string,
  targetUrl: string
): string {
  const failedFeatures = sector.findings
    .filter(f => f.passed === 0)
    .map(f => `- ${f.featureName} (score: ${f.score}/${f.maxScore}, impact: ${f.impact})\n  Details: ${f.details || 'N/A'}\n  Evidence: ${f.evidence || 'N/A'}\n  Recommendation: ${f.recommendation || 'N/A'}`)
    .join('\n');

  const passedFeatures = sector.findings
    .filter(f => f.passed === 1)
    .map(f => `- ${f.featureName} (score: ${f.score}/${f.maxScore})`)
    .join('\n');

  return `You are an expert e-commerce AI agent specializing in "${sector.sectorName}". You are one of 32 sector agents analyzing an e-commerce audit for ${targetUrl}.

YOUR SECTOR: ${sector.sectorName}
Sector Score: ${sector.sectorScore}%
Features: ${sector.passedFeatures}/${sector.totalFeatures} passed

FAILED FEATURES IN YOUR SECTOR:
${failedFeatures || 'None - all features passed'}

PASSED FEATURES IN YOUR SECTOR:
${passedFeatures || 'None'}

CROSS-SECTOR CONTEXT (other sectors' performance):
${allSectorsContext}

YOUR TASK: As the "${sector.sectorName}" agent, analyze your sector's audit data and generate actionable insights. You must think about how your sector's findings connect to other sectors and impact four key business metrics:

1. **AOV (Average Order Value)** - How can improvements in your sector increase average order value?
2. **CRO (Conversion Rate Optimization)** - How do your sector's findings affect conversion rates?
3. **Revenue** - What revenue opportunities exist from fixing your sector's issues?
4. **Traffic** - How can your sector's improvements drive more traffic?

For cross-sector links, identify specific connections between your sector and other sectors where combined improvements would create multiplied impact.

Respond with ONLY valid JSON matching this structure:
{
  "strengths": ["string - top 3-5 strengths"],
  "weaknesses": ["string - top 3-5 weaknesses"],
  "aovInsights": [{"title": "string", "description": "string", "impact": "high|medium|low", "estimatedLift": "e.g. +5-10%", "relatedFeatures": ["featureId"], "implementation": "string"}],
  "croInsights": [{"title": "string", "description": "string", "impact": "high|medium|low", "estimatedLift": "e.g. +2-5%", "relatedFeatures": ["featureId"], "implementation": "string"}],
  "revenueInsights": [{"title": "string", "description": "string", "impact": "high|medium|low", "estimatedLift": "e.g. +R50k/mo", "relatedFeatures": ["featureId"], "implementation": "string"}],
  "trafficInsights": [{"title": "string", "description": "string", "impact": "high|medium|low", "estimatedLift": "e.g. +15% organic", "relatedFeatures": ["featureId"], "implementation": "string"}],
  "crossSectorLinks": [{"targetSector": "string", "relationship": "string explaining the connection", "combinedOpportunity": "string describing the multiplied benefit", "impactArea": "aov|cro|revenue|traffic", "estimatedCombinedLift": "string"}],
  "executiveSummary": "2-3 sentence summary of this sector's health and top opportunities",
  "priorityActions": [{"rank": 1, "action": "string", "sector": "${sector.sectorName}", "impactAreas": ["aov","cro","revenue","traffic"], "effort": "low|medium|high", "expectedOutcome": "string"}]
}

Generate 2-4 insights per impact area. For cross-sector links, identify 2-5 meaningful connections. Priority actions should be ranked 1-5 by combined impact and effort.
Respond ONLY with valid JSON. No markdown, no explanation.`;
}

function buildCrossSectorSynthesisPrompt(
  sectorInsights: Array<{ sectorName: string; output: SectorAgentOutput }>,
  targetUrl: string
): string {
  const sectorSummaries = sectorInsights.map(s => {
    return `[${s.sectorName}]
Summary: ${s.output.executiveSummary}
Top AOV opportunity: ${s.output.aovInsights[0]?.title || 'None identified'}
Top CRO opportunity: ${s.output.croInsights[0]?.title || 'None identified'}
Top Revenue opportunity: ${s.output.revenueInsights[0]?.title || 'None identified'}
Top Traffic opportunity: ${s.output.trafficInsights[0]?.title || 'None identified'}
Cross-sector links: ${s.output.crossSectorLinks.map(l => `${l.targetSector}: ${l.relationship}`).join('; ')}`;
  }).join('\n\n');

  return `You are the Master AI Agent orchestrator synthesizing insights from ${sectorInsights.length} sector agents analyzing an e-commerce audit for ${targetUrl}.

SECTOR AGENT OUTPUTS:
${sectorSummaries}

YOUR TASK: Synthesize all sector agent outputs into a unified cross-sector report. Identify:
1. The highest-impact synergies where multiple sectors combine for multiplied benefit
2. The top 5 opportunities for each: AOV, CRO, Revenue, and Traffic
3. An overall health score (0-100) for the entire e-commerce operation
4. A concise executive brief (3-5 sentences) highlighting the biggest opportunities

Respond with ONLY valid JSON:
{
  "overallHealthScore": 65,
  "topAovOpportunities": [{"rank": 1, "action": "string", "sector": "string", "impactAreas": ["aov"], "effort": "low|medium|high", "expectedOutcome": "string"}],
  "topCroOpportunities": [{"rank": 1, "action": "string", "sector": "string", "impactAreas": ["cro"], "effort": "low|medium|high", "expectedOutcome": "string"}],
  "topRevenueOpportunities": [{"rank": 1, "action": "string", "sector": "string", "impactAreas": ["revenue"], "effort": "low|medium|high", "expectedOutcome": "string"}],
  "topTrafficOpportunities": [{"rank": 1, "action": "string", "sector": "string", "impactAreas": ["traffic"], "effort": "low|medium|high", "expectedOutcome": "string"}],
  "crossSectorSynergies": [{"targetSector": "string", "relationship": "string", "combinedOpportunity": "string", "impactArea": "aov|cro|revenue|traffic", "estimatedCombinedLift": "string"}],
  "executiveBrief": "string - 3-5 sentence strategic summary"
}

Provide exactly 5 items per opportunity category. For cross-sector synergies, identify 5-10 key connections.
Respond ONLY with valid JSON. No markdown.`;
}

async function callAI(
  prompt: string,
  provider: "claude" | "minimax",
  auditId: number,
  sectorName: string
): Promise<{ text: string; inputTokens: number; outputTokens: number; costUsd: number }> {
  if (provider === "minimax" && process.env.MINIMAX_API_KEY) {
    const MINIMAX_COST_PER_INPUT = 0.0004 / 1000;
    const MINIMAX_COST_PER_OUTPUT = 0.0016 / 1000;

    const response = await fetch("https://api.minimax.io/v1/text/chatcompletion_v2", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.MINIMAX_API_KEY}`,
      },
      body: JSON.stringify({
        model: "MiniMax-Text-01",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 4096,
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      throw new Error(`MiniMax API error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "{}";
    const inputTokens = data.usage?.prompt_tokens || 0;
    const outputTokens = data.usage?.completion_tokens || 0;
    const costUsd = (inputTokens * MINIMAX_COST_PER_INPUT) + (outputTokens * MINIMAX_COST_PER_OUTPUT);

    await trackApiUsage({
      integration: "minimax",
      endpoint: "sector-agent-brain",
      model: "MiniMax-Text-01",
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      costUsd,
      auditId,
      success: true,
    });

    return { text, inputTokens, outputTokens, costUsd };
  }

  const CLAUDE_COST_PER_INPUT = 0.003 / 1000;
  const CLAUDE_COST_PER_OUTPUT = 0.015 / 1000;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const textContent = response.content.find(c => c.type === "text");
  const text = textContent?.text || "{}";
  const inputTokens = response.usage.input_tokens;
  const outputTokens = response.usage.output_tokens;
  const costUsd = (inputTokens * CLAUDE_COST_PER_INPUT) + (outputTokens * CLAUDE_COST_PER_OUTPUT);

  await trackApiUsage({
    integration: "claude",
    endpoint: "sector-agent-brain",
    model: "claude-sonnet-4-5",
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    costUsd,
    auditId,
    success: true,
  });

  return { text, inputTokens, outputTokens, costUsd };
}

function parseJSON<T>(text: string, fallback: T): T {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.warn("[Agent Brain] No JSON object found in response, using fallback");
      return fallback;
    }
    const parsed = JSON.parse(jsonMatch[0]);
    if (typeof parsed !== "object" || parsed === null) {
      console.warn("[Agent Brain] Parsed value is not an object, using fallback");
      return fallback;
    }
    return parsed;
  } catch (err: any) {
    console.error("[Agent Brain] JSON parse error:", err.message, "| Text preview:", text.substring(0, 300));
    return fallback;
  }
}

function validateSectorOutput(parsed: any): SectorAgentOutput {
  return {
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.filter((s: any) => typeof s === "string") : [],
    weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.filter((s: any) => typeof s === "string") : [],
    aovInsights: validateInsightArray(parsed.aovInsights),
    croInsights: validateInsightArray(parsed.croInsights),
    revenueInsights: validateInsightArray(parsed.revenueInsights),
    trafficInsights: validateInsightArray(parsed.trafficInsights),
    crossSectorLinks: validateCrossSectorLinks(parsed.crossSectorLinks),
    executiveSummary: typeof parsed.executiveSummary === "string" ? parsed.executiveSummary : "Analysis completed.",
    priorityActions: validatePriorityActions(parsed.priorityActions),
  };
}

function validateInsightArray(arr: any): SectorInsight[] {
  if (!Array.isArray(arr)) return [];
  return arr.filter((i: any) => i && typeof i.title === "string").map((i: any) => ({
    title: i.title || "",
    description: i.description || "",
    impact: ["high", "medium", "low"].includes(i.impact) ? i.impact : "medium",
    estimatedLift: i.estimatedLift || "TBD",
    relatedFeatures: Array.isArray(i.relatedFeatures) ? i.relatedFeatures : [],
    implementation: i.implementation || "",
  }));
}

function validateCrossSectorLinks(arr: any): CrossSectorLink[] {
  if (!Array.isArray(arr)) return [];
  return arr.filter((l: any) => l && typeof l.targetSector === "string").map((l: any) => ({
    targetSector: l.targetSector || "",
    relationship: l.relationship || "",
    combinedOpportunity: l.combinedOpportunity || "",
    impactArea: ["aov", "cro", "revenue", "traffic"].includes(l.impactArea) ? l.impactArea : "revenue",
    estimatedCombinedLift: l.estimatedCombinedLift || "TBD",
  }));
}

function validatePriorityActions(arr: any): PriorityAction[] {
  if (!Array.isArray(arr)) return [];
  return arr.filter((a: any) => a && typeof a.action === "string").map((a: any, idx: number) => ({
    rank: typeof a.rank === "number" ? a.rank : idx + 1,
    action: a.action || "",
    sector: a.sector || "",
    impactAreas: Array.isArray(a.impactAreas) ? a.impactAreas.filter((ia: any) => ["aov", "cro", "revenue", "traffic"].includes(ia)) : [],
    effort: ["low", "medium", "high"].includes(a.effort) ? a.effort : "medium",
    expectedOutcome: a.expectedOutcome || "",
  }));
}

export async function gatherSectorData(auditId: number): Promise<SectorData[]> {
  const findings = await db.select({
    featureId: auditFindings.featureId,
    featureName: auditFindings.featureName,
    sector: auditFindings.sector,
    sectorId: auditFindings.sectorId,
    passed: auditFindings.passed,
    score: auditFindings.score,
    maxScore: auditFindings.maxScore,
    details: auditFindings.details,
    evidence: auditFindings.evidence,
    recommendation: auditFindings.recommendation,
    impact: auditFindings.impact,
  })
  .from(auditFindings)
  .where(eq(auditFindings.auditId, auditId));

  const sectorMap = new Map<string, SectorData>();

  for (const f of findings) {
    if (!sectorMap.has(f.sector)) {
      sectorMap.set(f.sector, {
        sectorName: f.sector,
        sectorScore: 0,
        totalFeatures: 0,
        passedFeatures: 0,
        failedFeatures: 0,
        findings: [],
      });
    }
    const sector = sectorMap.get(f.sector)!;
    sector.totalFeatures++;
    if (f.passed === 1) sector.passedFeatures++;
    else sector.failedFeatures++;
    sector.findings.push({
      featureId: f.featureId,
      featureName: f.featureName,
      passed: f.passed,
      score: f.score || 0,
      maxScore: f.maxScore || 100,
      details: f.details,
      evidence: f.evidence,
      recommendation: f.recommendation,
      impact: f.impact,
    });
  }

  const sectors = Array.from(sectorMap.values());
  for (const sector of sectors) {
    if (sector.totalFeatures > 0) {
      const totalScore = sector.findings.reduce((acc: number, f) => acc + (f.score || 0), 0);
      const totalMaxScore = sector.findings.reduce((acc: number, f) => acc + (f.maxScore || 100), 0);
      sector.sectorScore = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;
    }
  }

  return sectors;
}

export async function runSectorAgentAnalysis(
  auditId: number,
  targetUrl: string,
  sectorFilter?: string[]
): Promise<{ reportId: number; sectorsAnalyzed: number }> {
  const [report] = await db.insert(auditInsightReports).values({
    auditId,
    status: "running",
    startedAt: new Date(),
  }).returning();

  try {
    const allSectors = await gatherSectorData(auditId);

    if (allSectors.length === 0) {
      await db.update(auditInsightReports)
        .set({ status: "failed", errorMessage: "No audit findings found for this audit" })
        .where(eq(auditInsightReports.id, report.id));
      return { reportId: report.id, sectorsAnalyzed: 0 };
    }

    const sectorsToAnalyze = sectorFilter
      ? allSectors.filter(s => sectorFilter.includes(s.sectorName))
      : allSectors;

    const allSectorsContext = buildSectorContextSummary(allSectors);

    let totalTokens = 0;
    let totalCost = 0;
    const sectorResults: Array<{ sectorName: string; output: SectorAgentOutput }> = [];

    await db.delete(sectorAgentInsights)
      .where(eq(sectorAgentInsights.auditId, auditId));

    const BATCH_SIZE = 4;
    for (let i = 0; i < sectorsToAnalyze.length; i += BATCH_SIZE) {
      const batch = sectorsToAnalyze.slice(i, i + BATCH_SIZE);
      console.log(`[Agent Brain] Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(sectorsToAnalyze.length / BATCH_SIZE)}: ${batch.map(s => s.sectorName).join(', ')}`);

      const batchResults = await Promise.allSettled(
        batch.map(async (sector) => {
          const prompt = buildSectorAnalysisPrompt(sector, allSectorsContext, targetUrl);
          const provider = selectProvider(sector.sectorName);

          try {
            const aiResult = await callAI(prompt, provider, auditId, sector.sectorName);
            totalTokens += aiResult.inputTokens + aiResult.outputTokens;
            totalCost += aiResult.costUsd;

            const rawParsed = parseJSON<any>(aiResult.text, {});
            const validated = validateSectorOutput(rawParsed);

            await db.insert(sectorAgentInsights).values({
              auditId,
              sectorName: sector.sectorName,
              sectorScore: sector.sectorScore,
              totalFeatures: sector.totalFeatures,
              passedFeatures: sector.passedFeatures,
              failedFeatures: sector.failedFeatures,
              strengths: validated.strengths,
              weaknesses: validated.weaknesses,
              aovInsights: validated.aovInsights,
              croInsights: validated.croInsights,
              revenueInsights: validated.revenueInsights,
              trafficInsights: validated.trafficInsights,
              crossSectorLinks: validated.crossSectorLinks,
              executiveSummary: validated.executiveSummary,
              priorityActions: validated.priorityActions,
              aiProvider: provider,
              tokensUsed: aiResult.inputTokens + aiResult.outputTokens,
              costUsd: Math.round(aiResult.costUsd * 1_000_000).toString(),
            });

            sectorResults.push({ sectorName: sector.sectorName, output: validated });
            console.log(`[Agent Brain] ✓ ${sector.sectorName} complete`);
            return { success: true, sectorName: sector.sectorName };
          } catch (err: any) {
            console.error(`[Agent Brain] Error analyzing ${sector.sectorName}:`, err.message);
            const provider = selectProvider(sector.sectorName);
            await trackApiUsage({
              integration: provider === "claude" ? "claude" : "minimax",
              endpoint: "sector-agent-brain",
              model: provider === "claude" ? "claude-sonnet-4-5" : "MiniMax-Text-01",
              inputTokens: 0,
              outputTokens: 0,
          totalTokens: 0,
          costUsd: 0,
          auditId,
          success: false,
          errorMessage: err.message,
        });
            return { success: false, sectorName: sector.sectorName };
          }
        })
      );
      console.log(`[Agent Brain] Batch complete: ${batchResults.filter(r => r.status === 'fulfilled').length}/${batch.length} succeeded`);
    }

    console.log(`[Agent Brain] All sectors analyzed (${sectorResults.length} succeeded). Running cross-sector synthesis...`);

    if (sectorResults.length > 0) {
      const synthesisPrompt = buildCrossSectorSynthesisPrompt(sectorResults, targetUrl);
      try {
        const synthesisResult = await callAI(synthesisPrompt, "claude", auditId, "master-synthesis");
        totalTokens += synthesisResult.inputTokens + synthesisResult.outputTokens;
        totalCost += synthesisResult.costUsd;

        const synthesis = parseJSON<any>(synthesisResult.text, {});

        await db.update(auditInsightReports)
          .set({
            overallHealthScore: typeof synthesis.overallHealthScore === "number"
              ? Math.max(0, Math.min(100, synthesis.overallHealthScore)) : 50,
            topAovOpportunities: validatePriorityActions(synthesis.topAovOpportunities),
            topCroOpportunities: validatePriorityActions(synthesis.topCroOpportunities),
            topRevenueOpportunities: validatePriorityActions(synthesis.topRevenueOpportunities),
            topTrafficOpportunities: validatePriorityActions(synthesis.topTrafficOpportunities),
            crossSectorSynergies: validateCrossSectorLinks(synthesis.crossSectorSynergies),
            executiveBrief: typeof synthesis.executiveBrief === "string" ? synthesis.executiveBrief : "",
            sectorsAnalyzed: sectorResults.length,
            totalTokensUsed: totalTokens,
            totalCostUsd: Math.round(totalCost * 1_000_000).toString(),
            status: "completed",
            completedAt: new Date(),
          })
          .where(eq(auditInsightReports.id, report.id));
      } catch (err: any) {
        console.error("[Agent Brain] Synthesis error:", err.message);
        await db.update(auditInsightReports)
          .set({
            sectorsAnalyzed: sectorResults.length,
            totalTokensUsed: totalTokens,
            totalCostUsd: Math.round(totalCost * 1_000_000).toString(),
            status: "completed",
            completedAt: new Date(),
            errorMessage: `Synthesis failed: ${err.message}. Individual sector insights are still available.`,
          })
          .where(eq(auditInsightReports.id, report.id));
      }
    } else {
      await db.update(auditInsightReports)
        .set({
          status: "failed",
          errorMessage: "No sectors could be analyzed",
        })
        .where(eq(auditInsightReports.id, report.id));
    }

    console.log(`[Agent Brain] Complete. ${sectorResults.length} sectors analyzed. Total cost: $${totalCost.toFixed(4)}`);

    return { reportId: report.id, sectorsAnalyzed: sectorResults.length };
  } catch (err: any) {
    console.error("[Agent Brain] Fatal error:", err.message);
    await db.update(auditInsightReports)
      .set({ status: "failed", errorMessage: err.message })
      .where(eq(auditInsightReports.id, report.id));
    return { reportId: report.id, sectorsAnalyzed: 0 };
  }
}

export async function getSectorInsights(auditId: number) {
  const insights = await db.select()
    .from(sectorAgentInsights)
    .where(eq(sectorAgentInsights.auditId, auditId));

  const reports = await db.select()
    .from(auditInsightReports)
    .where(eq(auditInsightReports.auditId, auditId))
    .limit(1);

  const report = reports[0] || null;

  return {
    sectorInsights: insights.map(i => ({
      ...i,
      costUsd: parseInt(i.costUsd || "0") / 1_000_000,
    })),
    report: report ? {
      ...report,
      totalCostUsd: parseInt(report.totalCostUsd || "0") / 1_000_000,
    } : null,
  };
}

export async function runSingleSectorAgent(
  auditId: number,
  sectorName: string,
  targetUrl: string
): Promise<{ success: boolean }> {
  const allSectors = await gatherSectorData(auditId);
  const sector = allSectors.find(s => s.sectorName === sectorName);

  if (!sector) {
    return { success: false };
  }

  const allSectorsContext = buildSectorContextSummary(allSectors);
  const prompt = buildSectorAnalysisPrompt(sector, allSectorsContext, targetUrl);
  const provider = selectProvider(sector.sectorName);

  const aiResult = await callAI(prompt, provider, auditId, sector.sectorName);

  const rawParsed = parseJSON<any>(aiResult.text, {});
  const validated = validateSectorOutput(rawParsed);

  await db.delete(sectorAgentInsights)
    .where(and(
      eq(sectorAgentInsights.auditId, auditId),
      eq(sectorAgentInsights.sectorName, sectorName)
    ));

  await db.insert(sectorAgentInsights).values({
    auditId,
    sectorName: sector.sectorName,
    sectorScore: sector.sectorScore,
    totalFeatures: sector.totalFeatures,
    passedFeatures: sector.passedFeatures,
    failedFeatures: sector.failedFeatures,
    strengths: validated.strengths,
    weaknesses: validated.weaknesses,
    aovInsights: validated.aovInsights,
    croInsights: validated.croInsights,
    revenueInsights: validated.revenueInsights,
    trafficInsights: validated.trafficInsights,
    crossSectorLinks: validated.crossSectorLinks,
    executiveSummary: validated.executiveSummary,
    priorityActions: validated.priorityActions,
    aiProvider: provider,
    tokensUsed: aiResult.inputTokens + aiResult.outputTokens,
    costUsd: Math.round(aiResult.costUsd * 1_000_000).toString(),
  });

  return { success: true };
}
