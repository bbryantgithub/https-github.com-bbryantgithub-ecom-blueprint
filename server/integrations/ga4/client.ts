import { BetaAnalyticsDataClient } from "@google-analytics/data";
import { OAuth2Client } from "google-auth-library";

export async function getGA4ClientWithOAuth(accessToken: string): Promise<BetaAnalyticsDataClient> {
  const oauth2Client = new OAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
  });
  
  return new BetaAnalyticsDataClient({ 
    authClient: oauth2Client as any,
  });
}
