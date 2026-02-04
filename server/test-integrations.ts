import { db } from "./db";
import { clientShopifyStores, clientGa4Properties, googleOAuthTokens } from "@shared/schema";
import { eq } from "drizzle-orm";

const JEEP_CLIENT_ID = 3;

async function testShopifyIntegration() {
  console.log("\n=== TESTING SHOPIFY INTEGRATION FOR JEEP ===\n");

  try {
    const [store] = await db.select().from(clientShopifyStores).where(eq(clientShopifyStores.clientId, JEEP_CLIENT_ID));
    
    if (!store) {
      console.error("No Shopify store found for Jeep client");
      return false;
    }

    console.log("Store found:", store.shopName, store.shopDomain);
    console.log("Connected:", store.isConnected);
    console.log("Access Token exists:", !!store.accessToken);

    if (!store.accessToken || !store.shopDomain) {
      console.error("Missing access token or domain");
      return false;
    }

    const shopifyUrl = `https://${store.shopDomain}/admin/api/2024-01/shop.json`;
    console.log("\nFetching shop info from:", shopifyUrl);

    const response = await fetch(shopifyUrl, {
      headers: {
        "X-Shopify-Access-Token": store.accessToken,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("Shopify API error:", response.status, text);
      return false;
    }

    const data = await response.json();
    console.log("\nShopify Shop Data:");
    console.log("- Name:", data.shop?.name);
    console.log("- Domain:", data.shop?.domain);
    console.log("- Email:", data.shop?.email);
    console.log("- Country:", data.shop?.country_name);
    console.log("- Currency:", data.shop?.currency);
    console.log("- Plan:", data.shop?.plan_name);

    const productsUrl = `https://${store.shopDomain}/admin/api/2024-01/products/count.json`;
    const productsResp = await fetch(productsUrl, {
      headers: { "X-Shopify-Access-Token": store.accessToken },
    });
    
    if (productsResp.ok) {
      const productsData = await productsResp.json();
      console.log("- Product Count:", productsData.count);
    }

    const ordersUrl = `https://${store.shopDomain}/admin/api/2024-01/orders/count.json?status=any`;
    const ordersResp = await fetch(ordersUrl, {
      headers: { "X-Shopify-Access-Token": store.accessToken },
    });
    
    if (ordersResp.ok) {
      const ordersData = await ordersResp.json();
      console.log("- Order Count:", ordersData.count);
    }

    console.log("\n✅ SHOPIFY INTEGRATION WORKING\n");
    return true;
  } catch (error) {
    console.error("Shopify test error:", error);
    return false;
  }
}

async function testGA4Integration() {
  console.log("\n=== TESTING GA4 INTEGRATION FOR JEEP ===\n");

  try {
    const [property] = await db.select().from(clientGa4Properties).where(eq(clientGa4Properties.clientId, JEEP_CLIENT_ID));
    
    if (!property) {
      console.error("No GA4 property found for Jeep client");
      return false;
    }

    console.log("Property found:", property.propertyName, "ID:", property.propertyId);
    console.log("Connected:", property.isConnected);

    const [oauthToken] = await db.select().from(googleOAuthTokens);
    
    if (!oauthToken) {
      console.error("No OAuth token found");
      return false;
    }

    console.log("OAuth Email:", oauthToken.email);
    console.log("Token expires at:", new Date(Number(oauthToken.expiresAt)).toISOString());
    console.log("Token expired:", Date.now() >= Number(oauthToken.expiresAt));
    console.log("Refresh token exists:", !!oauthToken.refreshToken);

    let accessToken = oauthToken.accessToken;

    if (Date.now() >= Number(oauthToken.expiresAt) - 300000) {
      console.log("\nToken expired, attempting refresh...");
      
      const clientID = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

      if (!clientID) {
        console.error("GOOGLE_CLIENT_ID not set - cannot refresh token");
        console.log("\nTo fix: Add GOOGLE_CLIENT_ID secret in Replit");
        return false;
      }

      if (!clientSecret) {
        console.error("GOOGLE_CLIENT_SECRET not set");
        return false;
      }

      console.log("Refreshing with client ID:", clientID.substring(0, 20) + "...");

      const refreshResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientID,
          client_secret: clientSecret,
          refresh_token: oauthToken.refreshToken!,
          grant_type: "refresh_token",
        }),
      });

      if (!refreshResp.ok) {
        const text = await refreshResp.text();
        console.error("Token refresh failed:", refreshResp.status, text);
        return false;
      }

      const refreshData = await refreshResp.json();
      accessToken = refreshData.access_token;
      const newExpiresAt = Date.now() + (refreshData.expires_in || 3600) * 1000;

      await db.update(googleOAuthTokens)
        .set({ accessToken, expiresAt: newExpiresAt })
        .where(eq(googleOAuthTokens.email, oauthToken.email));

      console.log("✅ Token refreshed successfully, new expiry:", new Date(newExpiresAt).toISOString());
    }

    console.log("\nFetching GA4 data...");
    const gaPropertyId = `properties/${property.propertyId}`;
    
    const reportUrl = `https://analyticsdata.googleapis.com/v1beta/${gaPropertyId}:runReport`;
    const reportBody = {
      dateRanges: [{ startDate: "30daysAgo", endDate: "today" }],
      metrics: [
        { name: "sessions" },
        { name: "totalUsers" },
        { name: "screenPageViews" },
        { name: "conversions" },
        { name: "totalRevenue" }
      ],
    };

    const reportResp = await fetch(reportUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(reportBody),
    });

    if (!reportResp.ok) {
      const text = await reportResp.text();
      console.error("GA4 API error:", reportResp.status, text);
      if (reportResp.status === 401) {
        console.log("\n⚠️ Token invalid - needs re-authentication");
      }
      return false;
    }

    const reportData = await reportResp.json();
    
    console.log("\nGA4 Report Data (Last 30 Days):");
    if (reportData.rows && reportData.rows.length > 0) {
      const values = reportData.rows[0].metricValues;
      console.log("- Sessions:", values[0]?.value || "N/A");
      console.log("- Total Users:", values[1]?.value || "N/A");
      console.log("- Page Views:", values[2]?.value || "N/A");
      console.log("- Conversions:", values[3]?.value || "N/A");
      console.log("- Revenue:", values[4]?.value || "N/A");
    } else {
      console.log("No data returned for the period");
    }

    console.log("\n✅ GA4 INTEGRATION WORKING\n");
    return true;
  } catch (error) {
    console.error("GA4 test error:", error);
    return false;
  }
}

async function main() {
  console.log("==========================================");
  console.log("E2E INTEGRATION TEST - JEEP CLIENT");
  console.log("==========================================");
  console.log("Date:", new Date().toISOString());
  console.log("Client ID:", JEEP_CLIENT_ID);

  const shopifyResult = await testShopifyIntegration();
  const ga4Result = await testGA4Integration();

  console.log("\n==========================================");
  console.log("SUMMARY");
  console.log("==========================================");
  console.log("Shopify:", shopifyResult ? "✅ PASS" : "❌ FAIL");
  console.log("GA4:", ga4Result ? "✅ PASS" : "❌ FAIL");
  console.log("==========================================\n");

  process.exit(shopifyResult && ga4Result ? 0 : 1);
}

main().catch(console.error);
