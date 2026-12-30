/**
 * NotificationService — CampusFlow Smart Notification, Reminder & Budget Alert Engine
 *
 * Features:
 *  - User-scoped deduplication and notification storage (isolated per UID)
 *  - Web Notifications + Service Worker showNotification (for installed PWA click-to-open)
 *  - Smart task reminders (overdue, due today, due tomorrow, upcoming deadlines)
 *  - Configurable budget threshold alerts (50%, 75%, 90%, 100%) once per budget period
 *  - Optional gentle reminder sound integration
 */

const COOLDOWN_MS = 12 * 60 * 60 * 1000; // 12 hours per task reminder dedup
const MAX_STORED_NOTIFICATIONS = 40;

const getLocalDateStr = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addDaysToDateStr = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateStr(d);
};

/* ── User-Scoped Storage Helpers ── */

export const getNotifStorageKeys = (uid) => {
  const scope = uid || 'guest';
  return {
    list: `campusflow_${scope}_notifications`,
    fired: `campusflow_${scope}_notif_fired`,
  };
};

export const loadUserNotifications = (uid) => {
  try {
    const { list } = getNotifStorageKeys(uid);
    const raw = localStorage.getItem(list);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveUserNotifications = (uid, items) => {
  try {
    const { list } = getNotifStorageKeys(uid);
    localStorage.setItem(list, JSON.stringify((items || []).slice(0, MAX_STORED_NOTIFICATIONS)));
  } catch { /* ignore quota */ }
};

const getFiredMap = (uid) => {
  try {
    const { fired } = getNotifStorageKeys(uid);
    return JSON.parse(localStorage.getItem(fired) || '{}');
  } catch {
    return {};
  }
};

const setFiredMap = (uid, map) => {
  try {
    const { fired } = getNotifStorageKeys(uid);
    localStorage.setItem(fired, JSON.stringify(map));
  } catch { /* ignore quota */ }
};

const wasFired = (uid, key, ttlMs = COOLDOWN_MS) => {
  const map = getFiredMap(uid);
  const ts = map[key];
  if (!ts) return false;
  if (ttlMs === Infinity) return true;
  return Date.now() - ts < ttlMs;
};

const markFired = (uid, key) => {
  const map = getFiredMap(uid);
  map[key] = Date.now();
  // Prune keys older than 45 days
  const cutoff = Date.now() - 45 * 24 * 60 * 60 * 1000;
  Object.keys(map).forEach(k => {
    if (map[k] < cutoff) delete map[k];
  });
  setFiredMap(uid, map);
};

export const resetBudgetAlertPeriod = (uid, monthKey) => {
  const map = getFiredMap(uid);
  const prefix = `budget-${monthKey}-`;
  Object.keys(map).forEach(k => {
    if (k.startsWith(prefix)) delete map[k];
  });
  setFiredMap(uid, map);
};

/* ── Permission Helpers ── */

export const getNotifPermission = () => {
  try {
    if (typeof window === 'undefined') return 'unsupported';
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission; // 'default' | 'granted' | 'denied'
  } catch {
    return 'unsupported';
  }
};

export const requestNotifPermission = async () => {
  try {
    if (typeof window === 'undefined') return 'unsupported';
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return await Notification.requestPermission();
  } catch {
    return 'unsupported';
  }
};

/* ── Browser / PWA Notification Dispatch ── */

export const dispatchBrowserNotification = async ({
  title,
  body,
  tag,
  targetPage = 'dashboard',
  silent = false,
  onClick,
}) => {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission !== 'granted') return false;

    // Prefer Service Worker registration so installed PWA notifications route clicks reliably
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          tag,
          icon: '/icon-512.png',
          badge: '/icon-192.png',
          data: { targetPage },
          silent,
        });
        return true;
      }
    }

    const n = new Notification(title, {
      body,
      tag,
      icon: '/icon-512.png',
      badge: '/icon-192.png',
      silent,
    });
    n.onclick = () => {
      try { window.focus(); } catch { /* ignore */ }
      if (onClick) onClick(targetPage);
      n.close();
    };
    return true;
  } catch {
    return false;
  }
};

/* ── Smart Task Reminders Evaluator ── */

export const evaluateTaskReminders = ({
  uid,
  todos = [],
  preferences = {},
  formatDate,
}) => {
  if (!preferences.notifTaskReminders) return [];
  if (!Array.isArray(todos) || todos.length === 0) return [];

  const todayStr = getLocalDateStr();
  const tomorrowStr = addDaysToDateStr(1);
  const threeDaysStr = addDaysToDateStr(3);
  const timing = preferences.reminderTiming || '1_day_before'; // 'same_day' | '1_day_before' | '3_days_before'
  const includeOverdue = preferences.notifOverdueTasks ?? true;
  const fmt = typeof formatDate === 'function' ? formatDate : (d => d);

  const generated = [];
  const pending = todos.filter(t => !t.completed);
  const nowTs = Date.now();

  // 0. Custom scheduled reminderDate + reminderTime (including missed reminders on reopen)
  pending
    .filter(t => Boolean(t.reminderDate))
    .forEach(task => {
      const rTime = task.reminderTime || '09:00';
      const targetDt = new Date(`${task.reminderDate}T${rTime}:00`);
      if (Number.isNaN(targetDt.getTime())) return;
      if (targetDt.getTime() <= nowTs) {
        const dedupKey = `task-custom-${task.id}-${task.reminderDate}-${rTime}`;
        if (!wasFired(uid, dedupKey, Infinity)) {
          markFired(uid, dedupKey);
          const isMissed = nowTs - targetDt.getTime() > 15 * 60 * 1000;
          generated.push({
            id: `notif-${dedupKey}`,
            dedupKey,
            category: isMissed ? 'task_overdue' : 'task_upcoming',
            title: isMissed ? 'Missed task reminder' : 'Scheduled task reminder',
            message: `"${task.title}" reminder (${fmt(task.reminderDate)} at ${rTime}).`,
            createdAt: new Date().toISOString(),
            read: false,
            targetPage: 'todos',
            targetId: task.id,
          });
        }
      }
    });

  // 1. Overdue tasks (grouped once per day to avoid spam)
  if (includeOverdue) {
    const overdue = pending.filter(t => t.dueDate && t.dueDate < todayStr);
    if (overdue.length > 0) {
      const dedupKey = `task-overdue-${todayStr}-${overdue.length}`;
      const dailyKey = `task-overdue-daily-${todayStr}`;
      if (!wasFired(uid, dailyKey, 24 * 60 * 60 * 1000)) {
        markFired(uid, dailyKey);
        generated.push({
          id: `notif-${dedupKey}-${Date.now()}`,
          dedupKey,
          category: 'task_overdue',
          title: overdue.length === 1 ? 'Overdue task' : `${overdue.length} overdue tasks`,
          message:
            overdue.length === 1
              ? `You have an overdue task: "${overdue[0].title}" (due ${fmt(overdue[0].dueDate)}).`
              : `You have ${overdue.length} overdue tasks, starting with "${overdue[0].title}".`,
          createdAt: new Date().toISOString(),
          read: false,
          targetPage: 'todos',
          targetId: overdue[0].id,
        });
      }
    }
  }

  // 2. Tasks due today
  pending
    .filter(t => t.dueDate === todayStr)
    .forEach(task => {
      const dedupKey = `task-today-${task.id}-${todayStr}`;
      if (!wasFired(uid, dedupKey, 24 * 60 * 60 * 1000)) {
        markFired(uid, dedupKey);
        generated.push({
          id: `notif-${dedupKey}`,
          dedupKey,
          category: 'task_upcoming',
          title: 'Task due today',
          message: `"${task.title}" is due today (${task.priority || 'Medium'} priority).`,
          createdAt: new Date().toISOString(),
          read: false,
          targetPage: 'todos',
          targetId: task.id,
        });
      }
    });

  // 3. Tasks due tomorrow (if timing >= 1 day before)
  if (timing === '1_day_before' || timing === '3_days_before') {
    pending
      .filter(t => t.dueDate === tomorrowStr)
      .forEach(task => {
        const dedupKey = `task-tomorrow-${task.id}-${todayStr}`;
        if (!wasFired(uid, dedupKey, 24 * 60 * 60 * 1000)) {
          markFired(uid, dedupKey);
          generated.push({
            id: `notif-${dedupKey}`,
            dedupKey,
            category: 'task_upcoming',
            title: 'Deadline tomorrow',
            message: `Your task "${task.title}" is due tomorrow (${fmt(task.dueDate)}).`,
            createdAt: new Date().toISOString(),
            read: false,
            targetPage: 'todos',
            targetId: task.id,
          });
        }
      });
  }

  // 4. Upcoming tasks 2–3 days out (if timing === '3_days_before')
  if (timing === '3_days_before') {
    pending
      .filter(t => t.dueDate && t.dueDate > tomorrowStr && t.dueDate <= threeDaysStr)
      .forEach(task => {
        const dedupKey = `task-upcoming-${task.id}-${todayStr}`;
        if (!wasFired(uid, dedupKey, 24 * 60 * 60 * 1000)) {
          markFired(uid, dedupKey);
          generated.push({
            id: `notif-${dedupKey}`,
            dedupKey,
            category: 'task_upcoming',
            title: 'Upcoming assignment deadline',
            message: `"${task.title}" is due on ${fmt(task.dueDate)}.`,
            createdAt: new Date().toISOString(),
            read: false,
            targetPage: 'todos',
            targetId: task.id,
          });
        }
      });
  }

  return generated;
};

/* ── Smart Budget Threshold Evaluator ── */

export const evaluateBudgetAlerts = ({
  uid,
  monthlySpent = 0,
  monthlyBudget = 0,
  preferences = {},
  formatCurrency,
}) => {
  if (!preferences.notifBudgetLimit) return [];
  if (!monthlyBudget || monthlyBudget <= 0) return [];

  const todayStr = getLocalDateStr();
  const monthKey = todayStr.substring(0, 7);
  const pct = (monthlySpent / monthlyBudget) * 100;
  const fmt = typeof formatCurrency === 'function' ? formatCurrency : (n => String(n));

  const thresholdsConfig = preferences.budgetAlertThresholds || {
    50: false,
    75: true,
    90: true,
    100: true,
  };

  const enabledThresholds = [50, 75, 90, 100].filter(t => thresholdsConfig[t]);
  if (enabledThresholds.length === 0) return [];

  // Find all newly crossed enabled thresholds for this month
  const newlyCrossed = [];
  enabledThresholds.forEach(threshold => {
    if (pct >= threshold) {
      const key = `budget-${monthKey}-${threshold}`;
      if (!wasFired(uid, key, Infinity)) {
        markFired(uid, key);
        newlyCrossed.push(threshold);
      }
    }
  });

  if (newlyCrossed.length === 0) return [];

  // Notify once for the highest newly crossed threshold so user isn't flooded with stacked alerts
  const highest = Math.max(...newlyCrossed);
  const remaining = monthlyBudget - monthlySpent;
  const roundedPct = Math.round(pct);

  let title = `Budget alert (${highest}% reached)`;
  let message = `You have used ${roundedPct}% of your monthly budget.`;
  let category = 'budget_warning';

  if (highest >= 100) {
    title = monthlySpent > monthlyBudget ? 'Monthly budget exceeded' : 'Monthly budget exhausted';
    category = 'budget_exhausted';
    message =
      monthlySpent > monthlyBudget
        ? `You have exceeded your ${fmt(monthlyBudget)} monthly budget (spent ${fmt(monthlySpent)}).`
        : `You have reached 100% of your ${fmt(monthlyBudget)} monthly budget.`;
  } else if (highest >= 90) {
    category = 'budget_exhausted';
    message = `Your monthly spending is approaching its limit (${roundedPct}% used, ${fmt(remaining)} left).`;
  } else if (highest >= 75) {
    message = `You have used ${roundedPct}% of your monthly budget. ${fmt(remaining)} remaining.`;
  } else {
    message = `You have used ${roundedPct}% of your monthly budget (${fmt(monthlySpent)} of ${fmt(monthlyBudget)}).`;
  }

  return [
    {
      id: `notif-budget-${monthKey}-${highest}-${Date.now()}`,
      dedupKey: `budget-${monthKey}-${highest}`,
      category,
      title,
      message,
      createdAt: new Date().toISOString(),
      read: false,
      targetPage: 'dashboard',
      targetId: null,
    },
  ];
};

/* ── Daily Expense Logging Reminder Evaluator ── */

export const evaluateExpenseReminder = ({
  uid,
  expenses = [],
  preferences = {},
}) => {
  if (!preferences.notifExpenseReminders) return [];
  const now = new Date();
  if (now.getHours() < 19) return []; // Gentle evening reminder only

  const todayStr = getLocalDateStr(now);
  const hasTodayEntry = expenses.some(e => e.date === todayStr);
  if (hasTodayEntry) return [];

  const dedupKey = `expense-reminder-${todayStr}`;
  if (wasFired(uid, dedupKey, 24 * 60 * 60 * 1000)) return [];

  markFired(uid, dedupKey);
  return [
    {
      id: `notif-${dedupKey}`,
      dedupKey,
      category: 'expense_reminder',
      title: 'Daily ledger check-in',
      message: 'No expenses logged yet today — add any canteen, travel, or campus spends.',
      createdAt: now.toISOString(),
      read: false,
      targetPage: 'expenses',
      targetId: null,
    },
  ];
};

/* ── Quiet Hours Helper ── */

export const isWithinQuietHours = (preferences = {}, now = new Date()) => {
  if (!preferences.quietHoursEnabled) return false;
  const startStr = preferences.quietHoursStart || '22:00';
  const endStr = preferences.quietHoursEnd || '07:00';
  const [sh, sm] = startStr.split(':').map(Number);
  const [eh, em] = endStr.split(':').map(Number);
  if ([sh, sm, eh, em].some(n => Number.isNaN(n))) return false;
  const curMin = now.getHours() * 60 + now.getMinutes();
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  if (startMin === endMin) return false;
  if (startMin < endMin) {
    return curMin >= startMin && curMin < endMin;
  }
  return curMin >= startMin || curMin < endMin;
};

/* ── Calendar Event Reminders Evaluator ── */

export const evaluateCalendarReminders = ({
  uid,
  todos = [],
  preferences = {},
  formatDate,
}) => {
  if (preferences.notificationsEnabled === false) return [];
  if (!preferences.notifCalendarReminders) return [];
  if (!Array.isArray(todos) || todos.length === 0) return [];

  const todayStr = getLocalDateStr();
  const tomorrowStr = addDaysToDateStr(1);
  const fmt = typeof formatDate === 'function' ? formatDate : (d => d);
  const upcoming = todos.filter(
    t => !t.completed && (t.dueDate === todayStr || t.dueDate === tomorrowStr)
  );
  if (upcoming.length === 0) return [];

  const dedupKey = `calendar-events-${todayStr}-${upcoming.length}`;
  if (wasFired(uid, dedupKey, 24 * 60 * 60 * 1000)) return [];
  markFired(uid, dedupKey);

  const first = upcoming[0];
  return [
    {
      id: `notif-${dedupKey}`,
      dedupKey,
      category: 'calendar_event',
      title: upcoming.length === 1 ? 'Upcoming calendar event' : `${upcoming.length} upcoming calendar events`,
      message:
        upcoming.length === 1
          ? `"${first.title}" is scheduled on ${fmt(first.dueDate)}.`
          : `"${first.title}" and ${upcoming.length - 1} other item(s) on your calendar soon.`,
      createdAt: new Date().toISOString(),
      read: false,
      targetPage: 'calendar',
      targetId: first.id,
    },
  ];
};

/* ── Scheduler ── */

let _intervalId = null;

export const startNotifScheduler = (onTick, intervalMs = 15 * 60 * 1000) => {
  stopNotifScheduler();
  if (typeof onTick !== 'function') return;
  onTick();
  _intervalId = setInterval(onTick, intervalMs);
};

export const stopNotifScheduler = () => {
  if (_intervalId !== null) {
    clearInterval(_intervalId);
    _intervalId = null;
  }
};
