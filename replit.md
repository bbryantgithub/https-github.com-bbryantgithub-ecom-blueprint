# Econ Blueprint.AI

## Overview

Econ Blueprint.AI is an interactive e-commerce business analysis platform designed to identify revenue opportunities through marginal gains across 21 business pillars. It features a visual "Wagon Wheel" strategy, an interactive gain simulator, financial projections, and lead capture. The platform serves as a marketing and sales tool, allowing prospective clients to simulate business improvements and request audits based on customized scenarios, ultimately aiming to drive business growth and optimize e-commerce performance.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend

Built with React 18, TypeScript, and Vite. Uses Wouter for routing, TanStack Query for server state, and Shadcn UI (Radix UI, Tailwind CSS v4) for components. Recharts handles data visualizations. Features include page-based routing, feature-driven component organization, and form management with React Hook Form and Zod.

### Backend

Node.js with Express.js and TypeScript, using `tsx` for development and `esbuild` for production. Exposes RESTful API endpoints with JSON data exchange and Zod validation. Includes custom error logging and structured error responses.

### Data Storage

PostgreSQL accessed via Drizzle ORM. Schema includes `users`, `leads`, and `clients`. Type-safe queries are facilitated by Drizzle ORM and `drizzle-zod`. A repository pattern abstracts database operations. Data persistence for sessions, audit results, screenshots, and code quality uploads is implemented, primarily using Object Storage for large assets.

### Authentication & Authorization

Session-based authentication using `express-session` and `connect-pg-simple` with `bcryptjs` for password hashing. Role-based access control differentiates 'admin' and 'client' users. Admin users are seeded on startup via `server/seed.ts`.

### Core Features

-   **Client Portal:** Allows clients to view audit results, KPIs, and detailed findings.
-   **Admin Dashboard:** Provides tools for managing leads, clients, audit configurations, and system monitoring.
-   **Master Audit Configuration:** Manages 522 audit features across 31 sectors with detailed metadata.
-   **Scoring Guidelines System:** Defines rubrics for manual audit review scoring.
-   **Detection Issue Queue:** Tracks and manages audit feature detection issues.
-   **Test Validation System:** Ensures correctness of audit features.
-   **Reviewer Management System:** Manages external reviewers, tracks work logs, payments, and productivity.
-   **Code Quality Add-on:** Supports .zip uploads of Shopify themes, stored persistently in Object Storage, with duplicate detection and analysis across 6 categories.

## External Dependencies

### Platform Integrations

-   **Shopify Admin API:** Direct access token integration for connecting client Shopify stores, fetching comprehensive data with rate limit handling and pagination.
-   **Google Analytics 4 (GA4):** OAuth 2.0 integration for secure authentication, token refresh, property discovery, and fetching analytics metrics.

### Auto-Scoring Integrations

-   **Shopify Auto-Scorers:** Detects apps/tech-stacks and analyzes store data across numerous features.
-   **Google Lighthouse / PageSpeed Insights API:** Automates performance, accessibility, SEO, and best practices scoring.
-   **GA4 Analytics:** Provides conversion rate tracking, funnel analysis, and business intelligence metrics.
-   **BuiltWith API:** Detects tech stacks for various tools and services.
-   **Frontend Crawler:** Performs HTTP-based HTML analysis for accessibility, UX, and SEO.
-   **AI-Powered Scoring (Claude + MiniMax):** Fills scoring gaps using a dual-provider architecture with batch processing and structured JSON output.
-   **URL Validator:** Protects against SSRF by validating external URLs.

### Sector Agent Brain (AI Multi-Agent System)

A multi-agent AI system where each of 32 sectors has an AI agent for analyzing audit findings, communicating cross-sector insights, and generating a unified report with top opportunities and health scores.

### Self-Improving AI Audit Brain

A Claude-powered self-improving brain (`server/integrations/audit-brain.ts`) that automatically runs after every audit:
-   **Automatic Review:** Reviews all audit findings to verify scores, determine best data sources, and classify priority (high/medium/low).
-   **Score Adjustments:** Automatically corrects scores when evidence doesn't support the current score (respects manual overrides).
-   **Knowledge Learning:** Extracts patterns, scoring rules, data source preferences, and corrections from each audit into a persistent `brain_knowledge` table.
-   **Cross-Audit Memory:** Knowledge base grows with each audit — learned rules are injected into future AI prompts, making the brain smarter over time.
-   **Admin Feedback:** Admins can manually teach the brain via the "Teach Brain" interface, providing corrections and scoring rules.
-   **Zero Intervention:** Runs fully automatically as part of the audit pipeline after AI scoring completes.
-   **Dashboard:** Admin "AI Brain" panel shows 6 stats cards (Knowledge Base, Audits Reviewed, Recommendations, Avg Confidence, Source Mismatches, Source Corrections), 4 tabs (Reviews, Data Source Verification, Knowledge Base, Teach Brain), and DataSourceFeedbackForm for correcting integration sources.
-   **Knowledge Injection:** `getKnowledgeForScoring()` injects up to 100 high-confidence learnings into AI scorer prompts (Claude/MiniMax) so future audits benefit from past corrections and rules.
-   **Data Source Verification:** Brain validates correct integration per finding, auto-corrects mismatches (confidence ≥70%, validated against VALID_DATA_SOURCES whitelist), stores corrections as permanent knowledge entries.
-   **Database Tables:** `brain_knowledge` (learned patterns/rules), `brain_audit_reviews` (review results per audit, includes dataSourceMismatches, dataSourceVerification, dataSourceChanges columns).
-   **API Endpoints:** `/api/admin/brain/review/:auditId`, `/api/admin/brain/stats`, `/api/admin/brain/knowledge`, `/api/admin/brain/reviews`, `/api/admin/brain/feedback`, `/api/admin/brain/data-source-feedback`, `/api/admin/brain/reviews/:reviewId/verification`.
-   **Client Portal Integration:** `/api/client/audits/:auditId/brain-insights` serves brain recommendations to clients. Client portal "AI Insights" tab shows executive summary, high/medium/low priority recommendations with implementation guides, and sector-by-sector analytics.

### Competitive Audit Analyzer

A module for validating third-party audit reports against our own technology (`server/integrations/competitive-audit.ts`):
-   **PDF Upload & AI Vision Extraction:** Converts PDF pages to images via `pdftoppm`, sends to Claude Vision to extract structured claims (category, severity, recommendation, page number).
-   **Our Scan:** Runs Lighthouse, BuiltWith, and Frontend Crawler against the target URL to gather independent findings. When linked to an existing client, also fetches **Shopify Admin API** data (products, orders, revenue, customers, themes, apps, inventory) and **GA4 analytics** (traffic, sessions, conversions, channel breakdown, funnel, device analytics, top pages).
-   **Client Linking:** Optional `clientId` field links a competitive audit to an existing client record. When linked, the scan pulls data from all 5 integration sources (Shopify, GA4, Lighthouse, BuiltWith, Crawler) for comprehensive fact-checking. Without a client link, only external scanners (Lighthouse, BuiltWith, Crawler) are used.
-   **AI Comparison:** Claude compares extracted claims against our findings, producing claim-by-claim verdicts (verified/disputed/partially_true/not_assessed) with confidence scores and implementation recommendations (implement/skip/modify).
-   **Database Table:** `competitive_audits` (id, clientId, clientName, targetUrl, sourceCompany, status, extractedClaims, ourFindings, comparisonResults, summary, costUsd, etc.)
-   **API Endpoints:** `POST /api/admin/competitive-audits` (multipart upload + optional clientId), `GET /api/admin/competitive-audits`, `GET /api/admin/competitive-audits/:id`, `POST /api/admin/competitive-audits/:id/reanalyze`, `DELETE /api/admin/competitive-audits/:id`
-   **Admin UI:** "Audit Analyzer" under Intelligence group — upload form with client selector dropdown, list view with status polling, detail view with summary cards, data sources badges, Comparison/Claims/Our Findings/Executive Summary tabs, color-coded verdicts.

### Billing & Usage Tracking

Logs all integration API calls (Claude AI, MiniMax AI, Lighthouse/PageSpeed, BuiltWith, Shopify Admin API, GA4, Frontend Crawler) to `api_usage_logs` table, tracking costs and usage, with an Admin UI for monitoring.

### Spending Controls & Budget System

Enforced in `server/integrations/billing-tracker.ts` with hard limits checked before every AI API call:
-   **Per-audit cap:** $15.00 max total spend per audit
-   **Per-brain-review cap:** $8.00 max for brain review per audit
-   **Per-AI-scoring cap:** $10.00 max for AI scoring per audit
-   **Daily cap:** $50.00 max across all audits per day
-   **Monthly cap:** $500.00 max across all audits per month
-   **Duplicate prevention:** Brain review blocks if a completed review already exists for the audit (unless `forceRerun: true`)
-   **Concurrent run guard:** Blocks if a brain review is already running for the audit (with 90-minute stale timeout)
-   **Mid-batch circuit breaker:** Budget checked before each batch in both AI scorer and brain — stops gracefully with partial results if limit hit
-   **API Endpoint:** `GET /api/admin/billing/budget` returns current spend vs limits

### Sector Expertise System

A comprehensive PhD-level domain knowledge module (`server/integrations/sector-expertise.ts`) providing deep expertise across all 32+ e-commerce audit sectors. Each sector entry includes:
-   **Page Context:** Which URLs/pages to check for each feature type
-   **Best Data Sources:** Priority-ordered list of integrations to use (Shopify API, GA4, Lighthouse, BuiltWith, Frontend Crawler)
-   **Industry Benchmarks:** Specific metrics, conversion rates, and performance targets with citations
-   **Scoring Philosophy:** How to evaluate features in each sector (what constitutes score 0-4)
-   **Expert Knowledge:** Platform-specific deep knowledge (Shopify architecture, app ecosystem, technical details)
-   **Common Mistakes:** Scoring anti-patterns to avoid (e.g., scoring checkout 0 because it can't be crawled)
-   **Top Tools:** Named Shopify apps and third-party tools relevant to each sector

Integrated into: AI Scorer prompts (Claude/MiniMax), Audit Brain review system, auto-scorer evidence metadata. Every feature gets `checkedUrl` and `evidenceMethod` metadata from the centralized `getPageContextForFeature()` function.

### Third-Party Services

-   Anthropic Claude API (via Replit AI Integrations)
-   MiniMax M2.5 API
-   Nodemailer/SMTP2GO (for email notifications)