# Econ Blueprint.AI - Design System

Use this document to replicate the design in another project (e.g., PRISM website).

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

### Chart Colors

| Token | HSL Value | Usage |
|-------|-----------|-------|
| Chart 1 | `180 100% 50%` | Cyan |
| Chart 2 | `210 100% 50%` | Blue |
| Chart 3 | `280 100% 60%` | Purple |
| Chart 4 | `30 100% 50%` | Orange |
| Chart 5 | `0 100% 60%` | Red |

---

## Typography

### Font Families

```css
--font-sans: 'Inter', sans-serif;        /* Body text */
--font-display: 'Space Grotesk', sans-serif; /* Headings */
--font-mono: 'JetBrains Mono', monospace;    /* Code/numbers */
```

### Google Fonts Import

```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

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
  --radius: 0.5rem;
}

body {
  font-family: 'Inter', sans-serif;
  background-color: hsl(222 47% 11%);
  background-image: radial-gradient(circle at 50% 0%, hsl(222 47% 15%), hsl(222 47% 11%));
  color: hsl(210 40% 98%);
}

h1, h2, h3, h4, h5, h6 {
  font-family: 'Space Grotesk', sans-serif;
  letter-spacing: -0.02em;
}
```

---

## Visual Effects

### Cyan Glow Effect

```css
/* Button glow */
.glow-button {
  box-shadow: 0 0 20px hsl(180 100% 50% / 0.3);
}

/* Strong glow (hover state) */
.glow-strong {
  box-shadow: 0 0 30px hsl(180 100% 50% / 0.5);
}

/* Pulsing dot */
.glow-pulse {
  background-color: hsl(180 100% 50%);
  box-shadow: 0 0 20px hsl(180 100% 50%);
  animation: pulse 2s infinite;
}
```

### Glassmorphism Cards

```css
.glass-card {
  background: hsl(222 47% 13% / 0.5);
  backdrop-filter: blur(12px);
  border: 1px solid hsl(180 100% 50% / 0.2);
  border-radius: 1.5rem;
  box-shadow: 0 0 50px hsl(180 100% 50% / 0.1);
}
```

### Gradient Backgrounds

```css
/* Radial glow from top */
.bg-glow {
  background-image: radial-gradient(circle at 50% 0%, hsl(222 47% 15%), hsl(222 47% 11%));
}

/* Cyan gradient text */
.text-gradient {
  background: linear-gradient(135deg, hsl(180 100% 50%), hsl(210 100% 50%));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
```

---

## Key Design Patterns

### 1. Buttons

```css
/* Primary CTA */
.btn-primary {
  background-color: hsl(180 100% 50%);
  color: hsl(222 47% 11%);
  padding: 0.75rem 2rem;
  border-radius: 0.5rem;
  font-weight: 600;
  box-shadow: 0 0 20px hsl(180 100% 50% / 0.3);
  transition: all 0.3s ease;
}

.btn-primary:hover {
  background-color: hsl(180 100% 45%);
  box-shadow: 0 0 30px hsl(180 100% 50% / 0.5);
}

/* Secondary/Ghost */
.btn-ghost {
  background: transparent;
  border: 1px solid hsl(217 32% 20%);
  color: hsl(210 40% 98%);
}
```

### 2. Cards with Border Glow

```css
.card-glow {
  background: hsl(222 47% 13% / 0.3);
  border: 1px solid hsl(255 255 255 / 0.05);
  border-radius: 1rem;
  padding: 1.5rem;
  transition: all 0.3s ease;
}

.card-glow:hover {
  border-color: hsl(180 100% 50% / 0.3);
  box-shadow: 0 0 30px hsl(180 100% 50% / 0.1);
}
```

### 3. Input Fields

```css
.input-field {
  background: hsl(217 32% 17%);
  border: 1px solid hsl(217 32% 20%);
  border-radius: 0.5rem;
  color: hsl(210 40% 98%);
  padding: 0.75rem 1rem;
}

.input-field:focus {
  border-color: hsl(180 100% 50%);
  outline: none;
  box-shadow: 0 0 0 3px hsl(180 100% 50% / 0.2);
}
```

---

## Component Library

This project uses **Shadcn UI** components with Tailwind CSS v4.

### Core UI Components Used

- Button, Card, Input, Label, Badge
- Dialog, Dropdown Menu, Popover
- Tabs, Accordion, Table
- Slider, Progress, Tooltip
- Radar Chart (Recharts)
- Area Chart (Recharts)

### Animation Library

- **Framer Motion** for page transitions and micro-interactions

---

## Key Page Sections

| Section | Description |
|---------|-------------|
| **Hero** | Full-screen with radar chart visualization, gradient background |
| **Gain Simulator** | Interactive slider for scenario modeling |
| **Financial Projections** | Area chart with gradient fill |
| **Use Cases** | Grid of icon cards with glow effects |
| **Lead Capture** | Glassmorphism form with cyan accents |

---

## How to Use in PRISM Project

1. **Copy the CSS variables** above into your main stylesheet
2. **Import the fonts** via Google Fonts link
3. **Install Tailwind CSS** + Shadcn UI for quick component setup
4. **Use the glow effects** for buttons and important elements
5. **Apply glassmorphism** to cards and modals

### Quick Setup Commands

```bash
# Install Tailwind CSS
npm install tailwindcss @tailwindcss/vite

# Install Shadcn UI components
npx shadcn@latest init
npx shadcn@latest add button card input
```

---

## File References

For detailed implementation, reference these files from this project:

- `client/src/index.css` - All CSS variables and base styles
- `client/src/pages/home.tsx` - Homepage layout
- `client/src/components/blueprint-radar.tsx` - Radar chart component
- `client/src/components/ui/` - All Shadcn components
