import { db } from "../db";
import { apiUsageLogs } from "@shared/schema";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";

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
