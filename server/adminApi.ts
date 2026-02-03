import { google } from "googleapis";
import { getValidOAuthToken } from "./oauth";

export interface GA4Property {
  propertyId: string;
  displayName: string;
  accountName: string;
}

export async function discoverGA4Properties(email: string): Promise<GA4Property[]> {
  const accessToken = await getValidOAuthToken(email);
  
  if (!accessToken) {
    console.error("No valid OAuth token found for property discovery");
    return [];
  }

  try {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });

    const analyticsAdmin = google.analyticsadmin({ version: 'v1beta', auth: oauth2Client });
    
    const accountsResponse = await analyticsAdmin.accounts.list();
    const accounts = accountsResponse.data.accounts || [];
    const allProperties: GA4Property[] = [];

    for (const account of accounts) {
      const accountName = account.name || '';
      const accountDisplayName = account.displayName || 'Unknown Account';
      
      try {
        const propertiesResponse = await analyticsAdmin.properties.list({
          filter: `parent:${accountName}`,
        });

        const properties = propertiesResponse.data.properties || [];
        
        for (const property of properties) {
          const propertyId = property.name?.replace('properties/', '') || '';
          
          allProperties.push({
            propertyId,
            displayName: property.displayName || 'Unknown Property',
            accountName: accountDisplayName,
          });
        }
      } catch (propError) {
        console.error(`Error fetching properties for account ${accountName}:`, propError);
      }
    }

    console.log(`Discovered ${allProperties.length} GA4 properties for ${email}`);
    return allProperties;
  } catch (error) {
    console.error("Error discovering GA4 properties:", error);
    return [];
  }
}
