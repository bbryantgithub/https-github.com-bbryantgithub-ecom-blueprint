# Shopify Admin API Integration Guide

## Overview

This guide documents how to integrate with Shopify's Admin API using the **Client Credentials Grant** flow, which is required for all custom apps created in the Shopify Dev Dashboard from **January 2026 onwards**.

> **Important**: The legacy OAuth flow using the Shopify Partner Dashboard is being phased out. All new apps must use the Dev Dashboard at [dev.shopify.com](https://dev.shopify.com).

## Prerequisites

- A Shopify store with admin access
- A Shopify account that can create apps in the Dev Dashboard
- Node.js/TypeScript backend

## Architecture

### Authentication Flow

The new Client Credentials Grant flow is simpler than the legacy OAuth flow:

1. Store owner creates a custom app in Dev Dashboard
2. Store owner installs the app on their store
3. Store owner provides Client ID and Client Secret
4. Your app exchanges credentials for an access token
5. Access token is used for all subsequent API calls

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Store Owner   │────▶│  Dev Dashboard  │────▶│  Your Backend   │
│                 │     │  (dev.shopify)  │     │                 │
│ 1. Create app   │     │ 2. Get Client   │     │ 3. Exchange for │
│ 4. Install app  │     │    ID/Secret    │     │    access token │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

## Required Environment Variables

```env
SHOPIFY_API_KEY=your_client_id_here
SHOPIFY_APP_SHARED_SECRET=your_client_secret_here
```

## Required API Scopes

For a comprehensive store audit, request these scopes when creating the app:

```
read_products
read_orders
read_customers
read_inventory
read_locations
read_themes
read_content
```

Additional optional scopes:
- `read_checkouts` - Abandoned checkout data
- `read_shipping` - Shipping information

## Implementation

### 1. Client Credentials Exchange Function

```typescript
const API_VERSION = '2024-10';

export async function getAccessTokenFromClientCredentials(
  shopDomain: string,
  clientId: string,
  clientSecret: string
): Promise<{ accessToken: string; scope: string } | { error: string }> {
  // Normalize domain to include .myshopify.com
  const normalizedDomain = shopDomain.includes('.myshopify.com') 
    ? shopDomain 
    : `${shopDomain}.myshopify.com`;
  
  const url = `https://${normalizedDomain}/admin/oauth/access_token`;
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      return { 
        error: data.error_description || data.error || `Failed: ${response.status}` 
      };
    }
    
    return {
      accessToken: data.access_token,
      scope: data.scope || '',
    };
  } catch (error: any) {
    return { error: `Request failed: ${error.message}` };
  }
}
```

### 2. Shopify API Client Class

```typescript
export class ShopifyClient {
  private shopDomain: string;
  private accessToken: string;
  private baseUrl: string;

  constructor(shop: string, accessToken: string) {
    this.shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
    this.accessToken = accessToken;
    this.baseUrl = `https://${this.shopDomain}/admin/api/${API_VERSION}`;
  }

  private async request<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      headers: {
        'X-Shopify-Access-Token': this.accessToken,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`Shopify API error: ${response.status}`);
    }
    
    return response.json();
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.request('/shop.json');
      return true;
    } catch {
      return false;
    }
  }

  async getShop(): Promise<ShopInfo> {
    const data = await this.request<{ shop: ShopInfo }>('/shop.json');
    return data.shop;
  }

  async getAllProducts(): Promise<Product[]> {
    return this.paginatedRequest('/products.json', 'products');
  }

  async getAllOrders(params?: { status?: string }): Promise<Order[]> {
    const initialParams = { status: params?.status || 'any' };
    return this.paginatedRequest('/orders.json', 'orders', initialParams);
  }

  async getAllCustomers(): Promise<Customer[]> {
    return this.paginatedRequest('/customers.json', 'customers');
  }
}
```

### 3. Rate Limiting & Pagination

Shopify has strict rate limits. Implement exponential backoff:

```typescript
private async retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Handle 429 (rate limit) specifically
      if (error?.status === 429) {
        const retryAfter = error.retryAfter || 2;
        await this.delay(retryAfter * 1000);
        continue;
      }
      
      // Exponential backoff for other errors
      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt);
        await this.delay(delay);
        continue;
      }
    }
  }
  
  throw lastError || new Error('Max retries exceeded');
}
```

### 4. Cursor-Based Pagination

Shopify uses Link headers for pagination:

```typescript
private async paginatedRequest<T>(
  endpoint: string,
  dataKey: string,
  initialParams?: Record<string, string>
): Promise<T[]> {
  const allData: T[] = [];
  let pageInfo: string | null = null;
  let isFirstRequest = true;
  
  while (true) {
    let url = endpoint;
    
    if (pageInfo) {
      url = `${endpoint.split('?')[0]}?limit=250&page_info=${pageInfo}`;
    } else if (isFirstRequest && initialParams) {
      const params = new URLSearchParams({ limit: '250', ...initialParams });
      url = `${endpoint.split('?')[0]}?${params.toString()}`;
    }
    
    isFirstRequest = false;
    
    const { data, linkHeader } = await this.requestWithHeaders(url);
    const items = data[dataKey] || [];
    allData.push(...items);
    
    pageInfo = this.extractNextPageInfo(linkHeader);
    if (!pageInfo) break;
    
    // Rate limit protection
    await this.delay(100);
  }
  
  return allData;
}

private extractNextPageInfo(linkHeader: string | null): string | null {
  if (!linkHeader || !linkHeader.includes('rel="next"')) {
    return null;
  }
  
  const nextMatch = linkHeader.match(/<[^>]+page_info=([^>&]+)[^>]*>; rel="next"/);
  return nextMatch ? nextMatch[1] : null;
}
```

## Database Schema

Store connected shops with their access tokens:

```typescript
import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const shopifyStores = pgTable("shopify_stores", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").references(() => clients.id),
  shopDomain: text("shop_domain").notNull(),
  accessToken: text("access_token").notNull(),
  scopes: text("scopes"),
  shopName: text("shop_name"),
  shopEmail: text("shop_email"),
  shopOwner: text("shop_owner"),
  shopPlan: text("shop_plan"),
  shopCurrency: text("shop_currency"),
  shopTimezone: text("shop_timezone"),
  isConnected: integer("is_connected").default(1),
  lastSyncAt: timestamp("last_sync_at"),
  tokenExpiresAt: timestamp("token_expires_at"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

## API Endpoints

### Connect Store

```typescript
app.post('/api/admin/shopify/connect', async (req, res) => {
  const { clientId, shopDomain, shopifyClientId, shopifyClientSecret } = req.body;
  
  // Exchange credentials for access token
  const result = await getAccessTokenFromClientCredentials(
    shopDomain,
    shopifyClientId,
    shopifyClientSecret
  );
  
  if ('error' in result) {
    return res.status(400).json({ success: false, error: result.error });
  }
  
  // Test connection and get shop info
  const client = new ShopifyClient(shopDomain, result.accessToken);
  const shop = await client.getShop();
  
  // Store in database
  await storage.saveShopifyStore({
    clientId,
    shopDomain: shop.myshopify_domain,
    accessToken: result.accessToken,
    shopName: shop.name,
    shopEmail: shop.email,
    shopPlan: shop.plan_name,
    shopCurrency: shop.currency,
  });
  
  return res.json({ success: true, shop });
});
```

### Get Full Audit Data

```typescript
app.get('/api/admin/shopify/audit/:clientId', async (req, res) => {
  const store = await storage.getShopifyStoreByClientId(req.params.clientId);
  
  if (!store) {
    return res.status(404).json({ error: 'Store not connected' });
  }
  
  const client = new ShopifyClient(store.shopDomain, store.accessToken);
  
  // Fetch all data for audit
  const [shop, products, allOrders, customers, locations, themes, pages] = 
    await Promise.all([
      client.getShop(),
      client.getAllProducts(),
      client.getAllOrders({ status: 'any' }),
      client.getAllCustomers(),
      client.getLocations(),
      client.getThemes(),
      client.getPages(),
    ]);
  
  // Calculate metrics
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const recentOrders = allOrders.filter(
    o => new Date(o.created_at) >= thirtyDaysAgo
  );
  
  const metrics = {
    totalProducts: products.length,
    activeProducts: products.filter(p => p.status === 'active').length,
    lifetimeOrders: allOrders.length,
    lifetimeRevenue: allOrders.reduce((sum, o) => sum + parseFloat(o.total_price), 0),
    ordersLast30Days: recentOrders.length,
    revenueLast30Days: recentOrders.reduce((sum, o) => sum + parseFloat(o.total_price), 0),
    averageOrderValue: allOrders.length > 0 
      ? allOrders.reduce((sum, o) => sum + parseFloat(o.total_price), 0) / allOrders.length 
      : 0,
    totalCustomers: customers.length,
  };
  
  return res.json({
    success: true,
    data: { shop, products, allOrders, recentOrders, customers, locations, themes, pages, metrics }
  });
});
```

## User Setup Instructions

Provide users with clear step-by-step instructions:

### Step 1: Access Dev Dashboard
1. Go to [dev.shopify.com](https://dev.shopify.com)
2. Log in with your Shopify store account

### Step 2: Create Custom App
1. Click "Apps" in the left sidebar
2. Click "Create app"
3. Select "Custom app"
4. Name it (e.g., "My Audit App")
5. Select your store

### Step 3: Configure API Scopes
Add these Admin API scopes:
- `read_products`
- `read_orders`
- `read_customers`
- `read_inventory`
- `read_locations`
- `read_themes`
- `read_content`

### Step 4: Install App
1. Click "Install app"
2. Select your store
3. Approve the permissions

### Step 5: Get Credentials
1. Go to app Settings
2. Copy the **Client ID**
3. Reveal and copy the **Client Secret**
4. Provide both to the platform

## Key Differences from Legacy OAuth

| Feature | Legacy OAuth | Client Credentials Grant |
|---------|-------------|-------------------------|
| Dashboard | partners.shopify.com | dev.shopify.com |
| Auth Flow | 3-legged OAuth | Direct token exchange |
| User Redirect | Required | Not required |
| Token Exchange | Authorization code | Client credentials |
| Complexity | Higher | Lower |

## Security Considerations

1. **Store tokens securely**: Use encrypted database columns or a secrets manager
2. **Validate store domains**: Always normalize to `.myshopify.com` format
3. **Handle token expiration**: Client credentials tokens may expire; implement refresh logic
4. **Rate limiting**: Respect Shopify's 2 requests/second limit
5. **Error handling**: Never expose Shopify error details to end users

## Troubleshooting

### "Invalid client credentials"
- Verify Client ID and Secret are copied correctly
- Ensure the app is installed on the store
- Check that required scopes are configured

### "Access denied"
- Store owner may have revoked access
- App may need to be reinstalled
- Required scopes may be missing

### Rate limit errors (429)
- Implement exponential backoff
- Add delays between paginated requests
- Consider caching frequently-accessed data

## References

- [Shopify Dev Dashboard](https://dev.shopify.com)
- [Client Credentials Grant Documentation](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant)
- [Admin API Reference](https://shopify.dev/docs/api/admin-rest)
- [API Rate Limits](https://shopify.dev/docs/api/usage/rate-limits)
