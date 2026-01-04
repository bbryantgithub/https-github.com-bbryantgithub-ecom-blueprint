# Econ Blueprint.AI - Wagon Wheel Strategy

## Evidence-First Audit Methodology

**CRITICAL: Every audit finding MUST have evidence to be scorable.**

### Evidence Requirements

For EVERY one of the 522 audit features, we must capture:
1. **Data Evidence** - The actual content/value found (not just "found" or "not found")
2. **Screenshot Proof** - Visual proof showing what was detected on the page/file
3. **Scoring Data** - Measurable values that determine pass/fail and score

### Detection Method Evidence Patterns

| Detection Method | Data Evidence | Screenshot |
|-----------------|---------------|------------|
| `_check_via_file_fetch` | Full file content (robots.txt, sitemap.xml, etc.) | Navigate to file URL, capture full page |
| `_check_via_scraper` | HTML snippet of matching element + selector used | Highlight/annotate element on page screenshot |
| `_check_via_builtwith` | Technology name, version, category from API | N/A (API data only) |
| `_check_pagespeed` | Metric value, score, display value from API | N/A (API data only) |
| `_check_technical` | Header values, response codes, SSL details | N/A (network data) |
| `_check_viewport` | Viewport dimensions, scroll behavior | Screenshot at mobile/desktop widths |
| `_check_behavioral` | Click/hover behavior results | Screenshot before/after interaction |
| `_check_page_analysis` | Content stats, word counts, link counts | Page section screenshot |

### Evidence Capture Implementation

```python
# Pattern for every check method:
result.evidence = {
    'raw_value': actual_detected_value,  # What was actually found
    'method': 'selector|api|file|etc',   # How it was detected
    'timestamp': time.time(),            # When detected
    'url': full_url_checked              # Where detected
}
result.screenshot = screenshot_path       # Visual proof
result.details = f"Found: {human_readable_summary}"
result.score = calculated_score           # Based on evidence
```

### Scoring Rules

- **Pass (100%)**: Element found with expected value/quality
- **Partial (50%)**: Element found but suboptimal (e.g., sitemap exists but invalid XML)
- **Fail (0%)**: Element not found or critical issues

## Overview

Econ Blueprint.AI is an interactive e-commerce business analysis platform that helps companies identify revenue opportunities through marginal gains across 21 business pillars. The application features a visual "Wagon Wheel" strategy using radar charts, an interactive gain simulator, financial projections, and lead capture functionality. Built as a marketing/sales tool, it enables prospects to simulate improvements across different business dimensions and request audits based on their customized scenarios.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React 18 with TypeScript
- Vite as build tool and dev server
- Wouter for client-side routing
- TanStack Query (React Query) for server state management
- Framer Motion for animations

**UI Framework:**
- Shadcn UI component library (Radix UI primitives)
- Tailwind CSS v4 with custom design tokens
- Custom fonts: Space Grotesk (display), Inter (sans), JetBrains Mono (mono)
- Recharts for data visualization (radar charts, area charts)

**Component Architecture:**
- Page-based routing with single home page (`/`)
- Feature-driven component organization in `/client/src/components`
- Reusable UI primitives in `/client/src/components/ui`
- Custom business components: BlueprintRadar, GainSimulator, FinancialProjection, LeadCaptureDialog
- Sticky metrics bar with scroll-based visibility

**State Management:**
- Local state for simulator interactions (useState)
- TanStack Query for API calls and server state
- React Hook Form with Zod validation for forms

### Backend Architecture

**Runtime & Framework:**
- Node.js with Express.js
- TypeScript with ES modules
- Development: tsx for hot reloading
- Production: esbuild bundled server

**API Design:**
- RESTful endpoints under `/api` prefix
- Lead capture: POST `/api/leads`
- Lead retrieval: GET `/api/leads`
- JSON request/response format
- Zod schema validation for request bodies

**Build Strategy:**
- Client and server built separately
- Client: Vite builds to `dist/public`
- Server: esbuild bundles to `dist/index.cjs`
- Allowlist bundling for specific dependencies to optimize cold starts
- Static file serving from built client directory

**Error Handling & Logging:**
- Custom logging middleware with timestamps
- Request/response logging for API endpoints
- Structured error responses with success flags

### Data Storage

**Database:**
- PostgreSQL via Drizzle ORM
- Connection pooling with `pg` library
- Schema-first approach with TypeScript types

**Schema Design:**
- `users` table: Admin and client authentication
  - Fields: id (UUID), username, password (bcrypt hashed), role (admin/client), email, createdAt
- `leads` table: Lead capture from simulator
  - Fields: id (serial), name, email, company, phone, currentRevenue, simulationSnapshot (JSONB), status (new/contacted/qualified/converted), notes, createdAt
  - Simulation snapshot stores: pillars array, marginalGain, effectiveGrowthPercentage, moneyLeftOnTable, optimizedRevenue
- `clients` table: Converted leads or manually added clients
  - Fields: id (serial), userId (links to users table for login), name, company, email, phone, linkedLeadId, notes, createdAt

**ORM Patterns:**
- Drizzle ORM with schema defined in `/shared/schema.ts`
- Type-safe queries using Drizzle query builder
- Shared schema between client and server via TypeScript
- Database migrations in `/migrations` directory
- Schema validation using drizzle-zod

**Storage Interface:**
- Repository pattern via `IStorage` interface
- `DatabaseStorage` implementation for PostgreSQL
- User methods: getUser, getUserByUsername, createUser, hasAnyAdmin
- Lead methods: createLead, getAllLeads, getLead, updateLeadStatus, updateLeadNotes
- Client methods: createClient, getAllClients, getClient, updateClient, deleteClient, convertLeadToClient

### Authentication & Authorization

**Admin Authentication:**
- Session-based auth with express-session and memorystore
- Password hashing with bcryptjs (10 rounds)
- Role-based access control (admin vs client roles)
- SESSION_SECRET required in production (fails fast if missing)

**Admin Endpoints:**
- POST `/api/admin/setup` - Create first admin (blocked after initial setup)
- POST `/api/admin/login` - Admin login with session creation
- POST `/api/admin/logout` - Session destruction
- GET `/api/admin/session` - Check authentication status

**Protected Admin Routes:**
- GET `/api/admin/leads` - List all leads with status
- PATCH `/api/admin/leads/:id/status` - Update lead status
- PATCH `/api/admin/leads/:id/notes` - Update lead notes
- POST `/api/admin/leads/:id/convert` - Convert lead to client
- GET/POST `/api/admin/clients` - List and create clients
- PATCH/DELETE `/api/admin/clients/:id` - Update and delete clients

**Client Authentication:**
- POST `/api/client/login` - Client login (requires client role)
- POST `/api/client/logout` - Client logout
- GET `/api/client/session` - Check client session and get client info

**Client Portal Endpoints:**
- GET `/api/client/audits` - List completed audits for the logged-in client
- GET `/api/client/audits/:id/summary` - Audit summary with sector breakdown, KPIs
- GET `/api/client/audits/:id/findings` - Findings with fix guidance from master features
- GET `/api/client/screenshots/*` - Serve screenshots (with ownership verification)

### Client Portal

**Location:** `/client`
- Login form with session management
- Audit list showing completed audits with scores/grades
- Audit detail view with KPI cards (score, passed, failed, critical issues)
- Sector breakdown with clickable cards to filter findings
- Findings list with pass/fail indicators and impact badges
- Finding detail dialog with fix guidance (definition, whyItMatters, expectedImpact, bestTools)
- Top recommendations tab for priority fixes
- Screenshots served with ownership verification (clients can only see their own audit evidence)

### Admin Dashboard

**Location:** `/admin`
- Login form with first-time setup mode
- Tabbed interface: Leads | Clients | Audits | Master Config | Issue Queue | Test Validator
- Leads table with status dropdown, notes dialog, convert action
- Client cards with add/edit/delete functionality
- Session-based authentication guard

### Master Audit Configuration

**Purpose:** Define and manage the 522 audit features across 31 sectors

**Schema:**
- `master_sectors` table: 31 audit sectors with weights and descriptions
  - Fields: id, sectorId, name, slug, description, weight, whyCritical, typicalImpact, featureCount, isActive, sortOrder
- `master_features` table: 522 audit features/checks
  - Fields: id, featureId, sectorId, name, definition, whyItMatters, typicalBenchmark (JSONB), expectedImpact (JSONB), bestTools (JSONB), detectionMethod (JSONB), tier (T1-AUTO/T2-ASSISTED/T3-MANUAL), maxScore, weight, requiresHumanReview, evidenceRequired, screenshotRequired, isActive

**API Endpoints:**
- GET/POST `/api/admin/master/sectors` - List and create sectors
- GET/PATCH/DELETE `/api/admin/master/sectors/:id` - Get, update, delete sector
- GET/POST `/api/admin/master/features` - List and create features
- GET/PATCH/DELETE `/api/admin/master/features/:id` - Get, update, delete feature
- POST `/api/admin/master/seed` - Seed data from Python definitions

**Feature Seeding:**
- Python definitions in `server/audit-tool/data/element_definitions.py`
- Export script: `server/audit-tool/export_definitions.py` generates JSON
- JSON output: `server/audit-tool/data/definitions.json`

### Detection Issue Queue

**Purpose:** Track and fix detection problems across audit features

**Schema:**
- `detection_issues` table: Track flagged findings that need detection fixes
  - Fields: id, findingId, featureId, auditId, targetUrl, issueType, status, description, expectedResult, actualResult, evidenceUrl, priority, assignedTo, fixNotes, resolvedAt, createdBy

**Issue Types:**
- false_positive, false_negative, no_data, inaccurate, timeout, other

**Status Pipeline:**
- flagged → confirmed → fix_pending → fixed → retest → resolved (or wont_fix)

**API Endpoints:**
- GET `/api/admin/issues` - List all issues
- GET `/api/admin/issues/stats` - Get issue counts by status
- GET `/api/admin/issues/status/:status` - Filter by status
- GET/POST `/api/admin/issues/:id` - Get or create issue
- PATCH `/api/admin/issues/:id` - Update issue
- PATCH `/api/admin/issues/:id/status` - Update issue status

### Test Validation System

**Purpose:** Validate all 522 audit tests work correctly with evidence capture

**Schema:**
- `validation_runs` table: Track batch test runs against target URLs
  - Fields: id, targetUrl, mode (quick/standard/thorough), status, triggeredBy, totalFeatures, featuresCompleted, featuresSuccessful, featuresFailed, featuresWithEvidence, validatedCount, coveragePercent, errorMessage, sectorFilter, startedAt, finishedAt, createdAt
- `validation_run_results` table: Individual test results per feature
  - Fields: id, runId, featureId, featureName, sectorId, sectorName, tier, executionStatus, resultStatus, evidenceStatus, testPassed, score, maxScore, screenshotPath, evidenceData (JSONB), errorMessage, executionTimeMs, accuracyFlag, iterationCount, lastTestedAt, refinementNotes
- `test_refinements` table: Track test improvements over time
  - Fields: id, featureId, refinementType, beforeState, afterState, notes, createdBy, createdAt

**Accuracy Flags:**
- unknown: Not yet reviewed
- validated: Test works correctly
- needs_fix: Detection logic requires improvement
- investigating: Under review

**API Endpoints:**
- GET/POST `/api/admin/validation-runs` - List and create runs
- GET `/api/admin/validation-runs/:id` - Get run with stats
- GET `/api/admin/validation-runs/:id/results` - Get results with filtering
- POST `/api/admin/validation-runs/:id/execute` - Execute validation run (async)
- PATCH `/api/admin/validation-runs/:runId/results/:resultId` - Update accuracy flag
- POST `/api/admin/validation-runs/:runId/results/:resultId/retest` - Mark for retest

**Admin Dashboard Tab:**
- "Test Validator" tab with validation run management
- Create new runs against target URLs
- View run progress with 6 KPI cards (total, executed, successful, with evidence, validated, needs fix)
- Filter results by execution status, accuracy flag, sector
- Change accuracy flags inline to track validation progress
- Re-test individual features

### External Dependencies

**Third-Party Services:**
- No active integrations currently implemented
- Dependencies suggest planned integrations:
  - OpenAI API (likely for AI-driven insights)
  - Google Generative AI
  - Stripe (payment processing)
  - Nodemailer (email notifications)
  - WebSocket support (ws package)

**Development Tools:**
- Replit-specific plugins:
  - `@replit/vite-plugin-cartographer` - code navigation
  - `@replit/vite-plugin-dev-banner` - dev environment indicator
  - `@replit/vite-plugin-runtime-error-modal` - error overlay
- Custom meta images plugin for OpenGraph/Twitter cards

**Asset Management:**
- Static assets in `/client/public`
- Background images in `/attached_assets/generated_images`
- Favicon support
- OpenGraph image auto-detection (PNG/JPG/JPEG)

**Build & Deployment:**
- Vite for frontend bundling with HMR
- esbuild for backend bundling
- Environment variables: DATABASE_URL, NODE_ENV, REPL_ID
- Optimized for Replit deployment with domain detection

**External Libraries:**
- Form validation: react-hook-form, zod, @hookform/resolvers
- Date handling: date-fns
- UI animations: framer-motion
- Charts: recharts
- Data tables: xlsx (for potential export features)
- Rate limiting: express-rate-limit
- CORS handling: cors
- Unique IDs: nanoid, uuid