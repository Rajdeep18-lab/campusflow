# CampusFlow — Pre-Redesign Technical Audit ("Ledger & Margin")

**Date:** December 12, 2026  
**Scope:** Complete inventory of existing routes, contexts, hooks, Firestore collections, LocalStorage keys, components, utilities, assets, and interaction/layout constraints prior to the "Ledger & Margin" + "Rising Rules" redesign.

---

## 1. Application Routes & View State

CampusFlow does not use URL-based `react-router-dom` routing; page switching is managed via `activePage` state in `src/context/AppContext.jsx` and rendered inside `MainContent` (`src/App.jsx`), while unauthenticated sessions render `AuthView`:

| `activePage` / State | Component | File Path |
| :--- | :--- | :--- |
| `!currentUser` | `AuthView` | `src/views/AuthView.jsx` |
| `'dashboard'` (default) | `DashboardView` | `src/views/DashboardView.jsx` |
| `'expenses'` | `ExpenseView` | `src/views/ExpenseView.jsx` |
| `'todos'` | `TodoView` | `src/views/TodoView.jsx` |
| `'calendar'` | `CalendarView` | `src/views/CalendarView.jsx` |
| `'analytics'` | `AnalyticsView` | `src/views/AnalyticsView.jsx` |
| `'profile'` | `ProfileView` | `src/views/ProfileView.jsx` |
| `'settings'` | `SettingsView` | `src/views/SettingsView.jsx` |

*(No dedicated `NotFoundPage` exists yet because `switch (activePage)` falls back to `DashboardView`.)*

---

## 2. React Contexts & Custom Hooks

| Context / Hook | File Path | Responsibilities |
| :--- | :--- | :--- |
| `AuthProvider` / `useAuth` | `src/context/AuthContext.jsx` | Firebase Auth observer (`onAuthStateChanged`), `signup`, `login`, `logout`, `resetPassword`, `updateUserProfile`, `updateUserPassword`, `deleteUserAccount`, `isFirebaseConfigured`. |
| `AppProvider` / `useApp` | `src/context/AppContext.jsx` | Scoped data persistence, legacy data migration, `profile`, `preferences`, `theme` (`light`/`dark`/`system`), `expenses` CRUD, `todos` CRUD, `monthlyBudget`, `customCategories`, `activePage`, modal/drawer state, `showToast`, JSON export/import/reset, notification scheduling. |

No standalone `src/hooks/` directory currently exists; hooks used across the app are React built-ins (`useState`, `useEffect`, `useRef`, `useMemo`, `useCallback`, `useContext`) and `useAuth` / `useApp`.

---

## 3. Cloud Firestore Collections & Schema (`src/firebase/firestore.js`)

**CRITICAL CONSTRAINT:** Do NOT alter Firebase config (`src/firebase/config.js`), Auth logic (`src/context/AuthContext.jsx`), or any collection/document/field names below:

- `/users/{uid}`
  - Fields: `createdAt`, `lastLogin`, `email`, `migratedFromLocal`, `migratedAt`, `lastActive`
- `/users/{uid}/profile/info`
  - Fields: `name`, `avatarUrl`, `theme`, `isOnboarded`, `updatedAt`
- `/users/{uid}/settings/budget`
  - Fields: `monthlyBudget`, `updatedAt`
- `/users/{uid}/expenses/{expenseId}`
  - Fields: `id`, `title`, `amount`, `category`, `paymentMethod`, `date`, `notes`, `createdAt`, `updatedAt`
- `/users/{uid}/todos/{todoId}`
  - Fields: `id`, `title`, `priority`, `dueDate`, `completed`, `createdAt`, `updatedAt`

*(Functions: `migrateLocalDataToFirestore(uid, localData)` and `fetchUserFirestoreData(uid)`.)*

---

## 4. LocalStorage Keys (MUST BE PRESERVED UNCHANGED)

From `src/context/AppContext.jsx` (`getUserStorageKeys(uid)`), `src/services/NotificationService.js`, and `src/components/PWAInstallBanner.jsx`:

| Key / Pattern | Owner | Purpose |
| :--- | :--- | :--- |
| `campusflow_${uid}_profile` / `campusflow_profile_v2` | `AppContext.jsx` | User profile (`name`, `avatarUrl`, `theme`, `isOnboarded`) |
| `campusflow_${uid}_expenses` / `campusflow_expenses_v2` | `AppContext.jsx` | Expense records array |
| `campusflow_${uid}_budget` / `campusflow_budget_v2` | `AppContext.jsx` | Monthly budget number |
| `campusflow_${uid}_todos` / `campusflow_todos_v2` | `AppContext.jsx` | Tasks array |
| `campusflow_${uid}_categories` / `campusflow_categories_v2` | `AppContext.jsx` | User custom categories |
| `campusflow_${uid}_preferences` / `campusflow_preferences_v2` | `AppContext.jsx` | `themeMode`, `currency`, `dateFormat`, `firstDayOfWeek`, `defaultCategory`, `defaultPaymentMethod`, `expenseConfirmation`, notification flags |
| `campusflow_${uid}_migrated` / `campusflow_migrated_v2` | `AppContext.jsx` | One-time migration flag |
| `campusflow_notif_fired` | `NotificationService.js` | Notification cooldown deduplication map |
| `pwa-install-dismissed` | `PWAInstallBanner.jsx` | Dismissed PWA banner flag |

*(New UI-only state like sidebar pin preference can use a new optional key without touching any key above.)*

---

## 5. Existing Components & Utilities Inventory

### Components (`src/components/`)
- `Sidebar.jsx` — 232px fixed desktop sidebar (to be replaced with 64px collapsible/expandable rail + Context Rail).
- `Navbar.jsx` — 60px top bar (to be replaced with 60px Command Bar on desktop + mobile top header).
- `BottomNav.jsx` — 5-tab mobile bar (`Overview`, `Expenses`, `Tasks`, `Calendar`, `More`) (to be replaced with `Overview`, `Expenses`, centered raised `+ Add`, `Calendar`, `More`).
- `MobileMoreDrawer.jsx` — Mobile slide-up sheet for secondary sections (will render via React Portal).
- `QuickAddExpenseModal.jsx` — Standard expense form modal (to be redesigned as Command-Style natural-language parser + editable chip bar + fallback form + live safe-daily-spend preview + "Repeat a recent one", rendered via Portal).
- `ExpenseDetailModal.jsx` — Modal detail view (to be upgraded into the 440px right-side **Expense Detail Drawer** on desktop / 400px sheet on tablet / bottom sheet on mobile, rendered via Portal, showing margin note + runway impact + Edit/Duplicate/Delete inline confirm).
- `TaskModal.jsx` — Task create/edit modal (Portal + bottom sheet + inline validation).
- `BudgetModal.jsx` — Monthly budget modal (Portal + runway preview).
- `DownloadReportModal.jsx` — Monthly PDF report modal (Portal).
- `GlobalSearchModal.jsx` — Search modal (to be upgraded to full Command Palette: searches expenses, tasks, pages + executes commands).
- `OnboardingModal.jsx` — First-run name prompt (Portal).
- `Toast.jsx` — Global toast (to render via Portal at `--z-toast`).
- `UserAvatar.jsx`, `EmptyState.jsx`, `ErrorBoundary.jsx`, `PWAInstallBanner.jsx`, `PWAStatus.jsx`.

### Utilities & Services
- `src/utils/categoryColors.js` — 14 standard categories, payment methods, custom category icons/colors, `getCategoryColor`, `getCategoryIcon`.
- `src/utils/pdfGenerator.js` — `generateMonthlyExpensePDF` using `jspdf` + `jspdf-autotable` (currently uses green rectangle + text header — needs Rising Rules mark & warm ink/amber ledger styling).
- `src/utils/authUtils.js` — `getAuthErrorMessage`.
- `src/services/NotificationService.js` — Web Notifications scheduler (`icon: '/icon-512.svg'`, `badge: '/icon-192.svg'` — update to new `.png` / `.svg` icons).

### Old Logo & Public Assets (`public/`, `src/assets/`)
- `public/favicon.svg`, `public/icon-192.svg`, `public/icon-512.svg`, `public/icon-512.jpg`, `public/manifest.json`
- `src/assets/hero.png` (check references; old emerald gradient "C"/triangle mark must be completely replaced by Concept B "Rising Rules").

---

## 6. Architectural & Visual Gaps Against Redesign Spec

1. **Portals & Stacking Contexts**: Modals, drawers, command palette, and toasts currently render inline inside `#root` rather than via `createPortal(..., document.body)`, and need the strict z-index token scale (`--z-rail: 20`, `--z-topbar: 30`, `--z-drawer: 50`, `--z-modal: 60`, `--z-toast: 70`, `--z-palette: 80`).
2. **Chart.js Utilization**: `chart.js` and `react-chartjs-2` are already in `package.json`, while `AnalyticsView.jsx` uses div bars. Analytics needs themed Chart.js daily bars + dashed safe-pace line + stacked category bar + legend.
3. **Typography Offline Support**: `index.html` currently loads Google Fonts over network; self-hosting `@fontsource-variable/fraunces` and `@fontsource-variable/inter` guarantees offline PWA rendering.
4. **Desktop & Tablet Shell**: Needs 64px expandable/pinnable icon rail, 60px command bar, and optional 300px right Context Rail (collapsing cleanly under 1280px).
5. **Budget Runway Engine**: Needs a pure utility (`src/utils/runwayUtils.js`) computing spent days, funded days, remaining days in month, daily pace, safe daily spend, expense runway impact, and "In the margin" insight sentences purely from live `expenses` and `monthlyBudget`.
