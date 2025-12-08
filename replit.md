# Econ Blueprint.AI - Wagon Wheel Strategy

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
- `users` table: Authentication/authorization (currently unused but scaffolded)
  - Fields: id (UUID), username, password
- `leads` table: Lead capture from simulator
  - Fields: id (serial), name, email, company, phone, currentRevenue, simulationSnapshot (JSONB), createdAt
  - Simulation snapshot stores: pillars array, marginalGain, effectiveGrowthPercentage, moneyLeftOnTable, optimizedRevenue

**ORM Patterns:**
- Drizzle ORM with schema defined in `/shared/schema.ts`
- Type-safe queries using Drizzle query builder
- Shared schema between client and server via TypeScript
- Database migrations in `/migrations` directory
- Schema validation using drizzle-zod

**Storage Interface:**
- Repository pattern via `IStorage` interface
- `DatabaseStorage` implementation for PostgreSQL
- Methods: getUser, getUserByUsername, createUser, createLead, getAllLeads

### Authentication & Authorization

**Current State:**
- User schema exists but authentication is not implemented
- Scaffolding for future passport-local integration (dependencies installed)
- Lead submission endpoints are currently open (no auth required)

**Future Architecture:**
- Session-based auth with express-session
- Password hashing (bcrypt in dependencies)
- Passport.js for authentication strategy
- PostgreSQL session store via connect-pg-simple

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