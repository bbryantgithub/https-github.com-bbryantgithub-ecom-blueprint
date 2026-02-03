import { BetaAnalyticsDataClient } from "@google-analytics/data";

export type CountryFilter = 'sa' | 'global';

export interface ClientAnalytics {
  totalUsers: number;
  totalSessions: number;
  conversions: number;
  revenue: number;
  channelBreakdown: ChannelMetrics[];
}

export interface ChannelMetrics {
  channel: string;
  users: number;
  sessions: number;
  conversions: number;
  revenue: number;
}

export interface ProvinceMetrics {
  province: string;
  revenue: number;
  orders: number;
}

export interface DeviceMetrics {
  device: string;
  users: number;
  sessions: number;
  conversions: number;
  revenue: number;
}

export interface ProductMetrics {
  name: string;
  category: string;
  revenue: number;
  quantity: number;
}

function buildDimensionFilter(country: CountryFilter) {
  if (country === 'sa') {
    return {
      filter: {
        fieldName: 'country',
        stringFilter: { value: 'South Africa' }
      }
    };
  }
  return undefined;
}

export async function getClientAnalytics(
  client: BetaAnalyticsDataClient,
  propertyId: string,
  startDate: string = 'today',
  endDate: string = 'today',
  country: CountryFilter = 'sa'
): Promise<ClientAnalytics> {
  const dimensionFilter = buildDimensionFilter(country);
  
  const [overallResponse] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    metrics: [
      { name: 'totalUsers' },
      { name: 'sessions' },
      { name: 'transactions' },
      { name: 'totalRevenue' },
    ],
    dimensionFilter
  });

  const [channelResponse] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    dimensions: [{ name: 'sessionDefaultChannelGrouping' }],
    metrics: [
      { name: 'totalUsers' },
      { name: 'sessions' },
      { name: 'transactions' },
      { name: 'totalRevenue' },
    ],
    dimensionFilter
  });

  const row = overallResponse.rows?.[0];
  const totalUsers = parseInt(row?.metricValues?.[0]?.value || '0');
  const totalSessions = parseInt(row?.metricValues?.[1]?.value || '0');
  const conversions = parseInt(row?.metricValues?.[2]?.value || '0');
  const revenue = parseFloat(row?.metricValues?.[3]?.value || '0');

  const channelBreakdown: ChannelMetrics[] = [];
  channelResponse.rows?.forEach(row => {
    channelBreakdown.push({
      channel: row.dimensionValues?.[0]?.value || 'Unknown',
      users: parseInt(row.metricValues?.[0]?.value || '0'),
      sessions: parseInt(row.metricValues?.[1]?.value || '0'),
      conversions: parseInt(row.metricValues?.[2]?.value || '0'),
      revenue: parseFloat(row.metricValues?.[3]?.value || '0'),
    });
  });

  return {
    totalUsers,
    totalSessions,
    conversions,
    revenue,
    channelBreakdown,
  };
}

export async function getProvinceAnalytics(
  client: BetaAnalyticsDataClient,
  propertyId: string,
  startDate: string,
  endDate: string,
  country: CountryFilter = 'sa'
): Promise<ProvinceMetrics[]> {
  const dimensionFilter = buildDimensionFilter(country);
  
  const [response] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    dimensions: [{ name: 'region' }],
    metrics: [
      { name: 'totalRevenue' },
      { name: 'transactions' },
    ],
    dimensionFilter
  });

  return response.rows?.map(row => ({
    province: row.dimensionValues?.[0]?.value || 'Unknown',
    revenue: parseFloat(row.metricValues?.[0]?.value || '0'),
    orders: parseInt(row.metricValues?.[1]?.value || '0'),
  })) || [];
}

export async function getDeviceAnalytics(
  client: BetaAnalyticsDataClient,
  propertyId: string,
  startDate: string,
  endDate: string,
  country: CountryFilter = 'sa'
): Promise<DeviceMetrics[]> {
  const dimensionFilter = buildDimensionFilter(country);
  
  const [response] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    dimensions: [{ name: 'deviceCategory' }],
    metrics: [
      { name: 'totalUsers' },
      { name: 'sessions' },
      { name: 'transactions' },
      { name: 'totalRevenue' },
    ],
    dimensionFilter
  });

  return response.rows?.map(row => ({
    device: row.dimensionValues?.[0]?.value || 'Unknown',
    users: parseInt(row.metricValues?.[0]?.value || '0'),
    sessions: parseInt(row.metricValues?.[1]?.value || '0'),
    conversions: parseInt(row.metricValues?.[2]?.value || '0'),
    revenue: parseFloat(row.metricValues?.[3]?.value || '0'),
  })) || [];
}

export async function getProductAnalytics(
  client: BetaAnalyticsDataClient,
  propertyId: string,
  startDate: string,
  endDate: string,
  limit: number = 10,
  country: CountryFilter = 'sa'
): Promise<ProductMetrics[]> {
  const dimensionFilter = buildDimensionFilter(country);
  
  const [response] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    dimensions: [
      { name: 'itemName' },
      { name: 'itemCategory' },
    ],
    metrics: [
      { name: 'itemRevenue' },
      { name: 'itemsPurchased' },
    ],
    dimensionFilter,
    limit
  });

  return response.rows?.map(row => ({
    name: row.dimensionValues?.[0]?.value || 'Unknown',
    category: row.dimensionValues?.[1]?.value || 'Uncategorized',
    revenue: parseFloat(row.metricValues?.[0]?.value || '0'),
    quantity: parseInt(row.metricValues?.[1]?.value || '0'),
  })) || [];
}

export async function getTopPages(
  client: BetaAnalyticsDataClient,
  propertyId: string,
  startDate: string = '30daysAgo',
  endDate: string = 'today',
  limit: number = 10,
  country: CountryFilter = 'global'
): Promise<{ path: string; pageviews: number; avgTimeOnPage: number }[]> {
  const dimensionFilter = buildDimensionFilter(country);
  
  const [response] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    dimensions: [{ name: 'pagePath' }],
    metrics: [
      { name: 'screenPageViews' },
      { name: 'averageSessionDuration' },
    ],
    dimensionFilter,
    limit,
    orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
  });

  return response.rows?.map(row => ({
    path: row.dimensionValues?.[0]?.value || '',
    pageviews: parseInt(row.metricValues?.[0]?.value || '0'),
    avgTimeOnPage: parseFloat(row.metricValues?.[1]?.value || '0'),
  })) || [];
}

export async function getConversionFunnel(
  client: BetaAnalyticsDataClient,
  propertyId: string,
  startDate: string = '30daysAgo',
  endDate: string = 'today',
  country: CountryFilter = 'global'
): Promise<{ step: string; users: number; dropoffRate: number }[]> {
  const dimensionFilter = buildDimensionFilter(country);
  
  const funnelSteps = [
    { name: 'page_view', displayName: 'Page View' },
    { name: 'view_item', displayName: 'Product View' },
    { name: 'add_to_cart', displayName: 'Add to Cart' },
    { name: 'begin_checkout', displayName: 'Begin Checkout' },
    { name: 'purchase', displayName: 'Purchase' },
  ];
  
  const funnel: { step: string; users: number; dropoffRate: number }[] = [];
  let previousUsers = 0;
  
  for (const step of funnelSteps) {
    try {
      const [response] = await client.runReport({
        property: `properties/${propertyId}`,
        dateRanges: [{ startDate, endDate }],
        dimensions: [{ name: 'eventName' }],
        metrics: [{ name: 'totalUsers' }],
        dimensionFilter: {
          andGroup: {
            expressions: [
              ...(dimensionFilter ? [dimensionFilter] : []),
              {
                filter: {
                  fieldName: 'eventName',
                  stringFilter: { matchType: 'EXACT' as const, value: step.name },
                },
              },
            ],
          },
        },
      });
      
      const users = parseInt(response.rows?.[0]?.metricValues?.[0]?.value || '0');
      const dropoffRate = previousUsers > 0 ? ((previousUsers - users) / previousUsers) * 100 : 0;
      
      funnel.push({
        step: step.displayName,
        users,
        dropoffRate,
      });
      
      previousUsers = users;
    } catch {
      funnel.push({
        step: step.displayName,
        users: 0,
        dropoffRate: 0,
      });
    }
  }
  
  return funnel;
}
