import { db } from "./db";
import { clientShopifyStores, clientGa4Properties } from "@shared/schema";
import { eq } from "drizzle-orm";
import { ShopifyClient } from "./integrations/shopify";
import { getGA4ClientWithOAuth } from "./integrations/ga4/client";
import { getActiveOAuthEmail } from "./oauth";
import { generateAutoScores } from "./integrations/auto-scorer";

const JEEP_CLIENT_ID = 3;

async function testAutoScorer() {
  console.log("\n=== TESTING AUTO-SCORER FOR JEEP CLIENT ===\n");

  let shopifyData = null;
  let ga4Client = null;
  let ga4PropertyId = null;

  try {
    const [store] = await db.select().from(clientShopifyStores).where(eq(clientShopifyStores.clientId, JEEP_CLIENT_ID));
    
    if (store && store.accessToken && store.shopDomain) {
      console.log("✓ Shopify store found:", store.shopName);
      console.log("  Domain:", store.shopDomain);
      
      try {
        const shopifyClient = new ShopifyClient(store.shopDomain, store.accessToken);
        shopifyData = await shopifyClient.getFullAuditData();
        console.log("✓ Shopify data loaded:");
        console.log("  - Products:", shopifyData.metrics.totalProducts);
        console.log("  - Orders:", shopifyData.metrics.lifetimeOrders);
        console.log("  - Revenue:", "R" + shopifyData.metrics.lifetimeRevenue.toLocaleString());
        console.log("  - Customers:", shopifyData.metrics.totalCustomers);
        console.log("  - Returning:", shopifyData.metrics.returningCustomers);
      } catch (err: any) {
        console.error("✗ Shopify data fetch failed:", err.message);
      }
    } else {
      console.log("✗ No Shopify store found for client", JEEP_CLIENT_ID);
    }
  } catch (err: any) {
    console.error("✗ Error fetching Shopify store:", err.message);
  }

  try {
    const [ga4Connection] = await db.select().from(clientGa4Properties).where(eq(clientGa4Properties.clientId, JEEP_CLIENT_ID));
    
    if (ga4Connection && ga4Connection.propertyId) {
      console.log("\n✓ GA4 property found:", ga4Connection.propertyName);
      console.log("  Property ID:", ga4Connection.propertyId);
      
      try {
        const oauthEmail = await getActiveOAuthEmail();
        if (oauthEmail) {
          ga4Client = await getGA4ClientWithOAuth(oauthEmail);
          ga4PropertyId = ga4Connection.propertyId;
          console.log("✓ GA4 client initialized with OAuth:", oauthEmail);
        } else {
          console.log("✗ No OAuth email found");
        }
      } catch (err: any) {
        console.error("✗ GA4 client init failed:", err.message);
      }
    } else {
      console.log("\n✗ No GA4 property found for client", JEEP_CLIENT_ID);
    }
  } catch (err: any) {
    console.error("✗ Error fetching GA4 property:", err.message);
  }

  console.log("\n=== GENERATING AUTO-SCORES ===\n");

  try {
    const report = await generateAutoScores(JEEP_CLIENT_ID, shopifyData, ga4Client, ga4PropertyId);
    
    console.log("Auto-Scoring Report:");
    console.log("--------------------");
    console.log("Client ID:", report.clientId);
    console.log("Generated At:", report.generatedAt);
    console.log("Shopify Connected:", report.shopifyConnected);
    console.log("GA4 Connected:", report.ga4Connected);
    console.log("Total Features Scored:", report.totalFeaturesScored);
    console.log("\nSummary:");
    console.log("  - Shopify Scored:", report.summary.shopifyScored);
    console.log("  - GA4 Scored:", report.summary.ga4Scored);
    console.log("  - Avg Confidence:", report.summary.avgConfidence);
    
    console.log("\n=== INDIVIDUAL SCORES ===\n");
    
    for (const score of report.scores) {
      const indicator = score.score >= 3 ? "✓" : score.score >= 2 ? "~" : "✗";
      console.log(`${indicator} ${score.featureId}: ${score.score}/${score.maxScore} [${score.source}] (${score.confidence})`);
      console.log(`  Evidence: ${score.evidence}`);
    }
    
    console.log("\n=== SUMMARY ===");
    console.log(`Total: ${report.scores.length} features auto-scored`);
    const avgScore = report.scores.reduce((sum, s) => sum + s.score, 0) / report.scores.length;
    console.log(`Average Score: ${avgScore.toFixed(2)}/4`);
    
    return report;
  } catch (err: any) {
    console.error("✗ Auto-scoring failed:", err.message);
    throw err;
  }
}

testAutoScorer()
  .then(() => {
    console.log("\n✓ Auto-scoring test completed successfully");
    process.exit(0);
  })
  .catch((err) => {
    console.error("\n✗ Auto-scoring test failed:", err);
    process.exit(1);
  });
