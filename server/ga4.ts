import { BetaAnalyticsDataClient } from "@google-analytics/data";
import { getActiveOAuthEmail, getValidOAuthToken } from "./oauth";
import { getGA4ClientWithOAuth } from "./integrations/ga4/client";
import {
  getClientAnalytics,
  getProvinceAnalytics,
  getDeviceAnalytics,
  getProductAnalytics,
  getTopPages,
  getConversionFunnel,
  type CountryFilter,
  type ClientAnalytics,
  type ProvinceMetrics,
  type DeviceMetrics,
  type ProductMetrics,
} from "./integrations/ga4/analytics";

export type {
  CountryFilter,
  ClientAnalytics,
  ProvinceMetrics,
  DeviceMetrics,
  ProductMetrics,
};

export {
  getClientAnalytics,
  getProvinceAnalytics,
  getDeviceAnalytics,
  getProductAnalytics,
  getTopPages,
  getConversionFunnel,
};

export async function getGA4Client(): Promise<BetaAnalyticsDataClient | null> {
  try {
    const email = await getActiveOAuthEmail();
    
    if (email) {
      const accessToken = await getValidOAuthToken(email);
      
      if (accessToken) {
        console.log(`Using OAuth token for GA4 (${email})`);
        return await getGA4ClientWithOAuth(accessToken);
      }
    }
  } catch (error) {
    console.error('Error using OAuth token for GA4:', error);
  }
  
  console.warn('No OAuth token available for GA4 - connect Google account via Settings');
  return null;
}

export async function getGA4ClientForProperty(
  propertyId: string,
  connectedEmail: string
): Promise<BetaAnalyticsDataClient | null> {
  const accessToken = await getValidOAuthToken(connectedEmail);
  if (accessToken) {
    return await getGA4ClientWithOAuth(accessToken);
  }
  
  console.error(`No valid OAuth token for ${connectedEmail}`);
  return null;
}

export async function verifyGA4Connection(
  propertyId: string,
  connectedEmail: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const client = await getGA4ClientForProperty(propertyId, connectedEmail);
    
    if (!client) {
      return { success: false, error: 'GA4 client not available - OAuth token may be expired' };
    }

    const [response] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [{ startDate: '1daysAgo', endDate: 'today' }],
      metrics: [{ name: 'sessions' }],
    });
    
    if (response.rows !== undefined || response.rowCount !== undefined) {
      return { success: true };
    }
    
    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export interface GA4ReportData {
  sessions: number;
  users: number;
  newUsers: number;
  bounceRate: number;
  avgSessionDuration: number;
  pageviews: number;
  transactions: number;
  revenue: number;
  conversionRate: number;
}

export async function runReportWithClient(
  client: BetaAnalyticsDataClient,
  propertyId: string,
  startDate: string = '30daysAgo',
  endDate: string = 'today',
  country: CountryFilter = 'global'
): Promise<GA4ReportData> {
  const dimensionFilter = country === 'sa' ? {
    filter: {
      fieldName: 'country',
      stringFilter: { value: 'South Africa' }
    }
  } : undefined;

  const [response] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    metrics: [
      { name: 'sessions' },
      { name: 'totalUsers' },
      { name: 'newUsers' },
      { name: 'bounceRate' },
      { name: 'averageSessionDuration' },
      { name: 'screenPageViews' },
      { name: 'transactions' },
      { name: 'totalRevenue' },
    ],
    dimensionFilter
  });

  const row = response.rows?.[0];
  
  if (!row) {
    return {
      sessions: 0,
      users: 0,
      newUsers: 0,
      bounceRate: 0,
      avgSessionDuration: 0,
      pageviews: 0,
      transactions: 0,
      revenue: 0,
      conversionRate: 0,
    };
  }

  const metricValues = row.metricValues || [];
  const sessions = parseInt(metricValues[0]?.value || '0');
  const transactions = parseInt(metricValues[6]?.value || '0');

  return {
    sessions,
    users: parseInt(metricValues[1]?.value || '0'),
    newUsers: parseInt(metricValues[2]?.value || '0'),
    bounceRate: parseFloat(metricValues[3]?.value || '0'),
    avgSessionDuration: parseFloat(metricValues[4]?.value || '0'),
    pageviews: parseInt(metricValues[5]?.value || '0'),
    transactions,
    revenue: parseFloat(metricValues[7]?.value || '0'),
    conversionRate: sessions > 0 ? (transactions / sessions) * 100 : 0,
  };
}

