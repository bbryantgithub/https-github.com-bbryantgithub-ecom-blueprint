# Shopify Admin API Integration — Implementation Prompt

Use this as a reference prompt when building a Shopify Admin API integration with per-client data isolation in a new Replit project.

---

## Prompt

Build a Shopify Admin API integration with the following specifications:

### 1. Database Schema

Create a `client_shopify_stores` table using Drizzle ORM with PostgreSQL:

- `id` — serial primary key
- `clientId` — integer, foreign key referencing `clients.id`
- `shopDomain` — text, the `.myshopify.com` domain (must be unique across all clients)
- `accessToken` — text, the Shopify offline access token
- `scopes` — text, comma-separated list of granted permissions (e.g. `read_products,read_orders,read_themes`)
- `isConnected` — integer, default 0 (0 = disconnected, 1 = connected)
- `shopPlan` — text, nullable, stores the Shopify plan tier (basic, shopify, advanced, shopify_plus)
- `metadata` — jsonb, nullable, stores timezone, currency, primary locale, connection timestamps
- `createdAt` — timestamp, default now
- `updatedAt` — timestamp, default now

### 2. Authentication — Two Flows

**Flow A — Client Credentials Grant (preferred for Custom Apps created after Jan 2025):**

The client creates a Custom App in their Shopify Admin under Settings > Apps and Sales Channels > Develop Apps. They provide their Client ID and Client Secret. The server exchanges these for an access token:

```
POST https://{shopDomain}/admin/oauth/access_token
Body: {
  client_id: "{clientId}",
  client_secret: "{clientSecret}",
  grant_type: "client_credentials"
}
```

Response contains the `access_token`. Store it in the database.

**Flow B — Standard OAuth (for public apps or older setups):**

Step 1: Redirect the user to Shopify for authorisation:
```
GET https://{shopDomain}/admin/oauth/authorize?client_id={apiKey}&scope={scopes}&redirect_uri={callbackUrl}&state={nonce}
```

Step 2: Shopify redirects back to your callback URL with a `code` parameter. Verify the `state` matches, then exchange the code:
```
POST https://{shopDomain}/admin/oauth/access_token
Body: {
  client_id: "{apiKey}",
  client_secret: "{apiSecret}",
  code: "{code}"
}
```

Store the returned `access_token` in the database.

### 3. Domain Uniqueness

Before connecting any store, check if the `shopDomain` already exists in the database connected to a different `clientId`. If it does, reject the connection with an error message. One store can only belong to one client at a time.

### 4. ShopifyClient Class

Create a `ShopifyClient` class in `server/integrations/shopify.ts` that accepts `shopDomain` and `accessToken` in the constructor. All API calls use the REST API version `2024-10` with the header `X-Shopify-Access-Token: {accessToken}`.

Implement these methods:

- `getShopInfo()` — `GET /admin/api/2024-10/shop.json` — returns store name, email, plan, currency, timezone, domain
- `getProducts(limit?)` — `GET /admin/api/2024-10/products.json` — supports cursor-based pagination using the `Link` header, fetches all products
- `getOrders(params?)` — `GET /admin/api/2024-10/orders.json` — filter by status, date range; used for revenue, AOV, refund rate calculations
- `getThemes()` — `GET /admin/api/2024-10/themes.json` — identifies the active/published theme
- `getScriptTags()` — `GET /admin/api/2024-10/script_tags.json` — detects third-party scripts/apps
- `getPages()` — `GET /admin/api/2024-10/pages.json` — checks for critical pages (privacy policy, terms, about, contact)
- `getBlogs()` — `GET /admin/api/2024-10/blogs.json` — checks if blog/content marketing exists

Include rate limit handling: if a 429 response is received, read the `Retry-After` header and wait before retrying. Use exponential backoff with a maximum of 3 retries.

### 5. Per-Client Data Isolation

Every table that stores client-specific data must have a `clientId` foreign key. Enforce isolation at the server level:

**Middleware:**
- `requireAdmin` — checks session, confirms user role is "admin"
- `requireClient` — checks session, confirms user role is "client", injects `req.clientId` from the session

**API endpoint rules:**
- Every client-facing endpoint must use `requireClient` middleware
- Before returning any record, verify `record.clientId === req.clientId`
- Clients should only see completed/finished work — filter out in-progress items
- Admin endpoints use `requireAdmin` and can access any client's data

**Storage layer:**
- Use a storage interface/class that accepts `clientId` as a parameter for all client-scoped queries
- Example: `getStoresByClient(clientId)`, `getAuditsByClient(clientId)`

### 6. Client Onboarding

Two paths to create clients:
1. **Lead conversion** — prospects submit interest via a form, admin converts approved leads into client accounts
2. **Direct creation** — admin creates client accounts manually via an admin endpoint

After account creation, guide clients through a setup page where they:
1. Create a Custom App in their Shopify Admin
2. Configure the required API scopes
3. Provide their Client ID and Client Secret (or go through the OAuth flow)
4. System verifies the connection by calling `getShopInfo()` and stores the credentials

### 7. API Routes

```
POST   /api/admin/clients/:clientId/shopify-connect    — Connect a Shopify store to a client
DELETE /api/admin/clients/:clientId/shopify-disconnect  — Disconnect a store
GET    /api/admin/clients/:clientId/shopify-stores      — List connected stores for a client
GET    /api/admin/clients/:clientId/shopify-data        — Fetch live data from connected store

GET    /api/client/shopify-stores                       — Client sees their own connected stores
POST   /api/client/shopify-connect                      — Client connects their own store
```

### 8. Required Shopify API Scopes

Request these scopes during authorisation:
```
read_products, read_orders, read_themes, read_script_tags, read_content,
read_customers, read_checkouts, read_analytics, read_reports,
read_shipping, read_inventory, read_locations, read_fulfillments
```

### 9. Environment Variables

Store these as secrets (never expose in client code):
- `SHOPIFY_API_KEY` — your app's API key (for OAuth flow)
- `SHOPIFY_API_SECRET` — your app's API secret (for OAuth flow)
- `SHOPIFY_CALLBACK_URL` — the OAuth callback URL for your app

Per-client access tokens are stored in the database, not as environment variables.

### 10. Error Handling

- Validate `shopDomain` format before any API call (must match `*.myshopify.com`)
- Handle expired/revoked tokens gracefully — mark store as disconnected and notify admin
- Log all Shopify API errors with the shop domain and endpoint for debugging
- Never expose access tokens in API responses or logs
