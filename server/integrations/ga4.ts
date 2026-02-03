interface GA4Credentials {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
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

export interface GA4TopPages {
  path: string;
  pageviews: number;
  avgTimeOnPage: number;
}

export interface GA4ConversionFunnel {
  step: string;
  users: number;
  dropoffRate: number;
}

async function getAccessToken(credentials: GA4Credentials): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claims = Buffer.from(JSON.stringify({
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/analytics.readonly',
    aud: credentials.token_uri,
    iat: now,
    exp: now + 3600,
  })).toString('base64url');
  
  const crypto = await import('crypto');
  const signInput = `${header}.${claims}`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(signInput);
  const signature = sign.sign(credentials.private_key, 'base64url');
  
  const jwt = `${header}.${claims}.${signature}`;
  
  const response = await fetch(credentials.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to get access token: ${response.status}`);
  }
  
  const data = await response.json();
  return data.access_token;
}

export async function runReport(
  propertyId: string,
  credentials: GA4Credentials,
  startDate: string = '30daysAgo',
  endDate: string = 'today'
): Promise<GA4ReportData> {
  const accessToken = await getAccessToken(credentials);
  
  const requestBody = {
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
      { name: 'sessionConversionRate' },
    ],
  };
  
  const response = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    }
  );
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`GA4 API error: ${response.status} - ${error}`);
  }
  
  const data = await response.json();
  const row = data.rows?.[0];
  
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
  
  return {
    sessions: parseInt(metricValues[0]?.value || '0'),
    users: parseInt(metricValues[1]?.value || '0'),
    newUsers: parseInt(metricValues[2]?.value || '0'),
    bounceRate: parseFloat(metricValues[3]?.value || '0'),
    avgSessionDuration: parseFloat(metricValues[4]?.value || '0'),
    pageviews: parseInt(metricValues[5]?.value || '0'),
    transactions: parseInt(metricValues[6]?.value || '0'),
    revenue: parseFloat(metricValues[7]?.value || '0'),
    conversionRate: parseFloat(metricValues[8]?.value || '0'),
  };
}

export async function getTopPages(
  propertyId: string,
  credentials: GA4Credentials,
  limit: number = 10
): Promise<GA4TopPages[]> {
  const accessToken = await getAccessToken(credentials);
  
  const requestBody = {
    dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'pagePath' }],
    metrics: [
      { name: 'screenPageViews' },
      { name: 'averageSessionDuration' },
    ],
    limit,
    orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
  };
  
  const response = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    }
  );
  
  if (!response.ok) {
    return [];
  }
  
  const data = await response.json();
  
  return (data.rows || []).map((row: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }) => ({
    path: row.dimensionValues?.[0]?.value || '',
    pageviews: parseInt(row.metricValues?.[0]?.value || '0'),
    avgTimeOnPage: parseFloat(row.metricValues?.[1]?.value || '0'),
  }));
}

export async function getConversionFunnel(
  propertyId: string,
  credentials: GA4Credentials
): Promise<GA4ConversionFunnel[]> {
  const accessToken = await getAccessToken(credentials);
  
  const funnelSteps = [
    { name: 'page_view', displayName: 'Page View' },
    { name: 'view_item', displayName: 'Product View' },
    { name: 'add_to_cart', displayName: 'Add to Cart' },
    { name: 'begin_checkout', displayName: 'Begin Checkout' },
    { name: 'purchase', displayName: 'Purchase' },
  ];
  
  const funnel: GA4ConversionFunnel[] = [];
  let previousUsers = 0;
  
  for (const step of funnelSteps) {
    const requestBody = {
      dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
      dimensions: [{ name: 'eventName' }],
      metrics: [{ name: 'totalUsers' }],
      dimensionFilter: {
        filter: {
          fieldName: 'eventName',
          stringFilter: { matchType: 'EXACT', value: step.name },
        },
      },
    };
    
    try {
      const response = await fetch(
        `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        const users = parseInt(data.rows?.[0]?.metricValues?.[0]?.value || '0');
        const dropoffRate = previousUsers > 0 ? ((previousUsers - users) / previousUsers) * 100 : 0;
        
        funnel.push({
          step: step.displayName,
          users,
          dropoffRate,
        });
        
        previousUsers = users;
      }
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

export async function verifyConnection(
  propertyId: string,
  credentials: GA4Credentials
): Promise<{ success: boolean; error?: string }> {
  try {
    const accessToken = await getAccessToken(credentials);
    
    const response = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate: '1daysAgo', endDate: 'today' }],
          metrics: [{ name: 'sessions' }],
        }),
      }
    );
    
    if (!response.ok) {
      const error = await response.text();
      return { success: false, error: `API error: ${error}` };
    }
    
    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export function parseServiceAccountKey(jsonString: string): GA4Credentials | null {
  try {
    const parsed = JSON.parse(jsonString);
    
    if (!parsed.client_email || !parsed.private_key || !parsed.project_id) {
      return null;
    }
    
    return parsed as GA4Credentials;
  } catch {
    return null;
  }
}
