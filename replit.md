# Econ Blueprint.AI

## Overview

Econ Blueprint.AI is an interactive e-commerce business analysis platform designed to identify revenue opportunities through marginal gains across 21 business pillars. It features a visual "Wagon Wheel" strategy using radar charts, an interactive gain simulator, financial projections, and lead capture. The platform serves as a marketing and sales tool, allowing prospective clients to simulate business improvements and request audits based on their customized scenarios, ultimately aiming to drive business growth and optimize e-commerce performance.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend is built with React 18 and TypeScript, using Vite for development and bundling. Wouter handles client-side routing, and TanStack Query manages server state. UI components are developed with Shadcn UI (based on Radix UI primitives) and styled using Tailwind CSS v4, incorporating custom design tokens and fonts (Space Grotesk, Inter, JetBrains Mono). Data visualizations, including radar and area charts, are rendered with Recharts. The architecture employs page-based routing with a focus on feature-driven component organization and reusable UI primitives. State management utilizes `useState` for local interactions and TanStack Query for API-driven data. Forms are managed with React Hook Form and Zod validation.

### Backend Architecture

The backend operates on Node.js with Express.js and TypeScript, using `tsx` for development hot-reloading and `esbuild` for production bundling. It exposes RESTful API endpoints under the `/api` prefix, handling lead capture and administrative functions. JSON is the primary data exchange format, with Zod schema validation applied to request bodies. Both client and server are built separately, with the client outputting to `dist/public` and the server to `dist/index.cjs`. Error handling includes custom logging middleware and structured error responses.

### Data Storage

PostgreSQL is used as the database, accessed via Drizzle ORM. The schema, defined in TypeScript using a schema-first approach, includes `users` (for authentication), `leads` (for captured prospects with simulation snapshots), and `clients` (for converted leads). Drizzle ORM provides type-safe queries and is integrated with `drizzle-zod` for schema validation. A repository pattern (`IStorage` interface with `DatabaseStorage` implementation) abstracts database operations.

### Data Persistence Strategy

All data is persisted to survive restarts:
- **Sessions:** Database-backed via `connect-pg-simple` (PostgreSQL `session` table), not in-memory.
- **Audit Results:** Full JSON results stored in `fullResults` column in the `audits` table.
- **Audit Screenshots:** Uploaded to Object Storage (`${PRIVATE_OBJECT_DIR}/audit-screenshots/{auditId}/`) after audit completion. Serving endpoints (`/api/screenshots/*`, `/api/client/screenshots/*`) fetch from Object Storage with local filesystem fallback.
- **Code Quality Uploads:** Stored in Object Storage (`${PRIVATE_OBJECT_DIR}/code-uploads/{clientId}/{fileHash}.zip`) with duplicate detection via SHA-256 hash and auto-restore from Object Storage if local files are missing.

### Authentication & Authorization

The system implements session-based authentication using `express-session` with `connect-pg-simple` for database-backed session storage and `bcryptjs` for password hashing. Role-based access control differentiates between 'admin' and 'client' users. Admin authentication secures endpoints for managing leads, clients, and master audit configurations. Client authentication provides access to a dedicated client portal for viewing audit results.

### Admin User Seeding

On startup, `server/seed.ts` auto-creates/updates admin users using the `ADMIN_SEED_PASSWORD` secret. This ensures admin accounts exist in both dev and production. Admin usernames: jaffstar, bradley@ecomplete.co.za, harley@ecomplete.co.za.

### Code Quality Add-on

Separate from the main 547-feature audit. Supports .zip uploads of Shopify themes, stored persistently in Object Storage (GCS via PRIVATE_OBJECT_DIR). Features duplicate detection via file hash, auto-restore from Object Storage if local files are lost, and multi-phase upload progress (Upload → Extract → Index → Ready). Analysis covers 6 categories: Security, Performance, Accessibility, Maintainability, Best Practices, Overall.

### Core Features

-   **Client Portal:** Allows logged-in clients to view completed audits, KPIs, sector breakdowns, and detailed findings with fix guidance. It also supports secure serving of audit-related screenshots.
-   **Admin Dashboard:** Provides administrators with tools to manage leads, clients, audit configurations, and monitor system health. It includes functionalities for lead status updates, client management, and configuring audit parameters.
-   **Master Audit Configuration:** Manages 522 audit features across 31 sectors. Features are defined with detailed metadata, including detection methods, scoring guidelines, and impact assessments, stored in `master_sectors` and `master_features` tables.
-   **Scoring Guidelines System:** Defines detailed rubrics for manual audit review scoring, including a 0-4 point scale with bands, criteria, and evidence requirements.
-   **Detection Issue Queue:** Tracks and manages issues related to audit feature detection (e.g., false positives, false negatives) through a defined status pipeline.
-   **Test Validation System:** Ensures the correctness and reliability of all 522 audit features through validation runs against target URLs, tracking execution status, evidence capture, and accuracy flags.
-   **Reviewer Management System:** Manages Philippines-based reviewers who complete manual audits. Features include:
    - Reviewer profiles with rate per item (in cents, e.g., 50 = R0.50)
    - Work log tracking for each reviewed finding with timestamps
    - Payment tracking with pending/paid status and batch payment processing
    - Per-client reporting showing items completed by each reviewer for payment calculations
    - Productivity stats including items reviewed and earnings by client/day

## External Dependencies

### Platform Integrations

-   **Shopify Admin API:** Direct access token integration for connecting client Shopify stores. Features include:
    - ShopifyClient class with exponential backoff retry logic and rate limit handling
    - Cursor-based pagination for complete data retrieval
    - `getFullAuditData()` method fetching: shop info, all products, all orders (lifetime + 30-day), customers, locations, inventory levels, themes, pages, blogs, articles
    - Comprehensive metrics: lifetime orders/revenue, 30-day orders/revenue, AOV, returning customers
    - Client-facing setup page at `/shopify-setup` with step-by-step instructions for creating custom apps
    - Required scopes: read_products, read_orders, read_customers, read_inventory, read_locations, read_themes, read_content
    - Access tokens stored securely in `shopify_stores` table
-   **Google Analytics 4 (GA4):** OAuth 2.0 integration using Passport.js for secure authentication. Features include:
    - Automatic token refresh (no re-authentication needed)
    - Property discovery via GA4 Admin API
    - Per-client property connections with country filtering (SA vs global)
    - Metrics: users, sessions, conversions, revenue, channel breakdown
    - OAuth tokens stored in `google_oauth_tokens` table with expiry tracking
    - Required environment variables: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

### Auto-Scoring Integrations

-   **Shopify Auto-Scorers (290 features):** App/tech-stack detection (reviews, email marketing, chat, search, AI, loyalty, CRM, ads, omnichannel, CRO, social) + store-data analysis (product info quality, merchandising, legal pages, content, trust, internationalization, delivery, security defaults, server/CDN defaults, inventory, SEO, BI/reporting).
-   **Google Lighthouse / PageSpeed Insights API (45 features):** Automated performance, accessibility, SEO, and best practices scoring. Core Web Vitals (LCP, FCP, CLS, TBT, SI, INP, TTFB), performance diagnostics, image optimization, render blocking, third-party scripts, accessibility audits (alt text, contrast, form labels, heading hierarchy, ARIA, language), SEO checks, SSL/HTTPS. Uses `PAGESPEED_API_KEY`.
-   **GA4 Analytics (32 features):** Conversion rate tracking, funnel analysis (cart abandonment, checkout conversion, add-to-cart rate), mobile vs desktop performance parity, traffic source diversification, paid media attribution (Google Ads, retargeting, ROAS, cross-channel), business intelligence metrics (revenue, AOV, customer LTV).
-   **BuiltWith API (18 features):** Automated tech stack detection for analytics tools, CDN, payment processors, email marketing, CRM, heatmaps, A/B testing, live chat, reviews, social proof, push notifications, personalization, affiliate marketing, retargeting, SMS, loyalty programs. Uses `BUILTWITH_API_KEY`.
-   **Frontend Crawler (165 features):** HTTP-based HTML analysis (no browser required) crawling home page + up to 4 internal pages. Covers accessibility (WCAG 2.1 AA compliance), checkout UX, mobile optimization, CRO elements, customer experience, merchandising, delivery/returns, customer support, legal compliance, SEO schemas, internationalization, social/community, trust signals, performance indicators.
-   **AI-Powered Scoring (Claude + MiniMax):** Fills scoring gaps after all other integrations run. Claude (Sonnet) handles complex UX reasoning tasks; MiniMax M2.5 handles bulk pattern-matching (8x cheaper). Features:
    - Dual-provider architecture with automatic routing based on sector complexity
    - Batch processing (15 features per batch) with rate limiting between requests
    - Structured JSON output with score (0-4), confidence, evidence, and reasoning
    - Full billing tracking: every API call logged with tokens, cost, audit ID
    - API endpoints: `POST /api/admin/audits/:id/ai-score` (full audit), `POST /api/admin/audits/:id/ai-score-sector` (per sector)
    - Uses Replit AI Integrations for Anthropic (AI_INTEGRATIONS_ANTHROPIC_API_KEY/BASE_URL)
    - MiniMax uses MINIMAX_API_KEY secret
-   **Total Automation Coverage:** 441+ unique feature IDs automatable across all integrations (~80% of total audit features), with multi-source deduplication preferring higher-confidence scores. AI scoring fills remaining gaps.
-   **URL Validator:** SSRF protection module (`server/integrations/url-validator.ts`) validates all external URLs before server-side fetching, blocking private IPs, internal domains, and non-HTTP schemes.

### Billing & Usage Tracking

-   **API Usage Logging:** All integration API calls tracked in `api_usage_logs` table with: integration name, endpoint, model, token counts, cost (stored as micro-USD for precision), audit/client ID, success/failure status.
-   **Billing Dashboard:** Admin UI at `/admin/billing` with daily/weekly/monthly cost breakdown per integration, per-audit cost analysis, recent API call logs with status indicators.
-   **Tracked Integrations:** Claude AI, MiniMax AI, Lighthouse/PageSpeed, BuiltWith, Shopify Admin API, GA4, Frontend Crawler.
-   **Helper Functions:** `trackLighthouseUsage()`, `trackBuiltWithUsage()`, `trackShopifyUsage()`, `trackGA4Usage()`, `trackCrawlerUsage()` for easy integration into existing code.

### Third-Party Services

The project includes planned or partial integrations with:
-   Anthropic Claude API (via Replit AI Integrations - for AI-powered audit scoring)
-   MiniMax M2.5 API (for cost-effective bulk AI scoring)
-   OpenAI API and Google Generative AI (for AI-driven chatbot insights)
-   Stripe (for payment processing)
-   Nodemailer/SMTP2GO (for email notifications)
-   WebSocket support

### Development Tools

-   Vite for frontend bundling and HMR.
-   esbuild for backend bundling.
-   Replit-specific Vite plugins: `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner`, `@replit/vite-plugin-runtime-error-modal`.

### External Libraries

-   `react-hook-form`, `zod`, `@hookform/resolvers` for form validation.
-   `date-fns` for date handling.
-   `framer-motion` for UI animations.
-   `recharts` for charting.
-   `xlsx` for potential data export.
-   `express-rate-limit` for API rate limiting.
-   `cors` for CORS handling.
-   `nanoid`, `uuid` for unique ID generation.
```