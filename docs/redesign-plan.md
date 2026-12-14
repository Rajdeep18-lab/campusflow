# CampusFlow — "Ledger & Margin" + "Rising Rules" Redesign Implementation Plan

---

## 1. Design System & Token Architecture

### Fonts (Offline Self-Hosted)
- Install `@fontsource-variable/fraunces` and `@fontsource-variable/inter` (only allowed dependencies per brief).
- Import both in `src/main.jsx`; remove external Google Fonts `<link>` from `index.html`.
- Font CSS variables:
  - `--font-display: 'Fraunces Variable', Fraunces, Georgia, serif;`
  - `--font-ui: 'Inter Variable', Inter, system-ui, sans-serif;`
- Tabular figures `.tnum` / `.num` (`font-variant-numeric: tabular-nums;`).
- Small caps helper `.label-caps` (`font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); font-weight: 600;`).

### CSS Variables & Tailwind v4 `@theme` (`src/index.css`)
- **Paper (Light `:root`, `[data-theme="light"]`)**:
  `--bg: #F4EEE1`, `--surface: #FBF8F1`, `--ink: #1D1B16`, `--muted: #645E51`, `--line: #E1D8C5`, `--accent: #A8450F`, `--accent-soft: #EBD6C0`, `--on-accent: #FFFFFF`, `--success: #2F6B4F`, `--danger: #B42318`
- **Ink (Dark `[data-theme="dark"]`, `.dark`)**:
  `--bg: #14130F`, `--surface: #1D1B16`, `--ink: #F1EBDD`, `--muted: #A59E8E`, `--line: #312E26`, `--accent: #E8A24A`, `--accent-soft: #3A2C18`, `--on-accent: #14130F`, `--success: #7FC8A0`, `--danger: #E5604F`
- **Category Colors** (lightness-differentiated + accessible labels/dots):
  Mess `#4C9A6A`, Canteen `#C2762B`, Travel `#3F7FBF`, Books & Stationery `#7B5EA7`, Groceries `#B5516B`, Food `#A8450F`, Hostel Rent `#8A5A44`, Shopping `#9E4B73`, Entertainment `#6366A8`, Health `#C24135`, Education `#2E7D7B`, Recharge & Internet `#3A7CA5`, Personal Care `#A6683C`, Other `#787163`.
- **Z-index Scale**: `--z-rail: 20`, `--z-topbar: 30`, `--z-drawer: 50`, `--z-modal: 60`, `--z-toast: 70`, `--z-palette: 80`.
- **Strict Visual Rules**: 12px radius on controls, 18–22px radius on cards/modals; 1px hairline borders (`1px solid var(--line)`); zero gradients, zero glassmorphism, zero emoji in UI chrome; `>= 44px` touch targets on mobile/interactive controls; `prefers-reduced-motion` respected globally.

---

## 2. Brand Identity ("Rising Rules") & Asset Pipeline

### Brand Components (`src/components/brand/BrandLogo.jsx`)
- `<BrandMark size theme />`: Exact Master SVG (`viewBox="0 0 64 64"`, 3 staggered rounded rects; top bar `#E8A24A`, base bars `#1D1B16` on light / `#F1EBDD` on dark).
- `<BrandLockup />`: `BrandMark` at `1.0em` height + `14px` gap + lowercase `campusflow` wordmark (`Inter 600`, `-0.03em`).
- `<BrandStack />`: Stacked mark + `campusflow` for `AuthView`, loading splash, and 404/empty states.
- `<RailBrandMark />`: 32px mark-only inside collapsed 64px rail.

### Generated Public Assets (`/public`) & `index.html` / PWA
Using an offline canvas/PNG generator script (removed after generating):
- `public/favicon.svg`, `public/favicon-16.png`, `public/favicon-32.png`, `public/favicon.ico`
- `public/apple-touch-icon.png` (180×180 opaque `#1D1B16`)
- `public/icon-192.png`, `public/icon-512.png`, `public/icon-192-maskable.png`, `public/icon-512-maskable.png` (80% safe zone)
- `public/og-image.png` (1200×630 `#14130F` background with Rising Rules lockup)
- Remove old logo files (`public/icon-192.svg`, `public/icon-512.svg`, `public/icon-512.jpg`, `src/assets/hero.png`).
- Update `public/manifest.json` (`theme_color: #14130F`, `background_color: #14130F`, PNG + maskable icons), `index.html` (`<meta name="theme-color" media="(prefers-color-scheme: light/dark)">`, favicon links, og:image), `NotificationService.js` icon paths, `vite.config.js` workbox `cacheId: 'campusflow-ledger-v3'`, and `pdfGenerator.js` Rising Rules vector mark header.

---

## 3. Component Architecture & Portal Strategy

- `src/components/ui/Portal.jsx` — Renders modals, drawers, command palette, dropdowns, and toasts via `createPortal(..., document.body)` + `useFocusTrap` hook (`src/hooks/useFocusTrap.js`).
- `src/utils/runwayUtils.js` — Pure Budget Runway & Insight computations (`computeBudgetRunway`, `computeExpenseRunwayImpact`, `generateMarginInsight`, `getFrequentQuickAdds`) plus natural-language command parser (`src/utils/expenseParser.js`) for e.g. `"240 canteen upi lunch with Anika"`.
- `src/components/shell/`:
  - `NavRail.jsx` — 64px left icon rail (tooltip on hover, expands cleanly to labels on hover/pin, choice saved in `campusflow_rail_pinned`).
  - `CommandBar.jsx` — 60px top bar with Command Palette trigger (`Ctrl/Cmd+K`), `"Set budget"`, and `"+ Add expense"` on desktop/tablet; Page Title + Avatar on mobile (`< 640px`).
  - `ContextRail.jsx` — Reusable 300px right context rail on `>= 1280px`, collapsible `< 1280px`, hidden/adapted on `< 640px`.
  - `MobileTabBar.jsx` — Mobile `< 640px` bottom bar: `Overview`, `Expenses`, centered raised `+ Add`, `Calendar`, `More`.
  - `CommandPalette.jsx` — Portaled `Ctrl/Cmd+K` modal searching expenses, tasks, pages, AND running commands (`Add expense`, `Add task`, `Set budget`, `Toggle theme`, `Go to ...`).

---

## 4. Screen Implementation Order (Build Check After Each Screen)

1. Audit & Plan (`docs/redesign-audit.md`, `docs/redesign-plan.md`).
2. Fonts, CSS tokens (`@theme`, light/dark/system in existing `AppContext` storage keys), Brand components + `/public` assets + PWA bump, Portal & utilities (`runwayUtils`, `expenseParser`), Shell (`NavRail`, `CommandBar`, `ContextRail`, `MobileTabBar`, `CommandPalette`, `Toast`, `MobileMoreDrawer`). -> `npm run build`
3. **Dashboard** (`DashboardView.jsx`) -> `npm run build`
4. **Expenses** (`ExpenseView.jsx` with day-grouped timeline & swipe/button actions) -> `npm run build`
5. **Expense Detail Drawer** (`ExpenseDetailDrawer.jsx`) -> `npm run build`
6. **Add Expense Command Modal** (`QuickAddExpenseModal.jsx`) -> `npm run build`
7. **Budget Modal** (`BudgetModal.jsx`) -> `npm run build`
8. **Analytics** (`AnalyticsView.jsx` with Chart.js themed daily bar + dashed safe-pace line + stacked category bar + DownloadReportModal + updated PDF header) -> `npm run build`
9. **Tasks** (`TodoView.jsx` + `TaskModal.jsx` with Overdue/Today/This week/Later + List/Board toggle) -> `npm run build`
10. **Calendar** (`CalendarView.jsx` with scaled spend circles, right rail / mobile agenda week strip) -> `npm run build`
11. **Profile & Settings** (`ProfileView.jsx`, `SettingsView.jsx` single comfortable column + sticky section nav) -> `npm run build`
12. **Login, Signup & Auth States** (`AuthView.jsx` split ink/paper layout + 404/EmptyState + Splash screen) -> `npm run build`
13. End-to-end QA across `1440`, `1280`, `1024`, `768`, `390` px in Light and Dark mode, plus legacy data persistence test, PDF export, JSON export/import, Git commit & push (`ui-redesign` and `main`).
