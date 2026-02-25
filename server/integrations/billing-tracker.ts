import { db } from "../db";
import { apiUsageLogs } from "@shared/schema";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";

const BUDGET_LIMITS = {
  perAuditMaxUsd: 15.00,
  dailyMaxUsd: 50.00,
  monthlyMaxUsd: 500.00,
  perBrainReviewMaxUsd: 8.00,
  perAiScoringMaxUsd: 10.00,
};

export function getBudgetLimits() {
  return { ...BUDGET_LIMITS };
}

export interface BudgetCheck {
  allowed: boolean;
  reason?: string;
  currentSpend: number;
  limit: number;
}

export async function checkAuditBudget(auditId: number): Promise<BudgetCheck> {
  const [result] = await db.select({
    totalMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
  }).from(apiUsageLogs)
    .where(eq(apiUsageLogs.auditId, auditId));

  const currentSpend = parseInt(result?.totalMicro || "0") / 1_000_000;
  if (currentSpend >= BUDGET_LIMITS.perAuditMaxUsd) {
    return { allowed: false, reason: `Audit budget exceeded: $${currentSpend.toFixed(2)} / $${BUDGET_LIMITS.perAuditMaxUsd} limit`, currentSpend, limit: BUDGET_LIMITS.perAuditMaxUsd };
  }
  return { allowed: true, currentSpend, limit: BUDGET_LIMITS.perAuditMaxUsd };
}

export async function checkIntegrationBudget(auditId: number, integration: string): Promise<BudgetCheck> {
  const limitKey = integration === "claude_brain" ? "perBrainReviewMaxUsd" : "perAiScoringMaxUsd";
  const limit = BUDGET_LIMITS[limitKey];

  const [result] = await db.select({
    totalMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
  }).from(apiUsageLogs)
    .where(and(
      eq(apiUsageLogs.auditId, auditId),
      eq(apiUsageLogs.integration, integration)
    ));

  const currentSpend = parseInt(result?.totalMicro || "0") / 1_000_000;
  if (currentSpend >= limit) {
    return { allowed: false, reason: `${integration} budget for audit ${auditId}: $${currentSpend.toFixed(2)} / $${limit} limit`, currentSpend, limit };
  }
  return { allowed: true, currentSpend, limit };
}

export async function checkDailyBudget(): Promise<BudgetCheck> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [result] = await db.select({
    totalMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
  }).from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, todayStart));

  const currentSpend = parseInt(result?.totalMicro || "0") / 1_000_000;
  if (currentSpend >= BUDGET_LIMITS.dailyMaxUsd) {
    return { allowed: false, reason: `Daily budget exceeded: $${currentSpend.toFixed(2)} / $${BUDGET_LIMITS.dailyMaxUsd} limit`, currentSpend, limit: BUDGET_LIMITS.dailyMaxUsd };
  }
  return { allowed: true, currentSpend, limit: BUDGET_LIMITS.dailyMaxUsd };
}

export async function checkMonthlyBudget(): Promise<BudgetCheck> {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [result] = await db.select({
    totalMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
  }).from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, monthStart));

  const currentSpend = parseInt(result?.totalMicro || "0") / 1_000_000;
  if (currentSpend >= BUDGET_LIMITS.monthlyMaxUsd) {
    return { allowed: false, reason: `Monthly budget exceeded: $${currentSpend.toFixed(2)} / $${BUDGET_LIMITS.monthlyMaxUsd} limit`, currentSpend, limit: BUDGET_LIMITS.monthlyMaxUsd };
  }
  return { allowed: true, currentSpend, limit: BUDGET_LIMITS.monthlyMaxUsd };
}

export async function checkAllBudgets(auditId: number, integration?: string): Promise<BudgetCheck> {
  const daily = await checkDailyBudget();
  if (!daily.allowed) {
    console.warn(`[Budget] BLOCKED: ${daily.reason}`);
    return daily;
  }

  const monthly = await checkMonthlyBudget();
  if (!monthly.allowed) {
    console.warn(`[Budget] BLOCKED: ${monthly.reason}`);
    return monthly;
  }

  const audit = await checkAuditBudget(auditId);
  if (!audit.allowed) {
    console.warn(`[Budget] BLOCKED: ${audit.reason}`);
    return audit;
  }

  if (integration) {
    const intBudget = await checkIntegrationBudget(auditId, integration);
    if (!intBudget.allowed) {
      console.warn(`[Budget] BLOCKED: ${intBudget.reason}`);
      return intBudget;
    }
    return intBudget;
  }

  return audit;
}

export interface ApiUsageEntry {
  integration: string;
  endpoint: string;
  model?: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  auditId?: number;
  clientId?: number;
  batchSize?: number;
  success: boolean;
  errorMessage?: string;
}

export async function trackApiUsage(entry: ApiUsageEntry): Promise<void> {
  try {
    await db.insert(apiUsageLogs).values({
      integration: entry.integration,
      endpoint: entry.endpoint,
      model: entry.model || null,
      inputTokens: entry.inputTokens,
      outputTokens: entry.outputTokens,
      totalTokens: entry.totalTokens,
      costUsd: Math.round(entry.costUsd * 1_000_000).toString(),
      auditId: entry.auditId || null,
      clientId: entry.clientId || null,
      batchSize: entry.batchSize || 1,
      success: entry.success ? 1 : 0,
      errorMessage: entry.errorMessage || null,
    });
  } catch (err) {
    console.error("Failed to track API usage:", err);
  }
}

export interface UsageSummary {
  integration: string;
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  totalTokens: number;
  totalCostUsd: number;
  avgCostPerCall: number;
}

export interface UsageDashboardData {
  daily: UsageSummary[];
  weekly: UsageSummary[];
  monthly: UsageSummary[];
  byAudit: Array<{
    auditId: number;
    integration: string;
    totalCalls: number;
    totalCostUsd: number;
  }>;
  totals: {
    totalCostUsd: number;
    totalCalls: number;
    totalTokens: number;
  };
  recentLogs: Array<{
    id: number;
    integration: string;
    endpoint: string;
    model: string | null;
    totalTokens: number;
    costUsd: number;
    auditId: number | null;
    success: boolean;
    createdAt: Date;
  }>;
}

export async function getUsageDashboard(): Promise<UsageDashboardData> {
  const now = new Date();

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const weekStart = new Date(todayStart);
  weekStart.setDate(todayStart.getDate() - 7);

  const monthStart = new Date(todayStart);
  monthStart.setDate(todayStart.getDate() - 30);

  const [dailyRaw, weeklyRaw, monthlyRaw, byAuditRaw, totalsRaw, recentRaw] = await Promise.all([
    db.select({
      integration: apiUsageLogs.integration,
      totalCalls: sql<number>`count(*)::int`,
      successfulCalls: sql<number>`sum(case when ${apiUsageLogs.success} = 1 then 1 else 0 end)::int`,
      failedCalls: sql<number>`sum(case when ${apiUsageLogs.success} = 0 then 1 else 0 end)::int`,
      totalTokens: sql<number>`coalesce(sum(${apiUsageLogs.totalTokens}), 0)::int`,
      totalCostMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
    })
    .from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, todayStart))
    .groupBy(apiUsageLogs.integration),

    db.select({
      integration: apiUsageLogs.integration,
      totalCalls: sql<number>`count(*)::int`,
      successfulCalls: sql<number>`sum(case when ${apiUsageLogs.success} = 1 then 1 else 0 end)::int`,
      failedCalls: sql<number>`sum(case when ${apiUsageLogs.success} = 0 then 1 else 0 end)::int`,
      totalTokens: sql<number>`coalesce(sum(${apiUsageLogs.totalTokens}), 0)::int`,
      totalCostMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
    })
    .from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, weekStart))
    .groupBy(apiUsageLogs.integration),

    db.select({
      integration: apiUsageLogs.integration,
      totalCalls: sql<number>`count(*)::int`,
      successfulCalls: sql<number>`sum(case when ${apiUsageLogs.success} = 1 then 1 else 0 end)::int`,
      failedCalls: sql<number>`sum(case when ${apiUsageLogs.success} = 0 then 1 else 0 end)::int`,
      totalTokens: sql<number>`coalesce(sum(${apiUsageLogs.totalTokens}), 0)::int`,
      totalCostMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
    })
    .from(apiUsageLogs)
    .where(gte(apiUsageLogs.createdAt, monthStart))
    .groupBy(apiUsageLogs.integration),

    db.select({
      auditId: apiUsageLogs.auditId,
      integration: apiUsageLogs.integration,
      totalCalls: sql<number>`count(*)::int`,
      totalCostMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
    })
    .from(apiUsageLogs)
    .where(and(
      sql`${apiUsageLogs.auditId} is not null`,
      gte(apiUsageLogs.createdAt, monthStart)
    ))
    .groupBy(apiUsageLogs.auditId, apiUsageLogs.integration),

    db.select({
      totalCostMicro: sql<string>`coalesce(sum(${apiUsageLogs.costUsd}::bigint), 0)::text`,
      totalCalls: sql<number>`count(*)::int`,
      totalTokens: sql<number>`coalesce(sum(${apiUsageLogs.totalTokens}), 0)::int`,
    })
    .from(apiUsageLogs),

    db.select({
      id: apiUsageLogs.id,
      integration: apiUsageLogs.integration,
      endpoint: apiUsageLogs.endpoint,
      model: apiUsageLogs.model,
      totalTokens: apiUsageLogs.totalTokens,
      costUsd: apiUsageLogs.costUsd,
      auditId: apiUsageLogs.auditId,
      success: apiUsageLogs.success,
      createdAt: apiUsageLogs.createdAt,
    })
    .from(apiUsageLogs)
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(50),
  ]);

  function toSummaries(raw: any[]): UsageSummary[] {
    return raw.map(r => ({
      integration: r.integration,
      totalCalls: r.totalCalls || 0,
      successfulCalls: r.successfulCalls || 0,
      failedCalls: r.failedCalls || 0,
      totalTokens: r.totalTokens || 0,
      totalCostUsd: parseInt(r.totalCostMicro || "0") / 1_000_000,
      avgCostPerCall: r.totalCalls > 0 ? (parseInt(r.totalCostMicro || "0") / 1_000_000) / r.totalCalls : 0,
    }));
  }

  const totals = totalsRaw[0] || { totalCostMicro: "0", totalCalls: 0, totalTokens: 0 };

  return {
    daily: toSummaries(dailyRaw),
    weekly: toSummaries(weeklyRaw),
    monthly: toSummaries(monthlyRaw),
    byAudit: byAuditRaw.map(r => ({
      auditId: r.auditId!,
      integration: r.integration,
      totalCalls: r.totalCalls || 0,
      totalCostUsd: parseInt(r.totalCostMicro || "0") / 1_000_000,
    })),
    totals: {
      totalCostUsd: parseInt(totals.totalCostMicro || "0") / 1_000_000,
      totalCalls: totals.totalCalls || 0,
      totalTokens: totals.totalTokens || 0,
    },
    recentLogs: recentRaw.map(r => ({
      id: r.id,
      integration: r.integration,
      endpoint: r.endpoint,
      model: r.model,
      totalTokens: r.totalTokens,
      costUsd: parseInt(r.costUsd || "0") / 1_000_000,
      auditId: r.auditId,
      success: r.success === 1,
      createdAt: r.createdAt,
    })),
  };
}

export async function trackLighthouseUsage(auditId?: number, success: boolean = true): Promise<void> {
  await trackApiUsage({
    integration: "lighthouse",
    endpoint: "pagespeed/v5/runPagespeed",
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    costUsd: 0,
    auditId,
    success,
  });
}

export async function trackBuiltWithUsage(auditId?: number, success: boolean = true): Promise<void> {
  await trackApiUsage({
    integration: "builtwith",
    endpoint: "v21/api.json",
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    costUsd: 0.005,
    auditId,
    success,
  });
}

export async function trackShopifyUsage(endpoint: string, auditId?: number, success: boolean = true): Promise<void> {
  await trackApiUsage({
    integration: "shopify",
    endpoint,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    costUsd: 0,
    auditId,
    success,
  });
}

export async function trackGA4Usage(auditId?: number, success: boolean = true): Promise<void> {
  await trackApiUsage({
    integration: "ga4",
    endpoint: "runReport",
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    costUsd: 0,
    auditId,
    success,
  });
}

export async function trackCrawlerUsage(auditId?: number, pagesCount: number = 1, success: boolean = true): Promise<void> {
  await trackApiUsage({
    integration: "frontend_crawler",
    endpoint: "crawlSite",
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    costUsd: 0,
    auditId,
    batchSize: pagesCount,
    success,
  });
}
