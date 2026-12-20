<div align="center">
  <img src="public/favicon.svg" alt="CampusFlow Logo" width="64" height="64" />
  <h1>CampusFlow</h1>
  <p><strong>Student Life Dashboard, Expense Tracker, Budget Runway &amp; Financial Analytics</strong></p>

  <p>
    <a href="https://campusflow-sepia.vercel.app/">Live Demo</a>
    ·
    <a href="https://github.com/Rajdeep18-lab/campusflow">GitHub Repository</a>
    ·
    <a href="docs/FEATURES.md">Features</a>
    ·
    <a href="docs/ARCHITECTURE.md">Architecture</a>
    ·
    <a href="docs/INSTALLATION.md">Installation</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
    <img src="https://img.shields.io/badge/Chart.js-4.5-FF6384?style=flat-square&logo=chartdotjs&logoColor=white" alt="Chart.js" />
    <img src="https://img.shields.io/badge/PWA-Enabled-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA" />
  </p>
</div>

---

## Project Overview

**CampusFlow** is a modern, offline-first student finance and productivity web application. It combines daily expense tracking, monthly budget runway forecasting, task and deadline management, calendar scheduling, and dedicated financial analytics in a unified **Midnight Aurora** interface.

### Problem Statement
Students often juggle multiple disconnected tools for tracking daily spending, staying within a monthly allowance, and managing assignment deadlines. Existing finance apps are either overly complex or lack student-focused daily pacing and task integration.

### Main Objectives
- Provide a clean **Student Life Dashboard (Overview)** for daily actions: budget runway, today's tasks, upcoming deadlines, smart alerts, and recent expenses.
- Separate **Financial Analytics** into a dedicated section with spending heatmaps, month-end budget forecasts, month-over-month comparisons, and savings simulations.
- Sync user data securely in real time with **Firebase Authentication** and **Cloud Firestore**, with `localStorage` caching and PWA offline support.

---

## Key Features

- **Overview (Student Life Dashboard)**: Personalized greeting, smart notifications (overdue tasks, low budget), Today's Snapshot, Budget Runway progress, Today's Tasks with quick completion, Upcoming Deadlines, Recent Expenses, and Quick Repeat.
- **Dedicated Analytics Page**: Date range filters, Spending Heatmap, Budget Forecast (labeled as prediction), Month-over-Month Comparison, Weekday vs. Weekend Analysis, Chart.js Spending Trend & Category Breakdown, Recurring Expense Detection, Savings Simulator, and rule-based Smart Insights.
- **Expense Management**: Full CRUD, natural-language quick-add command parser, custom categories, payment methods, search/filtering, and PDF report export.
- **Tasks & Calendar**: Priority-based task management (`high`, `medium`, `low`), due dates/times, and a monthly Calendar view.
- **Midnight Aurora Theme System**: Cohesive Light, Dark, and System modes with `Plus Jakarta Sans`, `Inter`, and `Geist` typography.
- **Backup & PWA**: JSON export/import, PDF report generation, and installable PWA support.

See [docs/FEATURES.md](docs/FEATURES.md) for the complete list of implemented and planned features.

---

## Application Pages

| Page | Responsibility |
| --- | --- |
| **Overview** | Daily student life dashboard (budget runway, today's tasks, deadlines, recent expenses, quick repeat) |
| **Analytics** | Dedicated financial analysis (heatmap, forecast, MoM comparison, Chart.js visualizations, simulator) |
| **Expenses** | Full transaction ledger with search, category filters, and CRUD |
| **Tasks** | Task & deadline management with priorities and completion tracking |
| **Calendar** | Monthly calendar view of tasks and expenses |
| **Profile & Settings** | Account details, theme switcher, currency, JSON backup/import, and PDF export |

---

## Technology Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Lucide React
- **Charts & Reports**: Chart.js (`react-chartjs-2`), `jspdf`, `jspdf-autotable`
- **Backend & Auth**: Firebase Authentication, Cloud Firestore
- **State Management**: React Context API (`AuthContext`, `AppContext`)
- **PWA**: `vite-plugin-pwa`, Workbox

---

## Screenshots

Screenshots are documented in [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md) and stored in `docs/screenshots/`.

---

## Quick Start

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
   Copy `.env.example` to `.env` and add your Firebase configuration:
   ```bash
   cp .env.example .env
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Lint & Build**
   ```bash
   npm run lint
   npm run build
   ```

For detailed Windows/macOS/Linux setup and Vercel deployment instructions, see [docs/INSTALLATION.md](docs/INSTALLATION.md).

---

## Folder Structure

```text
campusflow/
├── docs/                   # Project documentation & screenshots
│   ├── ARCHITECTURE.md
│   ├── FEATURES.md
│   ├── INSTALLATION.md
│   └── SCREENSHOTS.md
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

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
