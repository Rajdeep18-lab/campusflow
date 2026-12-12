# Changelog — CampusFlow "Ledger & Margin" + "Rising Rules" Redesign

## Summary of Changes

### Phase 1 — Audit & Plan
- Added [docs/redesign-audit.md](docs/redesign-audit.md) cataloging routes, contexts, hooks, Firestore collections, LocalStorage keys, components, utilities, and legacy brand assets.
- Added [docs/redesign-plan.md](docs/redesign-plan.md) detailing the component architecture, design tokens, portal architecture, and screen build order.

### Design System, Typography & Brand Identity ("Rising Rules")
- Installed self-hosted variable fonts `@fontsource-variable/fraunces` and `@fontsource-variable/inter` in `package.json` and `src/main.jsx`.
- Replaced CSS tokens in `src/index.css` with Paper (`light`) and Ink (`dark`) palettes, category tokens, strict radii (`12px` controls, `18px` cards, `22px` modals/sheets), 1px hairline borders, margin-rule motifs, z-index layers (`--z-rail: 20` through `--z-palette: 80`), and `prefers-reduced-motion` safeguards.
- Created `src/components/Brand.jsx` (`BrandMark`, `BrandLockup`, `BrandStack`, `BrandRailMark`) implementing Concept B "Rising Rules".
- Generated new Rising Rules assets in `/public` (`favicon.svg`, `favicon-16.png`, `favicon-32.png`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-192-maskable.png`, `icon-512-maskable.png`, `og-image.png`), removed old SVG/JPG icon assets, updated `index.html`, `public/manifest.json`, `src/services/NotificationService.js`, and bumped `vite.config.js` Workbox `cacheId` to `campusflow-ledger-v3`.

### Layout Shell & Portal Infrastructure
- Added `src/components/Portal.jsx` so all modals, drawers, command palette, and toasts portal directly into `document.body`.
- Redesigned `src/components/Sidebar.jsx` as a 64px collapsible/hoverable/pinnable icon rail (persisted in `campusflow_rail_pinned`).
- Redesigned `src/components/Navbar.jsx` with a 60px desktop/tablet command bar (`Ctrl/Cmd+K`, `Set budget`, `+ Add expense`) and a mobile top bar (page title + search + theme + avatar).
- Redesigned `src/components/BottomNav.jsx` as a 5-tab mobile bar (`Overview`, `Expenses`, raised centered `+ Add`, `Calendar`, `More`) paired with portaled `src/components/MobileMoreDrawer.jsx`.
- Upgraded `src/components/GlobalSearchModal.jsx` into a portaled Command Palette searching expenses, tasks, pages, and commands (`Add expense`, `Add task`, `Set budget`, `Toggle theme`).

### Screens & Components
- **Dashboard** (`src/views/DashboardView.jsx`): Fraunces greeting, Budget Runway hero with calendar-month day bar (spent / funded / unfunded), animated count-up metrics (`src/hooks/useCountUp.js`), recent entries, "In the margin" insight, and collapsible 300px context rail (today's spend, next deadline, frequent quick-repeat chips, pending tasks).
- **Expenses** (`src/views/ExpenseView.jsx`): Day-grouped timeline (`Today`, `Yesterday`, dates) with per-day totals, full-width clickable rows, horizontal fade filter chips, search/sort, touch swipe-left Delete / swipe-right Edit with visible button fallbacks, and spend-by-category rail.
- **Expense Detail Drawer** (`src/components/ExpenseDetailModal.jsx`): Portaled 440px drawer (400px tablet, bottom sheet mobile) with Esc/backdrop/X/focus-trap, category chip, date/time, Fraunces amount, margin note, runway impact (% of budget + days affected), Edit, Duplicate, and inline-confirmed Delete.
- **Add / Edit Expense** (`src/components/QuickAddExpenseModal.jsx`, `src/utils/expenseParser.js`): Natural command parser (`"240 canteen upi lunch with Anika"`) into editable chips, full form fallback, live safe-daily-spend preview, and "Repeat a recent one" list.
- **Budget Management** (`src/components/BudgetModal.jsx`): Portaled modal with live runway, safe-daily-spend, and remaining budget preview.
- **Analytics** (`src/views/AnalyticsView.jsx`, `src/components/DownloadReportModal.jsx`, `src/utils/pdfGenerator.js`): Large inline Fraunces headline metrics, themed Chart.js daily bars with dashed safe-pace line, stacked category bar + legend, sentence-based ledger notes, and Rising Rules PDF statement header.
- **Tasks** (`src/views/TodoView.jsx`, `src/components/TaskModal.jsx`): Grouped by `Overdue`, `Today`, `This week`, `Later`, and `Completed`, inline quick-add bar, animated strike-through checkboxes, and `List` / `Board` toggle.
- **Calendar** (`src/views/CalendarView.jsx`): Month grid with spend-scaled circles and deadline tags, day details rail, and mobile week strip + agenda list.
- **Profile & Settings** (`src/views/ProfileView.jsx`, `src/views/SettingsView.jsx`): Comfortable single-column layout with sticky section navigation preserving all existing preferences, backups, notifications, and account dialogs.
- **Login, Signup & Splash** (`src/views/AuthView.jsx`, `src/App.jsx`, `src/components/ErrorBoundary.jsx`, `src/components/OnboardingModal.jsx`): Split ink brand panel with `BrandStack`, real labels, validation, password toggle, and Rising Rules branding everywhere.

---

## Requirement Checklist

- [x] **Hard constraints preserved**: Firebase config, Auth logic, Firestore structure/collections, and all existing LocalStorage keys unchanged; all existing features kept; only allowed font packages added.
- [x] **Phase 1 Audit & Plan**: `docs/redesign-audit.md` and `docs/redesign-plan.md` written prior to redesign edits.
- [x] **Design System ("Ledger & Margin")**: Fraunces + Inter self-hosted, Paper & Ink tokens, category colors, strict radii, 1px borders, no gradients/glassmorphism/emoji, z-index scale, reduced-motion safe.
- [x] **Layout Shell**: 64px pinnable/hoverable rail, 60px command bar + Ctrl+K palette, 300px context rail (collapses under 1280px), mobile 5-tab bar with raised `+ Add` and bottom sheets.
- [x] **All 10 Screens Implemented & Build-Verified**: Dashboard, Expenses, Expense Detail Drawer, Add Expense, Budget, Analytics, Tasks, Calendar, Profile, Settings, Login/Signup.
- [x] **Brand Identity ("Rising Rules")**: `BrandMark`, `BrandLockup`, `BrandStack`, `BrandRailMark`, all `/public` favicon/PWA/OG PNGs + `favicon.svg` + `favicon.ico`, `manifest.json` + SW cache bumped (`campusflow-ledger-v3`), old assets removed, applied to splash/PDF/empty/error states.
- [x] **Portals & Interaction Fixes**: All modals/drawers/palette/toasts rendered via `document.body` Portal; focus-trapped; Esc/backdrop/X close; legacy v2 data verified; multi-viewport test passed at 1440, 1280, 1024, 768, and 390 px in light and dark with zero console/runtime errors.
- [x] **Git & Vercel**: Committed, pushed to `origin main`, and deployed to Vercel.
