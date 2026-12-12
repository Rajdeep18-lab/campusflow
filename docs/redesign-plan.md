# CampusFlow Redesign Plan (`docs/redesign-plan.md`)

Architectural plan for the complete **"Ledger & Margin"** UI and **"Rising Rules"** Brand Redesign.

---

## 1. Dependencies & Fonts

- Install `@fontsource-variable/fraunces` and `@fontsource-variable/inter` (self-hosted for offline PWA support).
- Import both font packages in `src/main.jsx` and remove external Google Fonts `<link>` tags from `index.html`.
- Keep all existing dependencies (`chart.js`, `react-chartjs-2`, `jspdf`, `jspdf-autotable`, `lucide-react`, `firebase`, `tailwindcss`, `vite-plugin-pwa`); remove unused `src/App.css` references if any.

---

## 2. Design System & Theme Tokens (`src/index.css`)

- Define Ledger & Margin CSS custom properties (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-soft`, `--on-accent`, `--success`, `--danger`, `--cat-*`, `--z-rail: 20`, `--z-topbar: 30`, `--z-drawer: 50`, `--z-modal: 60`, `--z-toast: 70`, `--z-palette: 80`) for `:root, [data-theme="light"]` ("Paper") and `[data-theme="dark"], .dark` ("Ink"), plus Tailwind v4 `@theme` mappings.
- Typography utilities: `.font-display` (`'Fraunces Variable', Fraunces, Georgia, serif`), `.font-ui` (`'Inter Variable', Inter, system-ui, sans-serif`), `.tnum` (`font-variant-numeric: tabular-nums`), `.label-caps` (`11px`, `0.08em`, uppercase, muted).
- Strict geometry & contrast: 12px radius for controls, 18–22px for cards/modals, 1px hairline borders (`var(--line)`), no gradients, no glassmorphism, no emoji, >=44px touch targets on mobile/touch controls, `prefers-reduced-motion` support.
- Micro-interactions: count-up numeric display hook (`useCountUp`), sequential runway bar fill, drawer/sheet transitions, checkbox strike-through, row hover tint, skeleton loader utility.

---

## 3. Brand Identity ("Rising Rules") & Public Assets

- Create `src/components/Brand.jsx` exporting:
  - `BrandMark` (`size`, `theme`, `variant`)
  - `BrandLockup` (mark at `1.0em` height + `14px` gap + lowercase `campusflow` Inter 600 `-0.03em`)
  - `BrandStack` (stacked variant for login/signup panel)
  - `BrandRailMark` (32px mark-only button for the 64px rail)
- Generate and write crisp assets into `/public`:
  - `favicon.svg`, `favicon-16.png`, `favicon-32.png`, `favicon.ico`
  - `apple-touch-icon.png` (180x180, opaque `#1D1B16`)
  - `icon-192.png`, `icon-512.png`, `icon-192-maskable.png`, `icon-512-maskable.png`
  - `og-image.png` (1200x630)
  - Remove old logo files (`icon-192.svg`, `icon-512.svg`, `icon-512.jpg`) after replacing references.
- Update `public/manifest.json`, `index.html` (`<meta name="theme-color">` light/dark media queries), and `vite.config.js` (bump SW `cacheId` / Workbox precache config).
- Update `ErrorBoundary.jsx`, `OnboardingModal.jsx`, `pdfGenerator.js` (Rising Rules header + Paper/Ink/Amber palette), and `App.jsx` splash/404 fallback.

---

## 4. Portal Infrastructure & Shell Architecture

- Create `src/components/Portal.jsx` rendering children into `document.body` so all modals, drawers, dropdowns, command palette, and toasts escape any transform/overflow ancestor.
- Create `src/utils/expenseParser.js` for live command-style expense parsing (`"240 canteen upi lunch with Anika"` -> `{ amount, category, paymentMethod, date, title, notes }`) + recent repeat suggestions.
- Create `src/hooks/useCountUp.js` (reduced-motion safe count-up animation).
- Build Layout Shell (`src/components/AppShell.jsx`, `Rail.jsx`, `CommandBar.jsx`, `ContextRail.jsx`, `MobileTabBar.jsx`, `MobileMoreDrawer.jsx`, `CommandPalette.jsx`):
  - **Desktop (>=1024px)**: 64px collapsible/expandable-on-hover-or-pin icon rail (persisted choice in `localStorage` under `campusflow_rail_pinned`), 60px top command bar (`Ctrl/Cmd+K` Command Palette trigger, `Set budget`, `+ Add expense`), optional 300px right context rail (collapses under `1280px`).
  - **Tablet (640–1023px)**: Rail stays, context rail collapses into an expandable top/bottom section, drawer is 400px sheet.
  - **Mobile (<640px)**: Top bar (page title + avatar), 5-tab bottom bar (`Overview`, `Expenses`, raised centered `+ Add`, `Calendar`, `More`), bottom sheets with drag handle.

---

## 5. Screen Implementation Order (build verified after EACH screen)

1. Tokens, fonts, brand components & public assets, portal & shell (`App.jsx`, `AppShell`, `Rail`, `CommandBar`, `CommandPalette`, `Toast`, `MobileTabBar`, `MobileMoreDrawer`) -> `npm run build`
2. **Dashboard** (`DashboardView.jsx`) -> `npm run build`
3. **Expenses** (`ExpenseView.jsx` with day-grouped timeline, swipe-left Delete / swipe-right Edit + button fallbacks, horizontal fade chips, category right rail) -> `npm run build`
4. **Expense Detail Drawer** (`ExpenseDetailModal.jsx` via Portal, 440px desktop / 400px tablet / bottom sheet mobile, runway impact, Edit/Duplicate/Delete inline confirm) -> `npm run build`
5. **Add / Edit Expense** (`QuickAddExpenseModal.jsx` via Portal, live command-input parser + editable chips + manual form fallback + live safe-daily-spend preview + repeat recent) -> `npm run build`
6. **Budget Management** (`BudgetModal.jsx` via Portal, live runway preview) -> `npm run build`
7. **Analytics** (`AnalyticsView.jsx`, inline Fraunces headline numbers, themed Chart.js daily bars + dashed safe-pace line, stacked category bar, margin insights, Download Report PDF) -> `npm run build`
8. **Tasks** (`TodoView.jsx` & `TaskModal.jsx`, due-date groups Overdue/Today/This week/Later, animated strike-through checkboxes, inline add/edit/delete, List/Board toggle) -> `npm run build`
9. **Calendar** (`CalendarView.jsx`, month grid with spend-scaled circles + deadline tags, day selection right rail / mobile bottom sheet, mobile week strip + agenda list) -> `npm run build`
10. **Profile & Settings** (`ProfileView.jsx` & `SettingsView.jsx`, comfortable single column with sticky section nav, all settings preserved) -> `npm run build`
11. **Login & Signup / Forgot Password** (`AuthView.jsx`, split ink panel with `BrandStack` + Fraunces line + three-bar motif, real labels/validation/errors/show-hide password) -> `npm run build`
12. **404 / EmptyState / ErrorBoundary / PDF Branding / Final Multi-Viewport Verification** -> `npm run lint`, `npm run build`, E2E test at `1440`, `1280`, `1024`, `768`, and `390` px in light and dark, `CHANGELOG.md` + checklist, git push & Vercel update.
