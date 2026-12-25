# Tracero Design System

A comprehensive guide for maintaining visual consistency across the Tracero application.

---

## Table of Contents

1. [Overview](#overview)
2. [Typography](#typography)
3. [Color System](#color-system)
4. [Gradients & Color Flow](#gradients--color-flow)
5. [Spacing & Sizing](#spacing--sizing)
6. [Components](#components)
7. [Page Layouts](#page-layouts)
8. [Forms](#forms)
9. [Animations](#animations)
10. [Dark Mode](#dark-mode)
11. [Quick Reference](#quick-reference)

---

## Overview

Tracero's design system is built on:
- **Tailwind CSS v4** with CSS custom properties
- **shadcn/ui** component library
- **Slate color palette** as the neutral foundation
- **Three brand colors**: Primary (Indigo), Secondary (Teal), Accent (Violet)

### Design Philosophy
- Clean, modern aesthetic. Restraint over decoration.
- Color is signal, not ornament — see the **Color Budget** rule below
- Clear visual hierarchy through color, spacing, and typography
- Consistent patterns across all pages
- Mobile-first; desktop layouts are progressive enhancement

---

## Color Budget — strict rule

Adopted in the dashboard redesign (2026-04-12) and expense-tracker redesign (2026-04-18). Carried into all new feature pages.

| Token | Use ONLY for |
|---|---|
| `--success` | Income amounts, positive balance, on-pace cue, owed-to-you |
| `--error` | Overspent state, you-owe, errors |
| `--warning` | Budget watch chip (≥70% used, <100%) |
| `--primary` | Interactive: progress bar fills, CTAs, edit/add icons, active nav |
| `--primary-lite` | Branded icon backgrounds (e.g. wallet icon on its tile) |
| `--grey-x100` | Neutral icon backgrounds, footer action zones, inner surfaces |
| `--border`, `--muted-foreground`, `--foreground` | Everything else |

### Forbidden
- Gradient fills on financial cards (replace with solid `--primary` or `--error`)
- Per-metric accent colors on static values (e.g. blue "balance" + orange "spent" — pick one or none)
- Colored card backgrounds (use `--card` + `--border`)
- Status badges that exist when there's nothing to flag — only show when it's actionable

---

## Typography Scale (6 sizes + 1 exception)

Documented at the top of redesigned pages. Applied uniformly.

| Class | px | Use |
|---|---|---|
| `text-[10px]` | 10 | Uppercase section labels, timestamps, micro-meta |
| `text-xs` | 12 | Meta, captions, small secondary text |
| `text-sm` | 14 | Body, button labels, primary row text |
| `text-base` | 16 | Emphasized body, sheet titles |
| `text-2xl` | 24 | Glance values, secondary hero numbers |
| `text-3xl` | 30 | Page H1, mobile budget hero |
| `text-4xl` | 36 | Desktop budget hero (single intentional exception) |

Headings use `font-heading` (Manrope). Body uses `font-sans` (Inter). Both are below.

---

## Button Scale (3 sizes)

| Class | Use |
|---|---|
| `h-7 w-7` | Icon buttons (nav, edit, confirm, cancel, delete) |
| `h-8 px-3` | Compact text actions (`+ Allocate`, `+ Expense`, month-nav text) |
| `h-14 w-14` | Mobile FAB |

Standard shadcn `<Button>` heights `h-10` / `h-12` are reserved for **form inputs and primary form-submit buttons** (e.g. inside dialogs/sheets). Don't use them for inline page actions.

---

## Two-row Confirm Cluster

Used inline anywhere a destructive or commit action needs a beat of confirmation. Pattern shipped in the expense tracker (Allocate / Delete).

```
   ALLOCATE?      ← text-[10px] font-extrabold uppercase tracking-wider, foreground
   [✓]   [✗]     ← w-6 h-6 icon buttons, gap-2 between
```

Label changes per action: "Allocate?", "Delete?", "Save?", "Set?", "Update?". Always title-case + question mark, no period.

---

## Typography

### Font Stack

| Purpose | Font Family | Usage |
|---------|-------------|-------|
| **Everything** | `Wanted Sans Std` | One variable file, weights 400 to 1000. Tabular figures, so amounts line up |
| **Currency symbols** | `Tracero Currency` | A small file for signs Wanted Sans lacks (৳), so they look the same on every phone |
| **Decorative** | `Kalam` | Handwritten notes on the landing page only |

All self-hosted in `client/public/fonts`.


---

## Color System

### Brand Colors

| Name | Hex | Tailwind | Usage |
|------|-----|----------|-------|
| **Primary** | `#6366F1` | `indigo-500` | Main actions, links, primary buttons |
| **Primary Lite** | `#EEF2FF` | `indigo-50` | Light backgrounds, hover states |
| **Secondary** | `#0F766E` | `teal-700` | Supporting elements, success accents |
| **Secondary Lite** | `#CCFBF1` | `teal-100` | Light teal backgrounds |
| **Accent** | `#7C3AED` | `violet-600` | Highlights, CTAs, hover states |

### Neutral Colors (Slate Palette)

| Name | Hex | Tailwind | Usage |
|------|-----|----------|-------|
| **Foreground** | `#0F172A` | `slate-900` | Primary text |
| **Muted Foreground** | `#64748B` | `slate-500` | Secondary text, placeholders |
| **Grey** | `#1E293B` | `slate-800` | Dark sections (footer) |
| **Grey-x100** | `#F1F5F9` | `slate-100` | Section backgrounds |
| **Grey-x200** | `#E2E8F0` | `slate-200` | Borders, dividers |
| **Grey-x300** | `#CBD5E1` | `slate-300` | Subtle borders |
| **Muted** | `#F8FAFC` | `slate-50` | Input backgrounds, cards |
| **Background** | `#FFFFFF` | `white` | Page background |

### Semantic Colors

| Name | Hex | Tailwind | Usage |
|------|-----|----------|-------|
| **Success** | `#047857` | `emerald-700` | Income, owed to you |
| **Success Lite** | `#D1FAE5` | `emerald-100` | Success backgrounds |
| **Error** | `#DC2626` | `red-600` | Errors, over budget, you owe |
| **Error Lite** | `#FEE2E2` | `red-100` | Error backgrounds |
| **Warning** | `#B45309` | `amber-700` | Overdue, behind |
| **Info** | `#0EA5E9` | `sky-500` | Information, tips |

Light mode uses the darker steps so small amounts and labels stay readable on white. Dark mode keeps the 400 steps.

### Chart Colors
```css
--chart-1: #6366F1;  /* indigo-500, spending */
--chart-2: #0D9488;  /* teal-600, income */
--chart-3: #8B5CF6;  /* violet-500 */
--chart-4: #10B981;  /* emerald-500 */
--chart-5: #EC4899;  /* pink-500 */
```

---

## Gradients & Color Flow

### Page-Specific Gradients

| Component | Gradient | Direction | Purpose |
|-----------|----------|-----------|---------|
| **Navbar** | `from-primary to-accent` | `→` (right) | Brand identity bar |
| **Signin Left Panel** | `from-primary via-accent to-secondary` | `↘` (br) | Welcome visual |
| **Signup Left Panel** | `from-secondary via-primary to-accent` | `↘` (br) | Reversed for variety |
| **CTA Section** | `from-primary to-accent` | `→` (right) | Call-to-action block |
| **Footer** | `bg-grey` | Solid | Dark anchor |

### Gradient Classes
```jsx
// Navbar
className="bg-gradient-to-r from-primary to-accent"

// Auth pages (decorative panel)
className="bg-gradient-to-br from-primary via-accent to-secondary"

// Hero section subtle gradient
className="bg-gradient-to-br from-primary/5 via-background to-secondary/5"

// Benefits section
className="bg-gradient-to-br from-primary/5 via-grey-x100 to-secondary/5"
```

### Decorative Blobs
Use for depth and visual interest on gradient sections:
```jsx
<div className="absolute top-20 left-20 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
<div className="absolute bottom-20 right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
```

---

## Spacing & Sizing

### Border Radius Scale
```css
--radius: 0.625rem;        /* 10px - base */
--radius-sm: 6px;
--radius-md: 8px;
--radius-lg: 10px;         /* default */
--radius-xl: 14px;
--radius-2xl: 18px;
--radius-3xl: 26px;
```

### Common Patterns
```jsx
// Buttons
className="rounded-lg"     // Standard
className="rounded-xl"     // Larger buttons

// Cards
className="rounded-xl"     // Standard cards
className="rounded-2xl"    // Feature cards
className="rounded-3xl"    // Hero elements

// Inputs
className="rounded-lg"     // All form inputs
```

### Section Padding
```jsx
// Standard sections
className="py-20 lg:py-28 px-6"

// Hero sections
className="py-16 lg:py-24 px-6 lg:px-12"

// CTA sections
className="py-16 lg:py-20 px-6"
```

---

## Components

### Buttons

#### Primary Button
```jsx
<Button className="bg-primary hover:bg-accent rounded-lg shadow-md transition-all duration-200">
  Action
</Button>
```

#### Secondary/Outline Button
```jsx
<Button variant="outline" className="border-2 border-border hover:bg-muted rounded-lg">
  Secondary
</Button>
```

#### Ghost Button (Navbar)
```jsx
<Button variant="ghost" className="text-primary-foreground/90 hover:text-primary-foreground hover:bg-white/10">
  Link
</Button>
```

### Cards

#### Standard Card
```jsx
<Card className="bg-card rounded-xl shadow-lg border border-border/50">
  <CardHeader>...</CardHeader>
  <CardContent>...</CardContent>
</Card>
```

#### Responsive Card (Auth pages)
```jsx
<Card className="border-0 shadow-none xl:shadow-xl xl:border xl:border-border">
```

#### Feature Card Accents
```jsx
// Goal Tracker
className="from-success/5 to-card hover:from-success/10"

// Expense Tracker
className="from-primary/5 to-card hover:from-primary/10"

// IOU Tracker
className="from-error/5 to-card hover:from-error/10"
```

### Inputs

#### Standard Input
```jsx
<Input className="h-12 bg-muted border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg" />
```

#### Input with Icon
```jsx
<FormLabel className="text-foreground font-medium flex items-center gap-2">
  <MdOutlineEmail className="text-muted-foreground" />
  Email
</FormLabel>
```

### Error Messages
```jsx
// Inline error
<FormMessage className="text-error text-sm" />

// Error banner
<div className="w-full p-3 rounded-lg bg-error/10 border border-error/20 text-error text-sm font-medium text-center">
  {errorMessage}
</div>
```

---

## Page Layouts

### Homepage Sections

| Section | Background | Notes |
|---------|------------|-------|
| Hero | `from-primary/5 via-background to-secondary/5` | With decorative blobs |
| Features | `bg-grey-x100` | Slate-100 solid |
| How It Works | `bg-background` | White |
| Benefits | `from-primary/5 via-grey-x100 to-secondary/5` | With decorative blobs |
| CTA | `from-primary to-accent` | Full gradient |
| Footer | `bg-grey` | Slate-800 dark |

### Auth Pages Layout
```jsx
<div className="min-h-screen flex">
  {/* Left: Decorative (hidden on mobile) */}
  <div className="hidden xl:flex w-1/2 bg-gradient-to-br from-primary via-accent to-secondary">
    {/* Content centered with decorative blobs */}
  </div>

  {/* Right: Form */}
  <div className="w-full xl:w-1/2 bg-background">
    <Card>...</Card>
  </div>
</div>
```

---

## Forms

### Form Field Pattern
```jsx
<FormField
  control={form.control}
  name="fieldName"
  render={({ field }) => (
    <FormItem>
      <FormLabel className="text-foreground font-medium flex items-center gap-2">
        <Icon className="text-muted-foreground" />
        Label
      </FormLabel>
      <FormControl>
        <Input
          className="h-12 bg-muted border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg"
          {...field}
        />
      </FormControl>
      <FormMessage className="text-error text-sm" />
    </FormItem>
  )}
/>
```

### Password Field with Toggle
```jsx
<div className="relative">
  <Input
    type={showPassword ? "text" : "password"}
    className="h-12 bg-muted border-border focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg pr-12"
    {...field}
  />
  <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
  >
    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
  </button>
</div>
```

---

## Animations

### Available Animations
```css
.animate-fade-in        /* Simple opacity fade */
.animate-fade-up        /* Fade + slide up */
.animate-scale-in       /* Fade + scale */
.animate-slide-in-right /* Fade + slide from right */
.animate-pulse-soft     /* Subtle pulsing */
```

### Transition Durations
```css
--transition-fast: 150ms ease;
--transition-base: 200ms ease;
--transition-slow: 300ms ease;
```

### Common Usage
```jsx
// Hover transitions
className="transition-all duration-200"
className="transition-colors duration-200"
className="transition-transform duration-300"

// Hover scale effect
className="hover:scale-105 transition-transform duration-300"
```

---

## Dark Mode

Dark mode uses the `.dark` class on a parent element. All colors automatically adjust.

### Key Differences
| Property | Light | Dark |
|----------|-------|------|
| Background | `#FFFFFF` | `#0F172A` (slate-900) |
| Foreground | `#0F172A` | `#F8FAFC` (slate-50) |
| Primary | `#6366F1` (500) | `#818CF8` (400) |
| Cards | `#FFFFFF` | `#1E293B` (slate-800) |
| Borders | `#E2E8F0` (200) | `#334155` (700) |

---

## Quick Reference

### Color Classes Cheatsheet

```jsx
// Backgrounds
bg-background       // Page background
bg-muted           // Input/subtle background
bg-grey-x100       // Section background
bg-grey            // Dark background (footer)
bg-card            // Card background
bg-primary         // Brand primary
bg-secondary       // Brand secondary
bg-accent          // Brand accent

// Text
text-foreground           // Primary text
text-muted-foreground     // Secondary text
text-primary              // Brand primary text
text-error                // Error text
text-success              // Success text
text-primary-foreground   // White (on colored bg)

// Borders
border-border       // Standard border
border-primary      // Focus/active border
border-error/20     // Subtle error border

// Gradients
bg-gradient-to-r from-primary to-accent          // Horizontal
bg-gradient-to-br from-primary via-accent to-secondary  // Diagonal

// Opacity modifiers
bg-primary/5   // 5% opacity
bg-white/10    // 10% opacity (for blobs)
text-white/80  // 80% opacity text
```

### Component Height Standards
```jsx
h-10    // Small inputs/buttons (40px)
h-12    // Standard inputs/buttons (48px)
h-[68px] // Navbar height
```

### Breakpoints
```jsx
sm:   // 640px
md:   // 768px
lg:   // 1024px
xl:   // 1280px
2xl:  // 1536px
```

### Common Responsive Patterns
```jsx
// Hide on mobile, show on desktop
className="hidden xl:flex"

// Full width on mobile, half on desktop
className="w-full xl:w-1/2"

// Smaller text on mobile
className="text-2xl xl:text-3xl"

// Less padding on mobile
className="px-4 sm:px-8 lg:px-16"
```

---

## Feature-Specific Colors

Each tracker has one accent, used for its hero panel, progress bars and links.

| Tracker | Accent | Hero panel |
|---|---|---|
| Expenses and Home | `primary` (indigo) | `bg-panel-money` |
| Goals | `accent` (violet) | `bg-panel-goals` |
| IOUs | `secondary` (teal) | `bg-panel-iou` |

Hero panels are solid, with white text and one key number.

---

## App Building Blocks

Signed-in screens are built from `client/src/components/app/`. Reach for these before writing new markup.

| Piece | Use for |
|---|---|
| `HeroPanel`, `HeroStats` | The key number at the top of a screen and up to three supporting ones |
| `AppSheet` | Every sheet: bottom sheet on phones, centered dialog from `md` up |
| `Segmented` | Switching between a few views |
| `Panel`, `SectionTitle`, `PageHeader` | Page structure |
| `EmptyState`, `LoadError` | Nothing yet, or a failed load with a retry |
| `ConfirmBox` | Confirming inside the sheet that asked, instead of a second dialog |
| `styles.ts` | Shared classes for fields, buttons and chips |

`feature-component/add/AmountLayout` is the frame for every amount: number on top, details in the middle, keypad and button at the bottom. Everything is added through one sheet, opened with `openAdd('expense')` (or `'income'`, `'goal'`, `'iou'`).

Data lives in hooks (`useMonth`, `useGoals`, `useIous`, `useRecurring`, `useTransactions`, `useProfile`) and the maths in plain functions under `utils/`, so both move to React Native unchanged. After a change, dispatch `dataChanged()` and every open screen refreshes.

---

## Desktop Layout

The phone layout comes first and stays as it is. Wide screens add to it with `lg:` and `xl:` classes.

- **Navigation:** tab bar on phones, top bar from `md`, sidebar (`common-components/Sidebar.tsx`) from `xl`.
- **Width:** every signed-in page uses `pageShell` from `components/app/styles.ts`.
- **Hero picture:** `HeroPanel` takes an `aside`, shown from `lg`. Each screen has its own: `SpendCurve` on Expenses, `GoalJars` on Goals, `BalanceBars` on IOUs. Home draws the month as a chart. Leave it out when there is nothing to draw.
- **Search in Expenses:** a sheet below `lg`, a field above the list from `lg` (`/` jumps to it, Esc clears it). Both use `useRecordSearch` and `SearchResults`. Show every category at once, never in a row that scrolls sideways.
- **List and detail:** on IOUs the chosen person opens beside the list from `lg`, and in a sheet below that.

---

## Behaviour Shared Across Screens

- **Budget numbers** come from `budgetPace` and `billsStillDue` in `utils/budget.ts`. "Left to spend" always keeps back the repeating bills still due this month, and says how much.
- **Saving money entries** goes through `useTransactions`. It gives every entry an id, so a retry saves once, and keeps the entry on the device (`utils/outbox.ts`) when there's no connection.
- **Offline** is shown by one strip under the navbar (`common-components/SyncBar.tsx`). Screens show their last loaded numbers (`utils/readCache.ts`), not an error.
- **Type or paste** reads text on the device (`utils/quickText.ts`). It always shows what it understood before anything is saved. New words for categories go in `CATEGORY_WORDS`.
- `public/sw.js` keeps the app's files for offline use. Bump the name in `CACHE` if its rules change.

---

## File Reference

- **CSS Variables**: `client/src/index.css`
- **Tailwind Config**: Uses Tailwind v4 with `@theme inline`
- **UI Components**: `client/src/components/ui/` (shadcn/ui)

---

## Cross-platform note

This system applies to both the web (this codebase) and the planned React Native Android app (see `client/plans/android_app_implementation.md`). The token names and rules transfer directly; only the styling layer (Tailwind classes vs RN StyleSheet/NativeWind) differs.

---

*Last updated: 2026-12-25*
