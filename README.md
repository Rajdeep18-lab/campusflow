<div align="center">

  <img src="public/icon-192.png" alt="CampusFlow Logo" width="84" height="84" />

  <h1>CampusFlow</h1>

  <p><strong>An offline-first student finance &amp; productivity app that shows your safe daily spend and keeps every deadline on track.</strong></p>
  <p>Student-first · Installable PWA · Works on phone and desktop</p>

  <p>
    <a href="https://campusflow-sepia.vercel.app"><strong>Live Demo</strong></a>
    ·
    <a href="#getting-started"><strong>Getting Started</strong></a>
    ·
    <a href="#features"><strong>Features</strong></a>
    ·
    <a href="#screenshots"><strong>Screenshots</strong></a>
  </p>

  <p>
    <img src="https://skillicons.dev/icons?i=react,vite,tailwind,firebase,js,html,css,vercel,git" alt="CampusFlow Tech Icons" />
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19.2" />
    <img src="https://img.shields.io/badge/Vite-8.2-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8.2" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" />
    <img src="https://img.shields.io/badge/Firebase-13.3-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase 13.3" />
    <img src="https://img.shields.io/badge/Chart.js-4.5-FF6384?style=flat-square&logo=chartdotjs&logoColor=white" alt="Chart.js 4.5" />
    <br />
    <img src="https://img.shields.io/badge/PWA-Installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA Installable" />
    <img src="https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Deploy Vercel" />
    <img src="https://img.shields.io/badge/License-MIT-059669?style=flat-square" alt="MIT License" />
  </p>

  <br />

  <img src="docs/screenshots/dashboard.png" alt="CampusFlow Overview Dashboard" width="100%" />

</div>

---

## Why CampusFlow

Student budgets arrive in chunks — monthly allowances, stipends, or part-time pay — while canteen, travel, and lab expenses drain every day alongside assignment deadlines. **CampusFlow** turns your live transactions and monthly budget into two calm numbers you can act on every day:

```text
safe daily spend = max(monthly budget - month spent, 0) / days remaining in month
runway (days)    = remaining budget / current daily pace
```

## Features

| | Feature | What it does |
| --- | --- | --- |
| 📊 | **Budget Runway** | Live monthly budget progress, remaining allowance, safe daily spend, and runway forecast recalculated after every transaction. |
| ⚡ | **Quick-Add Ledger** | Full CRUD expense tracking with a natural-language quick-add parser, payment methods (UPI, Cash, Card), search, and filters. |
| 🏷️ | **Custom Categories** | Built-in student categories plus custom categories with configurable icons and colors. |
| ✅ | **Tasks & Deadlines** | Create, edit, prioritize (`High`, `Medium`, `Low`), complete, and track upcoming or overdue campus deadlines. |
| 📅 | **Monthly Calendar** | Unified monthly calendar showing logged expenses alongside scheduled assignment deadlines. |
| 📈 | **Dedicated Analytics** | Spending heatmap, month-end budget forecast, MoM comparison, weekday vs. weekend split, Chart.js charts, recurring expense detection, and a savings simulator. |
| 🔔 | **Notification Center** | Responsive inbox drawer (mobile bottom sheet on phones) with bell arrival animation, unread badge, **Recent / Today / Upcoming reminders / Earlier** grouping, mark read/all read, delete, clear-all confirmation, and page routing. |
| 💬 | **Instant Toasts** | Snapchat-inspired stacked toast alerts with slide-in animation, status icons, hover-to-pause auto-dismissal, manual close, and mobile safe-area layout. |
| 🌙 | **Smart Reminders & Controls** | Custom task reminder date/time, 60-second scheduler with missed-reminder catch-up, master toggle, task/budget/calendar/expense triggers, chime & volume slider, browser push permissions, Quiet Hours schedule, and toast duration (`2.5s`, `3.5s`, `5s`). |
| 📱 | **Installable PWA** | Add to your phone's home screen with offline caching (`vite-plugin-pwa` + Workbox), Light/Dark/System **Midnight Aurora** themes, and auto-update prompts. |
| 📄 | **Export & Backup** | Download monthly PDF statements (`jspdf` + `jspdf-autotable`) or export/import complete JSON backups. |

## Screenshots

| | |
| :---: | :---: |
| ![Analytics](docs/screenshots/analytics.png) <br /> <sub>**Financial Analytics with heatmap, trends & category breakdown**</sub> | ![Expenses](docs/screenshots/expenses.png) <br /> <sub>**Expenses Ledger with search, filters & category totals**</sub> |
| ![Tasks](docs/screenshots/tasks.png) <br /> <sub>**Tasks & Deadlines with priority tracking**</sub> | ![Calendar](docs/screenshots/calendar.png) <br /> <sub>**Monthly Calendar combining expenses & deadlines**</sub> |
| ![Add Expense](docs/screenshots/add-expense.png) <br /> <sub>**Quick-Add Expense modal with natural-language parser**</sub> | ![Expense Details](docs/screenshots/expense-details.png) <br /> <sub>**Expense Detail Drawer with edit, duplicate & delete**</sub> |

<div align="center">
  <img src="docs/screenshots/mobile-dashboard.png" alt="CampusFlow Mobile Dashboard" width="280" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/mobile-navigation.png" alt="CampusFlow Mobile Navigation" width="280" />
  <br />
  <sub>**On a phone, installed as a responsive PWA**</sub>
</div>

<sub>*Existing gallery screenshots are preserved from an earlier capture; updated **Midnight Aurora** Light/Dark & **Notification System** captures are tracked in [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md).*</sub>

## Tech stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19.2 · Vite 8.2 · Tailwind CSS 4.3 · Lucide React |
| **Charts & PDF** | Chart.js 4.5 (`react-chartjs-2`) · `jspdf` · `jspdf-autotable` |
| **State** | React Context API (`AuthContext`, `AppContext`) + `localStorage` cache |
| **PWA & Offline** | `vite-plugin-pwa` (Workbox v7) · `sw-notifications.js` |
| **Backend & Auth** | Firebase 13.3 (Authentication + Cloud Firestore) |
| **Linting & CI** | `oxlint` · GitHub Actions (`.github/workflows/ci.yml`) |
| **Hosting** | Vercel (`vercel.json` SPA routing) |

```mermaid
flowchart LR
  subgraph Client["Browser / Installed PWA"]
    UI["React 19 + Vite SPA"]
    SW["Workbox Service Worker"]
    LS["localStorage Cache"]
  end

  subgraph Firebase["Firebase Cloud"]
    Auth["Firebase Auth"]
    DB["Cloud Firestore"]
  end

  UI <--> SW
  UI <--> LS
  UI <--> Auth
  UI <--> DB
  UI -->|"PDF / JSON"| Export["Statements & Backups"]
```

## Getting started

**Requirements:** Node.js 20 or newer, and `npm`.

### 1. Clone & install

```bash
git clone https://github.com/Rajdeep18-lab/campusflow.git
cd campusflow
npm install
```

### 2. Run locally

```bash
cp .env.example .env
# Add your Firebase web app config values in .env
npm run dev
```

Open `http://localhost:5173`.

### 3. Lint & build

```bash
npm run lint
npm run build
```

For full OS-specific setup instructions, see [docs/INSTALLATION.md](docs/INSTALLATION.md).

## Configuration

Copy `.env.example` to `.env`. Never commit `.env` or expose private credentials.

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | `.env` / Vercel | Firebase Web API key from Project Settings |
| `VITE_FIREBASE_AUTH_DOMAIN` | `.env` / Vercel | Firebase Auth domain (`<project-id>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | `.env` / Vercel | Firebase project identifier |
| `VITE_FIREBASE_STORAGE_BUCKET` | `.env` / Vercel | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `.env` / Vercel | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | `.env` / Vercel | Firebase Web App ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | `.env` / Vercel | Optional Analytics measurement ID |

## Deploy on Vercel

1. Push the repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com) (`vite.config.js` keeps `base: '/'` and `vercel.json` handles SPA routing).
3. Add all `VITE_FIREBASE_*` environment variables under **Project Settings → Environment Variables**.
4. Deploy with `npm run build` and output directory `dist`.

Once deployed over HTTPS, open the site on your phone and tap **Install app** (Android Chrome) or **Share → Add to Home Screen** (iOS Safari).

## Security & Privacy

- **Per-user isolation**: Firestore documents live under `/users/{uid}/...` and `localStorage` keys are scoped by `uid`.
- **Safe notification defaults**: Browser notification permission is only requested after user interaction; Quiet Hours suppress sounds and OS popups without discarding in-app history.
- **No trackers or exposed secrets**: `.env` is gitignored; only `.env.example` is committed.
- **Backup portability**: Export/import complete JSON backups and monthly PDF statements anytime.

## Project structure

```text
campusflow/
├── .github/workflows/      # GitHub Actions CI (lint & build)
├── docs/                   # ARCHITECTURE, FEATURES, INSTALLATION, SCREENSHOTS, banner.svg
├── public/                 # Midnight Aurora 3-bar favicons, PWA icons, manifest.json, sw-notifications.js
├── src/
│   ├── components/         # NotificationCenter, Toast, modals, drawers, shell & brand logo
│   ├── context/            # AuthContext & AppContext (Firestore sync + localStorage cache)
│   ├── firebase/           # Firebase initialization & Firestore helpers
│   ├── hooks/              # Custom React hooks (useFocusTrap, useCountUp)
│   ├── services/           # NotificationService (dedup, Quiet Hours, Web/SW dispatch)
│   ├── utils/              # Runway math, expense parser, category colors, PDF generator
│   └── views/              # Dashboard, Analytics, Expenses, Tasks, Calendar, Settings, Profile, Auth
├── .env.example            # Safe Firebase environment template
├── vercel.json             # Vercel SPA routing
└── vite.config.js          # Vite + vite-plugin-pwa (Workbox v7)
```

## License

Licensed under the [MIT License](LICENSE).

---

<div align="center">
  <sub>Built by <a href="https://github.com/Rajdeep18-lab">@Rajdeep18-lab</a> · React 19 + Vite 8 + Firebase · <a href="https://campusflow-sepia.vercel.app">Live Demo</a></sub>
</div>
