# Econ Blueprint.AI - Visual Design Reference

A frontend-only design guide for recreating this look in PRISM.

---

## Color Palette

### Primary Colors

| Name | HSL | Hex | Usage |
|------|-----|-----|-------|
| **Primary (Cyan)** | `180 100% 50%` | `#00FFFF` | CTAs, highlights, glows |
| **Background** | `222 47% 11%` | `#0F172A` | Dark navy base |
| **Card** | `222 47% 13%` | `#131C2E` | Elevated surfaces |
| **Foreground** | `210 40% 98%` | `#F8FAFC` | White text |
| **Muted Text** | `215 20% 65%` | `#94A3B8` | Secondary text |
| **Border** | `217 32% 20%` | `#1E293B` | Dividers, outlines |

### Accent Colors

| Name | HSL | Hex | Usage |
|------|-----|-----|-------|
| **Success** | `142 76% 36%` | `#22C55E` | Positive values, gains |
| **Warning** | `45 93% 47%` | `#EAB308` | Caution states |
| **Danger** | `350 89% 60%` | `#F43F5E` | Losses, alerts |

### Chart Colors

| # | HSL | Usage |
|---|-----|-------|
| 1 | `180 100% 50%` | Cyan |
| 2 | `210 100% 50%` | Blue |
| 3 | `280 100% 60%` | Purple |
| 4 | `30 100% 50%` | Orange |
| 5 | `0 100% 60%` | Red |

---

## Typography

### Fonts

| Type | Font Family | Usage |
|------|-------------|-------|
| **Display** | Space Grotesk | Headings, titles |
| **Body** | Inter | Paragraphs, UI text |
| **Mono** | JetBrains Mono | Numbers, data |

### Google Fonts Link

```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

---

## CSS Variables (Copy This)

```css
:root {
  --background: 222 47% 11%;
  --foreground: 210 40% 98%;
  --card: 222 47% 13%;
  --card-foreground: 210 40% 98%;
  --primary: 180 100% 50%;
  --primary-foreground: 222 47% 11%;
  --muted: 217 32% 17%;
  --muted-foreground: 215 20% 65%;
  --border: 217 32% 20%;
  --radius: 0.5rem;
}

body {
  font-family: 'Inter', sans-serif;
  background: hsl(222 47% 11%);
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

### 1. Cyan Glow

```css
/* Button glow */
.glow {
  box-shadow: 0 0 20px hsl(180 100% 50% / 0.3);
}

/* Hover - stronger glow */
.glow:hover {
  box-shadow: 0 0 30px hsl(180 100% 50% / 0.5);
}

/* Pulsing dot indicator */
.pulse-dot {
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  background: hsl(180 100% 50%);
  box-shadow: 0 0 20px hsl(180 100% 50%);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
```

### 2. Glassmorphism Card

```css
.glass-card {
  background: hsl(222 47% 13% / 0.5);
  backdrop-filter: blur(12px);
  border: 1px solid hsl(180 100% 50% / 0.2);
  border-radius: 1.5rem;
  box-shadow: 0 0 50px hsl(180 100% 50% / 0.1);
}
```

### 3. Gradient Text

```css
.gradient-text {
  background: linear-gradient(135deg, #00FFFF, #60A5FA);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
```

### 4. Selected/Active State

```css
.selected {
  border: 2px solid hsl(180 100% 50%);
  background: hsl(180 100% 50% / 0.1);
  box-shadow: 0 0 20px hsl(180 100% 50% / 0.2);
}
```

### 5. Infinite Scroll Animation

```css
@keyframes scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

.infinite-scroll {
  animation: scroll 40s linear infinite;
}
```

---

## Component Styling

### Primary Button

```css
.btn-primary {
  background: hsl(180 100% 50%);
  color: hsl(222 47% 11%);
  padding: 0.75rem 2rem;
  border-radius: 0.5rem;
  font-weight: 600;
  box-shadow: 0 0 20px hsl(180 100% 50% / 0.3);
}

.btn-primary:hover {
  background: hsl(180 100% 45%);
  box-shadow: 0 0 30px hsl(180 100% 50% / 0.5);
}
```

### Ghost/Outline Button

```css
.btn-ghost {
  background: transparent;
  border: 1px solid hsl(255 255 255 / 0.1);
  color: hsl(210 40% 98%);
  padding: 0.75rem 2rem;
  border-radius: 0.5rem;
}

.btn-ghost:hover {
  background: hsl(255 255 255 / 0.05);
}
```

### Card with Hover Glow

```css
.card {
  background: hsl(222 47% 13% / 0.3);
  border: 1px solid hsl(255 255 255 / 0.05);
  border-radius: 1rem;
  padding: 1.5rem;
  transition: all 0.3s ease;
}

.card:hover {
  border-color: hsl(180 100% 50% / 0.3);
  box-shadow: 0 0 30px hsl(180 100% 50% / 0.1);
}
```

### Input Field

```css
.input {
  background: hsl(217 32% 17%);
  border: 1px solid hsl(217 32% 20%);
  border-radius: 0.5rem;
  color: hsl(210 40% 98%);
  padding: 0.75rem 1rem;
}

.input:focus {
  border-color: hsl(180 100% 50%);
  outline: none;
  box-shadow: 0 0 0 3px hsl(180 100% 50% / 0.2);
}
```

### Badge/Tag

```css
.badge {
  background: hsl(180 100% 50% / 0.1);
  border: 1px solid hsl(180 100% 50% / 0.3);
  color: hsl(180 100% 50%);
  padding: 0.25rem 1rem;
  border-radius: 9999px;
  font-size: 0.875rem;
}
```

---

## Page Layout Sections

### Hero Section Pattern

- Full-width with centered content
- Badge at top (e.g., "eCommerce Growth Intelligence")
- Large headline with gradient text accent
- Muted subtext paragraph
- Two buttons: Primary CTA + Ghost secondary
- Logo scroll bar below

### Section Pattern

- Dark semi-transparent background (`bg-black/40`)
- Top/bottom border (`border-white/5`)
- Icon + heading inline
- Muted description text
- Content grid below

### Card Grid

- 2 columns on mobile, 4 on desktop
- Gap of 1rem
- Cards with hover glow effect

---

## Key Visual Patterns Used

1. **Dark mode only** - Navy blue backgrounds throughout
2. **Cyan accent** - Electric cyan (#00FFFF) as the signature color
3. **Glassmorphism** - Frosted glass effect on modals and featured cards
4. **Subtle glows** - Cyan shadows on buttons and active states
5. **Gradient text** - Cyan-to-blue gradients on key headlines
6. **Rounded corners** - 0.5rem default, 1.5rem for large cards
7. **Subtle borders** - White at 5-10% opacity for separation
8. **Smooth transitions** - 300ms ease on all interactive elements

---

## Quick Reference: Tailwind Classes

If using Tailwind CSS, these classes match the design:

```
Background:     bg-[#0F172A]
Card:           bg-[#131C2E]/50 backdrop-blur-xl
Primary:        bg-cyan-400 text-slate-900
Text:           text-slate-50
Muted text:     text-slate-400
Border:         border-white/5 or border-cyan-400/20
Glow:           shadow-[0_0_20px_rgba(0,255,255,0.3)]
Rounded:        rounded-lg (cards), rounded-full (badges)
```
