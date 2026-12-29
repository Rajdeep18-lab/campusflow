# CampusFlow Features

This document details all implemented features in **CampusFlow** and distinguishes them from planned future enhancements.

## Implemented Features

### 1. Overview (Student Life Dashboard)
- **Welcome Header**: Personalized time-of-day greeting, current date, contextual daily summary, and quick-action buttons for **Add Task** and **Add Expense**.
- **Smart Notifications**: Contextual alerts for overdue tasks, tasks due today, and low or exceeded monthly budgets.
- **Today's Snapshot**: Summary cards for Today's Spend, Pending Tasks, Completed Tasks, and Upcoming Deadlines.
- **Budget Runway**: Monthly budget progress bar, amount spent, remaining budget, safe daily spending pace, and days remaining in the month.
- **Today's Tasks**: Interactive task list with priority badges, due times, and one-click completion checkboxes.
- **Upcoming Deadlines**: Next 5 pending tasks with due dates, relative time indicators, and overdue highlighting.
- **Recent Expenses**: Latest 5 transactions with category, date, payment method, and amount.
- **Quick Repeat**: One-tap re-entry of frequently repeated expenses.

### 2. Expenses Management
- Full CRUD (Create, Read, Update, Delete) for expenses.
- Quick-add command parser (e.g., typing natural expense strings) and full structured form.
- Custom categories with configurable icons and colors.
- Payment method tracking (UPI, Cash, Card, etc.).
- Search, category filtering, and detailed expense drawer with duplicate/edit/delete actions.

### 3. Dedicated Analytics
- **Date & Range Filters**: Selected Month, Last 30 Days, Last 7 Days, and All Time.
- **Financial Summary KPIs**: Total Spent, Daily Average (Active Days), Highest Spend Day, Top Category, and Budget Utilization %.
- **Spending Heatmap**: Calendar grid visualizing daily spending intensity for the selected month.
- **Budget Forecast**: Month-end spending prediction based on current daily pace (explicitly labeled as a prediction).
- **Month-over-Month Comparison**: Side-by-side comparison of the selected month vs. the previous month.
- **Weekday vs. Weekend Analysis**: Average and total spend comparison.
- **Spending Trend & Category Breakdown**: Responsive Chart.js Bar/Line trend chart and Doughnut category distribution.
- **Recurring Expense Detection**: Identifies repeated expenses from history with confirm/dismiss review controls.
- **Savings Simulator**: Interactive hypothetical monthly budget slider to preview potential savings without modifying the saved budget unless explicitly confirmed.
- **Smart Insights**: Rule-based financial insights derived from actual transaction history.
- **Largest Transactions & Payment Methods**: Top 5 expenses and payment method distribution.

### 4. Tasks & Calendar
- **Tasks (`TodoView`)**: Create, edit, complete, and delete tasks with priorities (`high`, `medium`, `low`), due dates, and due times.
- **Calendar (`CalendarView`)**: Monthly calendar view displaying tasks and expenses by date.

### 5. Interactive Notification System
- **Notification Center (`NotificationCenter`)**: Bell icon with unread count badge in the header, All/Unread tabs, category icons (`Task`, `Completed`, `Overdue`, `Deadline`, `Expense`, `Budget`, `Calendar`, `Update`), relative timestamps, mark as read, mark all read, delete individual notifications, clear all with inline confirmation, and click-to-navigate routing.
- **Instant Toast Stack (`Toast`)**: Stacked real-time toast alerts with slide-in animation, status icons, manual close button, configurable auto-dismiss duration, hover-to-pause timer, and responsive mobile positioning.
- **Real Event Triggers (`NotificationService`)**: Deduplicated alerts from actual task creation/completion/deadlines/overdue items, expense additions, budget thresholds (50%/75%/90%/100%), upcoming calendar events, and PWA updates.
- **Notification Preferences (`SettingsView`)**: Master enable/disable switch, Task/Budget/Calendar/Expense toggles, reminder chime & volume, browser notification permission flow, Quiet Hours schedule, and Toast duration (`2.5s`, `3.5s`, `5s`).

### 6. Theme System (Midnight Aurora)
- **Light, Dark, and System Modes**: Automatic OS preference detection with manual override persisted in `localStorage`.
- **Midnight Aurora Palette & Branding**: High-contrast, cohesive light (`#F4F7FB`) and dark (`#0B1220`) themes with the Midnight Aurora 3-bar Rising Rules logo (`#38BDF8` / `#0284C7`) and Plus Jakarta Sans, Inter, and Geist typography.

### 7. Data, Backup & PWA
- **Firebase Authentication**: Email/password and Google sign-in.
- **Cloud Firestore**: Real-time per-user data synchronization.
- **JSON Backup & Import**: Export and restore local/cloud data.
- **PDF Reports**: Generate downloadable expense reports via `jspdf` and `jspdf-autotable`.
- **PWA Support**: Installable Progressive Web App with offline indicator and update prompt (`vite-plugin-pwa`).

---

## Planned Features
- Multi-currency conversion with live exchange rates.
- Shared/split expenses for roommates and group trips.
- Automated recurring expense scheduling.
