# CampusFlow Architecture

## 1. Application Structure
CampusFlow is a client-side React 19 + Vite single-page application (SPA) styled with Tailwind CSS v4 and custom CSS variables.

```text
src/
├── components/         # Reusable modals, drawers, and shell navigation
│   ├── brand/          # BrandLogo and mark components
│   ├── shell/          # NavRail, CommandBar, MobileTabBar, ContextRail
│   └── ui/             # Portal and UI primitives
├── context/            # AuthContext & AppContext (global state + Firestore sync)
├── firebase/           # Firebase app initialization and Firestore helpers
├── hooks/              # Custom hooks (useFocusTrap, useCountUp)
├── services/           # NotificationService
├── utils/              # Category colors, expense parser, PDF generator, runway calculations
├── views/              # Page-level views (DashboardView, AnalyticsView, ExpenseView, TodoView, CalendarView, SettingsView, ProfileView, AuthView)
├── App.jsx             # Root shell, auth gate, and page router
├── index.css           # Midnight Aurora design tokens & component styles
└── main.jsx            # React entry point
```

## 2. State Management (Context API)
- **`AuthContext` (`src/context/AuthContext.jsx`)**: Manages Firebase Authentication state (`currentUser`, `loading`, login, signup, Google OAuth, logout, and profile updates).
- **`AppContext` (`src/context/AppContext.jsx`)**: Manages expenses, tasks (`todos`), `monthlyBudget`, `customCategories`, `preferences`, `notifications`, stacked `toasts`, `theme`, `activePage`, modal states, and real-time Firestore synchronization with `localStorage` fallback/caching.
- **`NotificationService` (`src/services/NotificationService.js`)**: Evaluates deduplicated task, calendar, budget threshold, and daily expense reminders with user-scoped storage keys (`campusflow_{uid}_notifications`, `campusflow_{uid}_notif_fired`), Quiet Hours checks (`isWithinQuietHours`), and Web/Service Worker notification dispatch.

## 3. Firebase & Firestore Data Flow
- Authentication is handled via Firebase Auth (`src/firebase/config.js`).
- User data is scoped per authenticated user UID in Cloud Firestore (`src/firebase/firestore.js`).
- Changes to expenses, tasks, budget, or preferences update local state immediately and sync to Firestore.

## 4. Analytics Calculations
- All analytics in `src/views/AnalyticsView.jsx` are computed client-side via `useMemo` directly from the user's `expenses` and `monthlyBudget`.
- **Budget Runway** (`src/utils/runwayUtils.js`): Computes `monthSpent`, `remainingBudget`, `safeDailySpend`, `currentDailyPace`, and `runwayDays`.
- **Budget Forecast**: Projects month-end spending using `currentDailyPace * daysInMonth` and labels it as a prediction.

## 5. Theme Architecture
- Themes are controlled via `data-theme="light"` or `data-theme="dark"` on `document.documentElement`.
- CSS custom properties in `src/index.css` define the **Midnight Aurora** palette for both themes, ensuring all cards, inputs, modals, sidebars, and Chart.js visualizations respond consistently.
