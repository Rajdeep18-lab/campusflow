# CampusFlow Redesign Audit (`docs/redesign-audit.md`)

Audit completed prior to the "Ledger & Margin" UI + "Rising Rules" Brand Redesign. All routes, contexts, hooks, Firestore collections, LocalStorage keys, components, and utilities below were verified directly in the repository.

---

## 1. Routing & Application Entry

CampusFlow is a Single Page Application (SPA) with client-side state routing (`activePage` in `AppContext`) and Vercel SPA fallback (`vercel.json` -> `/index.html`):

| File | Responsibility |
| --- | --- |
| `src/main.jsx` | Mounts `ErrorBoundary` -> `AuthProvider` -> `App` into `#root`. |
| `src/App.jsx` | Auth gate: shows loading splash while `AuthContext.loading`, renders `AuthView` when `!currentUser`, or wraps `MainContent` in `AppProvider`. Switches `activePage` across `dashboard`, `expenses`, `todos`, `analytics`, `calendar`, `settings`, `profile` (default `dashboard`). |
| `vercel.json` | Rewrites `/(.*)` to `/index.html`. |
| `vite.config.js` | `base: '/'`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `VitePWA` (`registerType: 'autoUpdate'`, `manifest: false`). |

---

## 2. Contexts & Hooks

### Contexts
- `src/context/AuthContext.jsx` (`AuthProvider`, `useAuth`):
  - State: `currentUser`, `loading`, `authError`.
  - Methods: `signup`, `login`, `logout`, `resetPassword`, `updateUserProfile`, `updateUserPassword`, `deleteUserAccount`, `enterLocalMode` (only when `!isFirebaseConfigured`), `isFirebaseConfigured`.
- `src/context/AppContext.jsx` (`AppProvider`, `useApp`):
  - Persistent State: `profile`, `expenses`, `monthlyBudget`, `todos`, `customCategories`, `preferences`.
  - UI & Modal State: `activePage`, `toastMessage`, `isMobileMoreOpen`, `isQuickAddExpenseOpen`, `editingExpense`, `selectedExpenseId` / derived `selectedExpense`, `prefilledDate`, `isTaskModalOpen`, `editingTask`, `isBudgetModalOpen`, `isGlobalSearchOpen`, `isReportModalOpen`, `resolvedTheme` (`theme`), `notifPermission`.
  - CRUD & Business Logic: `addExpense`, `editExpense`, `deleteExpense`, `duplicateExpense`, `addCustomCategory`, `deleteCustomCategory`, `addTodo`, `editTodo`, `toggleTodoCompleted`, `deleteTodo`, `saveMonthlyBudget`, `updateProfile`, `updatePreferences`, `toggleTheme`, `completeOnboarding`, `getGreeting`, `exportDataAsJSON`, `importDataFromJSON`, `resetAllDataToDefaults`, `requestNotifications`, `openExpenseDetail`, `openAddExpenseModal`, `openEditExpenseModal`, `openAddTaskModal`, `openEditTaskModal`, `formatCurrency`, `formatDate`, `showToast`, `dismissToast`.
  - Derived Metrics: `todayExpensesTotal`, `monthlyExpensesTotal`, `totalExpensesAllTime`, `remainingBudget`, `budgetUsagePercent`, `isOverBudget`, `pendingTasksCount`, `completedTasksCount`, `totalTasksCount`, `taskCompletionPercent`.

### Hooks
- `src/hooks/useDialogA11y.js` (`useDialogA11y`): Escape key dismissal, `Tab`/`Shift+Tab` focus trap, focus restoration on close, and reference-counted `document.body.style.overflow = 'hidden'`.

---

## 3. Firestore Collections & Structure (`src/firebase/config.js`, `src/firebase/firestore.js`)

- Root User Document: `/users/{uid}` (`createdAt`, `lastLogin`, `email`, `migratedFromLocal`, `migratedAt`, `lastActive`)
- Profile Subcollection: `/users/{uid}/profile/info` (`name`, `avatarUrl`, `theme`, `isOnboarded`, `updatedAt`)
- Budget Settings: `/users/{uid}/settings/budget` (`monthlyBudget`, `updatedAt`)
- Expenses Collection: `/users/{uid}/expenses/{expenseId}` (`id`, `title`, `amount`, `category`, `paymentMethod`, `date`, `notes`, `createdAt`, `updatedAt`)
- Todos Collection: `/users/{uid}/todos/{todoId}` (`id`, `title`, `priority`, `dueDate`, `completed`, `createdAt`, `updatedAt`)

**Constraint check**: Config, auth logic, Firestore paths, and field names must remain untouched.

---

## 4. LocalStorage Keys (must remain unchanged)

### Unauthenticated / Guest / Legacy v2 Keys (`uid === null`)
- `campusflow_profile_v2`
- `campusflow_expenses_v2`
- `campusflow_budget_v2`
- `campusflow_todos_v2`
- `campusflow_categories_v2`
- `campusflow_preferences_v2`
- `campusflow_migrated_v2`

### UID-Scoped Keys (`uid !== null`)
- `campusflow_${uid}_profile`
- `campusflow_${uid}_expenses`
- `campusflow_${uid}_budget`
- `campusflow_${uid}_todos`
- `campusflow_${uid}_categories`
- `campusflow_${uid}_preferences`
- `campusflow_${uid}_migrated`

### Auxiliary Keys
- `campusflow_notif_fired` (`NotificationService.js`)
- `pwa-install-dismissed` (`PWAInstallBanner.jsx`)
- `campusflow_local_session` (`AuthContext.jsx`, used only when `!isFirebaseConfigured`)

---

## 5. Existing Components & Views

### Views (`src/views/`)
- `DashboardView.jsx`
- `ExpenseView.jsx`
- `TodoView.jsx`
- `AnalyticsView.jsx`
- `CalendarView.jsx`
- `ProfileView.jsx`
- `SettingsView.jsx`
- `AuthView.jsx`

### Components (`src/components/`)
- Shell / Nav: `Navbar.jsx`, `Sidebar.jsx`, `BottomNav.jsx`, `MobileMoreDrawer.jsx`
- Modals / Drawers: `ExpenseDetailModal.jsx`, `QuickAddExpenseModal.jsx`, `BudgetModal.jsx`, `TaskModal.jsx`, `GlobalSearchModal.jsx`, `DownloadReportModal.jsx`, `OnboardingModal.jsx`
- Shared UI & PWA: `Toast.jsx`, `EmptyState.jsx`, `ErrorBoundary.jsx`, `UserAvatar.jsx`, `PWAInstallBanner.jsx`, `PWAStatus.jsx`

---

## 6. Utilities & Services

- `src/utils/categoryColors.js`: `CATEGORIES`, `PAYMENT_METHODS`, `CUSTOM_CATEGORY_ICONS`, `CUSTOM_CATEGORY_COLORS`, `normalizeCategoryName`, `getCategoryColor`, `getCategoryIcon`.
- `src/utils/pdfGenerator.js`: `generateMonthlyExpensePDF` (`jspdf` + `jspdf-autotable`).
- `src/utils/authUtils.js`: `getAuthErrorMessage`.
- `src/services/NotificationService.js`: `getNotifPermission`, `requestNotifPermission`, `checkAndNotify`, `checkBudgetAndNotify`, `startNotifScheduler`, `stopNotifScheduler`.

---

## 7. Current Brand & Assets Inventory (to be replaced by "Rising Rules")

- `index.html`: Loads Google Fonts (`Inter`, `JetBrains Mono`, `Space Grotesk`), sets `<meta name="theme-color" content="#020617">`, references `/favicon.svg`, `/icon-512.svg`, `/icon-512.jpg`.
- `public/`: `favicon.svg`, `icon-192.svg`, `icon-512.svg`, `icon-512.jpg`, `manifest.json`.
- Inline old brand blocks ("C" square badge / emoji 📚 in `ErrorBoundary.jsx`, `Sidebar.jsx`, `Navbar.jsx`, `AuthView.jsx`, `App.jsx`, `OnboardingModal.jsx`, `pdfGenerator.js` old green header bar).
- `src/App.css`: Unused Vite starter CSS (`counter`, `.hero`, `#next-steps`).
