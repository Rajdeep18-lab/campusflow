<div align="center">
  <img src="docs/banner.svg" alt="CampusFlow Banner" width="100%" />

  <br /><br />

  <img src="public/favicon.svg" alt="CampusFlow Logo" width="64" height="64" />
  <h1>CampusFlow</h1>
  <p><strong>Offline-First Student Finance, Budget Runway &amp; Productivity Dashboard</strong></p>

  <p>
    <a href="https://campusflow-sepia.vercel.app/">
      <img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/Rajdeep18-lab/campusflow">
      <img src="https://img.shields.io/badge/GitHub-Rajdeep18--lab%2Fcampusflow-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub Repository" />
    </a>
    <img src="https://img.shields.io/badge/License-MIT-059669?style=flat-square" alt="MIT License" />
    <img src="https://img.shields.io/badge/Release-v1.0.0-0284C7?style=flat-square" alt="Release v1.0.0" />
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19.2.8-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8.2.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4.3.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Firebase-13.3.0-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
    <img src="https://img.shields.io/badge/Chart.js-4.5.1-FF6384?style=flat-square&logo=chartdotjs&logoColor=white" alt="Chart.js" />
    <img src="https://img.shields.io/badge/PWA-Enabled-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA Enabled" />
  </p>
</div>

---

## 1. About CampusFlow

**CampusFlow** is a modern, offline-first student finance and productivity web application. It combines daily expense tracking, monthly budget runway forecasting, task and deadline management, calendar scheduling, and financial analytics in a unified **Midnight Aurora** interface.

Students often juggle disconnected tools for tracking daily spending, staying within a monthly allowance, and managing assignment deadlines. CampusFlow brings these workflows together with real-time **Firebase Authentication** and **Cloud Firestore** synchronization, `localStorage` caching, and installable **PWA** support.

---

## 2. Live Demo

- **Production URL**: [https://campusflow-sepia.vercel.app](https://campusflow-sepia.vercel.app)
- **Repository**: [https://github.com/Rajdeep18-lab/campusflow](https://github.com/Rajdeep18-lab/campusflow)

---

## 3. Screenshots & Preview

### Branding and Dashboard

| Dashboard / Overview | Expense Management |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Expenses](docs/screenshots/expenses.png) |
| **Add Expense** | **Task Management** |
| ![Add Expense](docs/screenshots/add-expense.png) | ![Tasks](docs/screenshots/tasks.png) |
| **Calendar** | **Financial Analytics** |
| ![Calendar](docs/screenshots/calendar.png) | ![Analytics](docs/screenshots/analytics.png) |
| **Expense Details** | **Sign In** |
| ![Expense Details](docs/screenshots/expense-details.png) | ![Login](docs/screenshots/login.png) |

### Mobile Experience

| Mobile Dashboard | Mobile Navigation |
| :---: | :---: |
| ![Mobile Dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile Navigation](docs/screenshots/mobile-navigation.png) |

> **Pending Updated Captures**: Fresh **Midnight Aurora** Light/Dark captures (including **Notification Center**, **Instant Stacked Toasts**, **Notification Preferences**, and **Mobile Notifications**) are tracked in [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) and will replace the corresponding gallery entries once captured from an authenticated browser session.

---

## 4. Key Features

| Module | Capabilities |
| --- | --- |
| **Overview** | Personalized greeting, smart notifications (overdue tasks, low budget), Today's Snapshot, Budget Runway progress, Today's Tasks, Upcoming Deadlines, Recent Expenses, and Quick Repeat |
| **Expense Management** | Full CRUD, natural-language quick-add parser, custom categories, payment methods, search/filtering, and PDF report export |
| **Budget Management** | Monthly budget tracking, daily pacing, and budget runway forecasting |
| **Task Management** | Priority-based tasks (`high`, `medium`, `low`), due dates/times, and quick completion tracking |
| **Calendar** | Monthly calendar view combining scheduled tasks and expenses |
| **Analytics & Insights** | Date range filters, Spending Heatmap, Budget Forecast, Month-over-Month comparison, Weekday vs. Weekend analysis, Chart.js visualizations, Recurring Expense detection, Savings Simulator, and rule-based Smart Insights |
| **Notification Center** | WhatsApp-inspired inbox drawer with bell badge, unread filter, category icons, relative timestamps, mark read/all read, individual delete, clear all confirmation, and deep-link navigation |
| **Instant Notifications** | Snapchat-inspired stacked toasts with slide-in animation, status icons, hover-to-pause auto-dismissal, manual close, and mobile safe-area positioning |
| **Notification Preferences** | Master toggle, Task/Budget/Calendar/Expense toggles, sound chime & volume, browser push permissions, Quiet Hours schedule, and Toast duration |
| **Theme & PWA** | Midnight Aurora theme system (Light, Dark, and System modes), Midnight Aurora 3-bar branding, JSON backup/import, PDF export, and installable PWA offline support |

---

## 5. Architecture Overview

CampusFlow follows a client-side React SPA architecture with offline-first state management:
- **Context Layer**: `AuthContext` manages Firebase Authentication state; `AppContext` manages expenses, budgets, tasks, categories, and settings with `localStorage` caching and Cloud Firestore synchronization.
- **View Layer**: Modular page views (`DashboardView`, `AnalyticsView`, `ExpensesView`, `TasksView`, `CalendarView`, `SettingsView`, `ProfileView`).
- **Utility Layer**: Natural-language expense parser, budget runway math, and PDF report generation (`jspdf` + `jspdf-autotable`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full architectural details.

---

## 6. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React `19.2.8`, Vite `8.2.0`, Tailwind CSS `v4.3.3`, Lucide React |
| **Charts & Exports** | Chart.js `4.5.1` (`react-chartjs-2`), `jspdf`, `jspdf-autotable` |
| **Backend & Auth** | Firebase `13.3.0` (Authentication & Cloud Firestore) |
| **State Management** | React Context API (`AuthContext`, `AppContext`) |
| **PWA & Offline** | `vite-plugin-pwa`, `workbox-window`, `localStorage` |
| **Tooling & Hosting** | `oxlint`, GitHub Actions CI, Vercel (SPA routing via `vercel.json`) |

---

## 7. Project Structure

```text
campusflow/
├── .github/workflows/      # GitHub Actions CI (lint & build)
├── docs/                   # Project documentation, banner & screenshots
│   ├── ARCHITECTURE.md
│   ├── FEATURES.md
│   ├── INSTALLATION.md
│   ├── SCREENSHOTS.md
│   ├── banner.svg
│   └── screenshots/
├── public/                 # Static assets, favicons, PWA manifest
├── src/
│   ├── components/         # Modals, drawers, shell navigation
│   ├── context/            # AuthContext & AppContext
│   ├── firebase/           # Firebase config & Firestore helpers
│   ├── hooks/              # Custom React hooks
│   ├── services/           # NotificationService
│   ├── utils/              # Parsers, runway math, PDF generator
│   └── views/              # Page views (Dashboard, Analytics, Expenses, Tasks, Calendar, Settings, Profile)
├── .env.example            # Safe environment variable template
├── index.html
├── package.json
├── vercel.json             # Vercel SPA routing
└── vite.config.js
```

---

## 8. Installation & Setup

### Prerequisites
- Node.js (LTS recommended) and `npm`
- A Firebase project with **Authentication** and **Cloud Firestore** enabled

### Local Development
1. **Clone the repository**
   ```bash
   git clone https://github.com/Rajdeep18-lab/campusflow.git
   cd campusflow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Add your Firebase project credentials to `.env`.

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Lint & Build for production**
   ```bash
   npm run lint
   npm run build
   ```

For detailed setup instructions, see [docs/INSTALLATION.md](docs/INSTALLATION.md).

---

## 9. Environment Variables

CampusFlow uses Vite environment variables (`VITE_*`) for Firebase configuration. Never commit `.env` or expose private credentials. Use `.env.example` as your template:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

---

## 10. PWA Installation

CampusFlow is built with `vite-plugin-pwa` and `workbox-window`:
- **Desktop (Chrome/Edge)**: Click the **Install** icon in the browser address bar.
- **Mobile (Android/iOS)**: Use **Add to Home Screen** from the browser menu for a standalone app experience with offline caching.

---

## 11. Deployment Guide (Vercel)

CampusFlow is configured for **Vercel** deployment:
- `vite.config.js` uses `base: '/'`.
- `vercel.json` handles SPA client-side routing.

To deploy:
1. Push your repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add all `VITE_FIREBASE_*` environment variables in the Vercel project settings.
4. Deploy with `npm run build` and output directory `dist`.

---

## 12. Security & Privacy

- User data is scoped to authenticated Firebase accounts and synced via Cloud Firestore.
- `localStorage` is used strictly for local offline caching and UI preferences.
- No analytics trackers or third-party ad networks are included.

---

## 13. Roadmap

- Multi-currency conversion with live exchange rates.
- Shared group expenses and split-bill tracking for roommates.
- Recurring budget templates per semester.

---

## 14. Author Information

**Rajdeep** — 2nd-Year CSE Student & Aspiring Web Developer  
GitHub: [@Rajdeep18-lab](https://github.com/Rajdeep18-lab)

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
