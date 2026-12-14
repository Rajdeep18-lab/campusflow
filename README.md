<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo/campusflow-logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="public/logo/campusflow-logo.svg" />
  <img src="public/logo/campusflow-logo.svg" alt="CampusFlow" width="260" />
</picture>

### Every rupee, every deadline, on one calm ledger.

A modern, offline-first student expense tracker, budget runway forecaster, and daily productivity manager built with the **Ledger & Margin** design system and **Rising Rules** brand identity.

[![Live Demo on Vercel](https://img.shields.io/badge/Live_Demo-campusflow--sepia.vercel.app-9E3F0C?style=for-the-badge&logo=vercel&logoColor=white)](https://campusflow-sepia.vercel.app)
[![GitHub Repository](https://img.shields.io/badge/GitHub-Rajdeep18--lab%2Fcampusflow-1D1B16?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Rajdeep18-lab/campusflow)
[![React 19](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-v13.3-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-2F6B4F?style=for-the-badge)](LICENSE)

<br />

<img src="docs/campusflow-preview.png" alt="CampusFlow — Ledger & Margin Student Finance Preview" width="100%" />

</div>

---

## Visual Preview

### Unified Overview & Budget Runway

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="CampusFlow Unified Overview Dashboard" width="100%" />
</p>

### Desktop & Mobile Gallery

| Expenses Ledger | Add Expense (Quick Command + Form) |
| :---: | :---: |
| <img src="docs/screenshots/expenses.png" alt="Expenses Ledger" width="100%" /> | <img src="docs/screenshots/add-expense.png" alt="Add Expense Modal" width="100%" /> |

| Expense Detail Drawer | Spending Trends & Category Analytics |
| :---: | :---: |
| <img src="docs/screenshots/expense-details.png" alt="Expense Detail Drawer" width="100%" /> | <img src="docs/screenshots/analytics.png" alt="Expense Analytics Section" width="100%" /> |

| Interactive Calendar | Tasks & Deadlines |
| :---: | :---: |
| <img src="docs/screenshots/calendar.png" alt="Calendar View" width="100%" /> | <img src="docs/screenshots/tasks.png" alt="Tasks and Deadlines" width="100%" /> |

| Mobile Overview (390×844) | Mobile Navigation Drawer | Login Screen |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-dashboard.png" alt="Mobile Dashboard" width="240" /> | <img src="docs/screenshots/mobile-navigation.png" alt="Mobile Navigation Drawer" width="240" /> | <img src="docs/screenshots/login.png" alt="Login Screen" width="420" /> |

---

## About CampusFlow

College students manage fixed monthly allowances alongside tight academic schedules. Mainstream finance apps are built around credit cards, investment portfolios, and bank-SMS scraping, while standalone to-do apps ignore financial discipline altogether.

**CampusFlow** brings both onto one calm, distraction-free ledger:

- **Zero-friction capture**: Log an expense with natural language (e.g., `240 canteen upi lunch with study group`) or structured fields.
- **Runway clarity**: See how many days your remaining monthly budget will last at your current daily spending pace.
- **Deadline visibility**: Track overdue, today, this-week, and upcoming academic tasks right next to daily spend.
- **Offline-first privacy**: All entries persist immediately in UID-scoped `localStorage` with optional Firebase Authentication and Cloud Firestore backup.

---

## Features

- **Unified Overview & Financial Analytics**: Single-destination dashboard combining the 31-segment **Budget Runway** bar, daily pace vs. safe daily spend metrics, Chart.js daily spending trend bars with dashed safe-pace threshold, stacked category distribution, recent transactions, and monthly insights.
- **Smart Expense Ledger**: Day-grouped timeline with search, sorting, horizontal category chip filters, mobile swipe-to-edit/delete, and a slide-over **Expense Detail Drawer** showing budget share, runway days affected, margin notes, and Edit / Duplicate / Delete actions.
- **Natural-Language Quick Entry & Command Palette**: Parse amount, category, payment method, date, and title directly from text, plus a global `Ctrl/Cmd + K` Command Palette to search entries, tasks, pages, and quick actions.
- **Monthly Budget Management**: Set or adjust monthly ceilings with live runway and safe-daily-spend previews before saving.
- **Tasks & Deadlines**: List and Board views grouped by *Overdue*, *Today*, *This week*, *Later*, and *Completed*, with inline quick-add, priority levels (*High*, *Medium*, *Low*), and subject tags.
- **Interactive Calendar**: Monthly grid displaying proportional daily spend circles and task deadline pills on desktop/tablet, plus a 7-day swipeable week strip and agenda on mobile.
- **Custom Categories**: Create custom categories with selectable Lucide icons and theme-aware light/dark colors.
- **Monthly PDF Statements**: Client-side A4 statement generation via `jsPDF` and `jspdf-autotable`, styled with the Rising Rules header, summary boxes, category breakdown, weekly summary, and itemized transaction log.
- **JSON Backup & Restore**: Export complete user-scoped ledger data to JSON or restore from a backup file.
- **Smart Notification Center & Sound Reminders**:
  - In-app Notification Center accessible from the header bell with unread badges, read/unread grouping, mark-all-read, and click-to-navigate.
  - Task reminders (*due today*, *due tomorrow*, *3 days before*, and *overdue*) plus configurable budget threshold alerts (`50%`, `75%`, `90%`, `100%`) triggered once per monthly period.
  - Explicit permission explanation dialog before requesting browser notifications, Service Worker `notificationclick` navigation, and an optional Web Audio API reminder chime with separate volume control and preview button.
- **PWA Installation & Offline Shell**: Installable standalone web app (`manifest.json` + Workbox service worker via `vite-plugin-pwa`), custom install banner, fallback install instructions modal for unsupported browsers, home-screen shortcuts, and update notifications.
- **Paper Light, Ink Dark & System Themes**: WCAG AA-conscious color palette using self-hosted `Fraunces Variable` and `Inter Variable` typography across all screens and charts.
- **Firebase Auth & Cloud Storage**: Email/Password authentication, password reset emails, profile updates, and UID-scoped Firestore data migration/storage.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **UI Framework** | React 19 (`19.2.8`), Vite 8 (`8.2.0`) |
| **Styling & Typography** | Tailwind CSS v4 (`4.3.3`), `@fontsource-variable/fraunces`, `@fontsource-variable/inter` |
| **Icons & Charts** | `lucide-react` (`1.28.0`), `chart.js` (`4.5.1`), `react-chartjs-2` (`5.3.1`) |
| **Authentication & Cloud** | Firebase Authentication & Cloud Firestore (`firebase` `13.3.0`) |
| **PDF & Micro-interactions** | `jspdf` (`4.2.1`), `jspdf-autotable` (`5.0.9`), `canvas-confetti` (`1.9.4`) |
| **PWA & Offline Caching** | `vite-plugin-pwa` (`1.3.0`), `workbox-window` (`7.4.1`), Web Audio API, Web Notifications API |
| **Linting & Deployment** | `oxlint` (`1.75.0`), Vercel (SPA routing via `vercel.json`) |

---

## Installation

### Prerequisites

- **Node.js** `18+` or `20+`
- **npm** (included with Node.js)

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/Rajdeep18-lab/campusflow.git
cd campusflow

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional for local fallback, required for Firebase sync)
cp .env.example .env

# 4. Start the development server
npm run dev

# 5. Build for production
npm run build

# 6. Preview the production build locally
npm run preview
```

---

## Environment Variables

Copy [`.env.example`](.env.example) to `.env` and populate your Firebase Web App credentials from **Firebase Console → Project Settings**:

```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

> `.env` and `.env*.local` are gitignored so credentials are never committed to the repository.

---

## Project Structure

```text
campusflow/
├── docs/
│   ├── campusflow-preview.png        # GitHub repository social preview banner
│   ├── screenshots/                  # Verified desktop & mobile screenshots
│   │   ├── dashboard.png
│   │   ├── expenses.png
│   │   ├── add-expense.png
│   │   ├── expense-details.png
│   │   ├── analytics.png
│   │   ├── calendar.png
│   │   ├── tasks.png
│   │   ├── mobile-dashboard.png
│   │   ├── mobile-navigation.png
│   │   └── login.png
│   ├── FEATURES.md
│   ├── FIREBASE_INTEGRATION.md
│   ├── PROJECT_REPORT.md
│   └── SYSTEM_ARCHITECTURE.md
├── public/
│   ├── logo/                         # Rising Rules SVG & transparent PNG brand assets
│   │   ├── campusflow-icon.svg
│   │   ├── campusflow-icon-dark.svg
│   │   ├── campusflow-icon.png
│   │   ├── campusflow-logo.svg
│   │   ├── campusflow-logo-dark.svg
│   │   └── campusflow-logo.png
│   ├── favicon.svg / favicon.ico / favicon-16.png / favicon-32.png
│   ├── apple-touch-icon.png
│   ├── icon-192.png / icon-512.png / icon-192-maskable.png / icon-512-maskable.png
│   ├── og-image.png
│   ├── manifest.json
│   └── sw-notifications.js           # Service worker notificationclick handler
├── src/
│   ├── components/
│   │   ├── brand/BrandLogo.jsx       # Rising Rules SVG & lockup components
│   │   ├── shell/                    # NavRail, CommandBar, ContextRail, MobileTabBar
│   │   ├── ui/Portal.jsx
│   │   ├── BudgetModal.jsx
│   │   ├── DownloadReportModal.jsx
│   │   ├── ExpenseDetailDrawer.jsx
│   │   ├── GlobalSearchModal.jsx
│   │   ├── MobileMoreDrawer.jsx
│   │   ├── NotificationCenter.jsx
│   │   ├── NotificationPermissionModal.jsx
│   │   ├── OnboardingModal.jsx
│   │   ├── PWAInstallBanner.jsx
│   │   ├── PWAInstallModal.jsx
│   │   ├── PWAStatus.jsx
│   │   ├── QuickAddExpenseModal.jsx
│   │   └── TaskModal.jsx
│   ├── context/
│   │   ├── AppContext.jsx            # Ledger state, runway, notifications & preferences
│   │   └── AuthContext.jsx           # Firebase Authentication lifecycle
│   ├── firebase/
│   │   ├── config.js
│   │   └── firestore.js
│   ├── hooks/
│   │   ├── useCountUp.js
│   │   └── useFocusTrap.js
│   ├── services/
│   │   └── NotificationService.js    # Task reminders, budget thresholds & dedup engine
│   ├── utils/
│   │   ├── authUtils.js
│   │   ├── categoryColors.js
│   │   ├── expenseParser.js
│   │   ├── pdfGenerator.js
│   │   ├── runwayUtils.js
│   │   └── soundUtils.js             # Web Audio API reminder chime
│   ├── views/
│   │   ├── AuthView.jsx
│   │   ├── CalendarView.jsx
│   │   ├── DashboardView.jsx         # Unified Overview + Analytics
│   │   ├── ExpenseView.jsx
│   │   ├── ProfileView.jsx
│   │   ├── SettingsView.jsx
│   │   └── TodoView.jsx
│   ├── App.jsx
│   ├── index.css                     # Ledger & Margin theme tokens & responsive styles
│   └── main.jsx
├── index.html
├── package.json
├── vercel.json
└── vite.config.js
```

---

## Future Improvements

- Recurring monthly expenses (e.g., mess fees, hostel rent, and transit passes) with one-tap confirmation.
- Real-time bidirectional Cloud Firestore listeners for multi-device instant sync.
- CSV export alongside monthly PDF statements and JSON backups.
- Optional Google OAuth provider configuration guide for campus Gmail accounts.

---

## License

This project is licensed under the [MIT License](LICENSE) — Copyright (c) 2026 Rajdeep.
