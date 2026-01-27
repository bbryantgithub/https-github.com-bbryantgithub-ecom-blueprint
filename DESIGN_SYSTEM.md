# Econ Blueprint.AI - Complete Design & Functionality Reference

Use this document to replicate the design AND functionality in another project (e.g., PRISM website).

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Color Palette](#color-palette)
3. [Typography](#typography)
4. [CSS Variables](#css-variables)
5. [Visual Effects](#visual-effects)
6. [Core Functionality](#core-functionality)
7. [Page Sections](#page-sections)
8. [Key Components](#key-components)
9. [Data Models](#data-models)
10. [API Endpoints](#api-endpoints)
11. [Tech Stack](#tech-stack)
12. [File References](#file-references)

---

## Project Overview

**Econ Blueprint.AI** is an interactive e-commerce business analysis platform that:

- Audits websites against **522 features** across **31 sectors**
- Uses a visual "Wagon Wheel" radar chart to show sector performance
- Provides an **interactive gain simulator** for scenario modeling
- Calculates **financial projections** (revenue, margins, profit)
- Captures leads with **simulation snapshots** attached
- Delivers a **client portal** with detailed audit results and fix roadmaps

**Target Audience:** E-commerce business owners wanting to identify revenue growth opportunities

---

## Color Palette

### Primary Colors (HSL Format)

| Token | HSL Value | Hex Equivalent | Usage |
|-------|-----------|----------------|-------|
| **Primary** | `180 100% 50%` | `#00FFFF` | Electric Cyan - CTAs, highlights, glows |
| **Background** | `222 47% 11%` | `#0F172A` | Dark navy blue base |
| **Card** | `222 47% 13%` | `#131C2E` | Elevated surfaces |
| **Foreground** | `210 40% 98%` | `#F8FAFC` | White text |
| **Muted** | `215 20% 65%` | `#94A3B8` | Secondary text |
| **Border** | `217 32% 20%` | `#1E293B` | Subtle dividers |
| **Secondary** | `217 32% 17%` | `#1E293B` | Secondary buttons |

### Semantic Colors

| Token | HSL Value | Usage |
|-------|-----------|-------|
| **Success/Green** | `142 76% 36%` | Positive metrics, gains |
| **Warning/Yellow** | `45 93% 47%` | Caution, moderate state |
| **Danger/Rose** | `350 89% 60%` | Money left on table, losses |

### Chart Colors (for Recharts)

| Token | HSL Value | Usage |
|-------|-----------|-------|
| Chart 1 | `180 100% 50%` | Cyan (primary data) |
| Chart 2 | `210 100% 50%` | Blue |
| Chart 3 | `280 100% 60%` | Purple |
| Chart 4 | `30 100% 50%` | Orange |
| Chart 5 | `0 100% 60%` | Red |

---

## Typography

### Font Families

```css
--font-sans: 'Inter', sans-serif;            /* Body text, UI */
--font-display: 'Space Grotesk', sans-serif; /* Headings, titles */
--font-mono: 'JetBrains Mono', monospace;    /* Code, numbers, data */
```

### Google Fonts Import

```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

### Typography Scale

| Element | Font | Size | Weight |
|---------|------|------|--------|
| H1 (Hero) | Space Grotesk | 5xl-7xl | Bold |
| H2 (Section) | Space Grotesk | 2xl-3xl | Bold |
| H3 (Card title) | Space Grotesk | xl | Semibold |
| Body | Inter | base | Regular |
| Small/Caption | Inter | sm | Regular |
| Data/Numbers | JetBrains Mono | varies | Medium |

---

## CSS Variables (Copy to your project)

```css
:root {
  /* Dark Blueprint Theme */
  --background: 222 47% 11%;
  --foreground: 210 40% 98%;
  --card: 222 47% 13%;
  --card-foreground: 210 40% 98%;
  --primary: 180 100% 50%;
  --primary-foreground: 222 47% 11%;
  --secondary: 217 32% 17%;
  --secondary-foreground: 210 40% 98%;
  --muted: 217 32% 17%;
  --muted-foreground: 215 20% 65%;
  --accent: 180 100% 50%;
  --accent-foreground: 222 47% 11%;
  --border: 217 32% 20%;
  --input: 217 32% 20%;
  --ring: 180 100% 50%;
  --destructive: 0 62% 30%;
  --destructive-foreground: 210 40% 98%;
  --radius: 0.5rem;
  
  /* Chart colors */
  --chart-1: 180 100% 50%;
  --chart-2: 210 100% 50%;
  --chart-3: 280 100% 60%;
  --chart-4: 30 100% 50%;
  --chart-5: 0 100% 60%;
}

body {
  font-family: 'Inter', sans-serif;
  background-color: hsl(222 47% 11%);
  background-image: radial-gradient(circle at 50% 0%, hsl(222 47% 15%), hsl(222 47% 11%));
  color: hsl(210 40% 98%);
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3, h4, h5, h6 {
  font-family: 'Space Grotesk', sans-serif;
  letter-spacing: -0.02em;
}
```

---

## Visual Effects

### 1. Cyan Glow Effect

```css
/* Button glow */
.glow-button {
  box-shadow: 0 0 20px hsl(180 100% 50% / 0.3);
}

/* Strong glow (hover state) */
.glow-strong {
  box-shadow: 0 0 30px hsl(180 100% 50% / 0.5);
}

/* Pulsing indicator dot */
.glow-pulse {
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  background-color: hsl(180 100% 50%);
  box-shadow: 0 0 20px hsl(180 100% 50%);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
```

### 2. Glassmorphism Cards

```css
.glass-card {
  background: hsl(222 47% 13% / 0.5);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid hsl(180 100% 50% / 0.2);
  border-radius: 1.5rem;
  box-shadow: 0 0 50px hsl(180 100% 50% / 0.1);
}

/* Hover state */
.glass-card:hover {
  border-color: hsl(180 100% 50% / 0.4);
  box-shadow: 0 0 60px hsl(180 100% 50% / 0.15);
}
```

### 3. Gradient Text

```css
.text-gradient {
  background: linear-gradient(135deg, hsl(180 100% 50%), hsl(210 100% 70%));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
```

### 4. Infinite Logo Scroll Animation

```css
@keyframes infinite-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

.animate-infinite-scroll {
  animation: infinite-scroll 40s linear infinite;
}
```

### 5. Selected State Indicator

```css
/* Active scenario/card selection */
.selected-state {
  border: 2px solid hsl(180 100% 50%);
  background: hsl(180 100% 50% / 0.1);
  box-shadow: 0 0 20px hsl(180 100% 50% / 0.2);
}
```

---

## Core Functionality

### 1. Growth Flywheel Simulator

**What it does:** Allows users to model different optimization scenarios and see projected financial impact.

**Scenarios:**

| ID | Name | Label | Growth Multiplier |
|----|------|-------|-------------------|
| `current` | Current State | As-Is | 0% |
| `conservative` | Quick Wins | +15% | +15% revenue |
| `moderate` | Optimized | +40% | +40% revenue |
| `aggressive` | Full Potential | +60% | +60% revenue |

**Key Logic (from `simulator-data.ts`):**

```typescript
// Calculate revenue based on pillar scores
const overallScore = pillars.reduce((a, p) => a + p.score, 0) / pillars.length;
const scoreImprovement = Math.max(0, overallScore - 48); // baseline 48
const pillarFactor = scoreImprovement / (95 - 48); // max 95
const revenueMultiplier = 1 + (pillarFactor * 0.60); // max 60% growth
const annualRevenue = baseRevenue * revenueMultiplier;
```

**Auto-cycling:** Scenarios auto-cycle every 3 seconds when "playing"

### 2. Business Pillars (21 Categories)

```typescript
const BASELINE_PILLARS = [
  { name: "Checkout", score: 42, category: "Conversion" },
  { name: "Site Speed", score: 35, category: "Tech" }, 
  { name: "SEO", score: 48, category: "Traffic" },
  { name: "Email", score: 52, category: "Retention" },
  { name: "Payments", score: 65, category: "Ops" },
  { name: "Service", score: 55, category: "Ops" },
  { name: "Retention", score: 38, category: "Retention" },
  { name: "PPC", score: 50, category: "Traffic" },
  { name: "Social", score: 58, category: "Traffic" },
  { name: "Content", score: 45, category: "Brand" },
  { name: "CRO", score: 32, category: "Conversion" },
  { name: "Logistics", score: 62, category: "Ops" },
  { name: "Product", score: 68, category: "Brand" },
  { name: "Pricing", score: 55, category: "Strategy" },
  { name: "Mobile", score: 38, category: "Tech" }, 
  { name: "Marketplaces", score: 42, category: "Sales" },
  { name: "Affiliates", score: 28, category: "Sales" },
  { name: "Loyalty", score: 35, category: "Retention" },
  { name: "Reviews", score: 58, category: "Brand" },
  { name: "Data/Analytics", score: 48, category: "Strategy" },
  { name: "Tech Stack", score: 52, category: "Tech" },
];
```

**Categories:** Conversion, Traffic, Retention, Ops, Brand, Tech, Strategy, Sales

### 3. KPI Calculations

```typescript
interface KPIResult {
  revenue: number;           // Annual revenue projection
  traffic: number;           // Monthly traffic
  conversionRate: number;    // Percentage
  roas: number;              // Return on Ad Spend
  overallScore: number;      // Average pillar score
  grossProfit: number;
  netProfit: number;
  grossMargin: number;       // Percentage
  netMargin: number;         // Percentage
  cogsPercent: number;       // Cost of Goods Sold %
  marketingPercent: number;  // Marketing spend %
  opsPercent: number;        // Operations cost %
  potentialRevenue: number;  // Maximum achievable
  dailyOpportunityCost: number; // Daily money left on table
}
```

### 4. Lead Capture with Simulation Snapshot

**Form Fields:**
- Name (required)
- Email (required)  
- Company (required)
- Phone (optional)
- Website URL (required)

**Attached Data:**
```typescript
simulationSnapshot: {
  pillars: Array<{ name: string; score: number; category: string }>;
  marginalGain: number;
  effectiveGrowthPercentage: number;
  moneyLeftOnTable: number;
  optimizedRevenue: number;
}
```

### 5. Client Portal Features

- View completed audit results
- Radar chart showing sector scores
- Detailed findings with screenshots
- Fix instructions with time estimates
- Costs displayed in ZAR (South African Rand)

---

## Page Sections

### Homepage Structure (in order)

| Section | Component | Description |
|---------|-----------|-------------|
| **Header** | `SiteHeader` | Fixed navigation with logo |
| **Hero** | Inline | Badge, headline, subtext, 2 CTAs |
| **Logo Scroll** | `InfiniteLogoScroll` | Auto-scrolling client logos |
| **Origin Story** | `BlueprintOriginStory` | Company narrative section |
| **Simulator** | `ScenarioSimulator` | Interactive growth calculator |
| **Radar Chart** | `BlueprintRadar` | Visual pillar performance |
| **P&L Analyzer** | `PNLAnalyzer` | Profit/loss breakdown |
| **P&L Transform** | `PNLTransformation` | Before/after comparison |
| **Margin Levers** | `MarginLevers` | Cost optimization sliders |
| **Flywheel** | `FlywheelComparison` | Growth engine visualization |
| **Use Cases** | `UseCasesSection` | Industry-specific examples |
| **Conversion Truth** | `ConversionTruth` | Conversion optimization story |
| **Tech Stack** | `TechStackSection` | Platform capabilities |
| **Lead Capture** | `LeadCaptureDialog` | Form modal for audit requests |
| **Footer** | `SiteFooter` | Links and copyright |

---

## Key Components

### Interactive Components

| Component | File | Purpose |
|-----------|------|---------|
| `ScenarioSimulator` | `scenario-simulator.tsx` | Scenario selection + KPI display |
| `BlueprintRadar` | `blueprint-radar.tsx` | Recharts RadarChart for pillar scores |
| `PNLAnalyzer` | `pnl-analyzer.tsx` | Profit analysis with area charts |
| `FlywheelComparison` | `flywheel-comparison.tsx` | Side-by-side comparison slider |
| `LeadCaptureDialog` | `lead-capture-dialog.tsx` | Form modal with react-hook-form |
| `GainSimulator` | `gain-simulator.tsx` | Slider for optimization level |

### Display Components

| Component | File | Purpose |
|-----------|------|---------|
| `FinancialProjection` | `financial-projection.tsx` | Revenue projection chart |
| `MarginLevers` | `margin-levers.tsx` | Cost breakdown visualization |
| `StickyMetricsBar` | `sticky-metrics-bar.tsx` | Fixed KPI display bar |
| `ServicesTimeline` | `services-timeline.tsx` | Process/timeline display |

### UI Primitives (Shadcn)

Located in `client/src/components/ui/`:
- Button, Card, Input, Label, Badge
- Dialog, Dropdown Menu, Popover, Tooltip
- Tabs, Accordion, Table, Slider
- Progress, Skeleton, Separator

---

## Data Models

### Lead (Database Schema)

```typescript
interface Lead {
  id: number;
  name: string;
  email: string;
  company: string;
  phone?: string;
  websiteUrl: string;
  currentRevenue?: number;
  simulationSnapshot?: JSON; // Pillar data at time of submission
  status: 'new' | 'contacted' | 'qualified' | 'converted';
  createdAt: Date;
}
```

### Client (Converted Lead)

```typescript
interface Client {
  id: number;
  leadId: number;
  userId: number;
  companyName: string;
  websiteUrl: string;
  auditStatus: 'pending' | 'in_progress' | 'completed';
  createdAt: Date;
}
```

### User (Authentication)

```typescript
interface User {
  id: number;
  username: string;
  password: string; // hashed with bcrypt
  role: 'admin' | 'client';
  createdAt: Date;
}
```

---

## API Endpoints

### Public Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/leads` | Submit lead capture form |
| GET | `/api/health` | Health check |

### Admin Endpoints (Authenticated)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/leads` | List all leads |
| PATCH | `/api/admin/leads/:id` | Update lead status |
| GET | `/api/admin/clients` | List all clients |
| POST | `/api/admin/clients` | Create client from lead |

### Client Portal Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/client/audit` | Get client's audit results |
| GET | `/api/client/screenshots/:id` | Secure screenshot access |

---

## Tech Stack

### Frontend

| Package | Version | Purpose |
|---------|---------|---------|
| React | 18.x | UI framework |
| TypeScript | 5.x | Type safety |
| Vite | 7.x | Build tool |
| Wouter | - | Client routing |
| TanStack Query | 5.x | Server state management |
| Tailwind CSS | 4.x | Styling |
| Shadcn UI | - | Component library |
| Recharts | - | Charts (Radar, Area) |
| Framer Motion | - | Animations |
| React Hook Form | - | Form handling |
| Zod | - | Validation |

### Backend

| Package | Version | Purpose |
|---------|---------|---------|
| Node.js | 20.x | Runtime |
| Express | 4.x | HTTP server |
| TypeScript | 5.x | Type safety |
| Drizzle ORM | - | Database queries |
| PostgreSQL | - | Database |
| bcryptjs | - | Password hashing |
| express-session | - | Session auth |

---

## File References

### Core Design Files

```
client/src/index.css          - All CSS variables and base styles
client/src/lib/simulator-data.ts - Pillar data and KPI calculations
```

### Page Files

```
client/src/pages/home.tsx     - Public homepage
client/src/pages/admin.tsx    - Admin dashboard
client/src/pages/client.tsx   - Client portal
client/src/pages/login.tsx    - Authentication
```

### Key Component Files

```
client/src/components/scenario-simulator.tsx  - Main simulator
client/src/components/blueprint-radar.tsx     - Radar chart
client/src/components/lead-capture-dialog.tsx - Lead form
client/src/components/pnl-analyzer.tsx        - P&L charts
client/src/components/flywheel-comparison.tsx - Comparison slider
```

### Backend Files

```
server/routes.ts              - All API endpoints
server/storage.ts             - Database interface
shared/schema.ts              - Drizzle schema + Zod validation
```

---

## Quick Setup for PRISM

### 1. Install Core Dependencies

```bash
npm install react react-dom typescript vite
npm install tailwindcss @tailwindcss/vite
npm install framer-motion recharts
npm install react-hook-form @hookform/resolvers zod
npm install @tanstack/react-query wouter
```

### 2. Install Shadcn UI

```bash
npx shadcn@latest init
npx shadcn@latest add button card input dialog badge slider tabs
```

### 3. Copy CSS Variables

Copy the `:root` block from the CSS Variables section into your main stylesheet.

### 4. Import Fonts

Add the Google Fonts link to your `index.html`.

### 5. Reuse Components

Copy any components you need from `client/src/components/` and adjust imports.

---

## Design Principles Summary

1. **Dark theme** with navy blue backgrounds
2. **Electric cyan** as the primary accent color
3. **Glassmorphism** for elevated cards
4. **Glow effects** on interactive elements
5. **Data-driven** visualizations with Recharts
6. **Smooth animations** with Framer Motion
7. **Responsive** mobile-first design
8. **Accessible** color contrast ratios
