import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  getNotifPermission,
  requestNotifPermission,
  loadUserNotifications,
  saveUserNotifications,
  getNotifStorageKeys,
  dispatchBrowserNotification,
  evaluateTaskReminders,
  evaluateBudgetAlerts,
  evaluateExpenseReminder,
  evaluateCalendarReminders,
  isWithinQuietHours,
  resetBudgetAlertPeriod,
  startNotifScheduler,
  stopNotifScheduler,
} from '../services/NotificationService';
import { playReminderChime } from '../utils/soundUtils';
import { useAuth } from './AuthContext';
import {
  migrateLocalDataToFirestore,
  fetchUserFirestoreData,
  syncExpenseToFirestore,
  deleteExpenseFromFirestore,
  syncTodoToFirestore,
  deleteTodoFromFirestore,
  syncBudgetToFirestore,
  syncProfileToFirestore,
  syncPreferencesToFirestore,
  syncCategoriesToFirestore,
} from '../firebase/firestore';

const getRecordTimestamp = (item) => {
  const ts = item?.updatedAt?.toMillis?.()
    ?? (typeof item?.updatedAt === 'string' ? Date.parse(item.updatedAt) : null)
    ?? (typeof item?.createdAt === 'string' ? Date.parse(item.createdAt) : 0);
  return Number.isFinite(ts) ? ts : 0;
};

const mergeRecordsById = (localList = [], remoteList = []) => {
  const map = new Map();
  [...remoteList, ...localList].forEach((item) => {
    if (!item || !item.id) return;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
      return;
    }
    const existingTs = getRecordTimestamp(existing);
    const nextTs = getRecordTimestamp(item);
    map.set(item.id, nextTs >= existingTs ? { ...existing, ...item } : { ...item, ...existing });
  });
  return Array.from(map.values()).sort((a, b) => getRecordTimestamp(b) - getRecordTimestamp(a));
};

const safeParseJSON = (raw, fallback) => {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};
import { computeBudgetRunway } from '../utils/runwayUtils';

const AppContext = createContext();

const defaultProfile = {
  name: '',
  avatarUrl: null,
  theme: 'dark',
  isOnboarded: false,
};

export const defaultPreferences = {
  currency: 'INR',
  dateFormat: 'DD/MM/YYYY',
  firstDayOfWeek: 'Monday',
  defaultCategory: 'Food',
  defaultPaymentMethod: 'UPI',
  expenseConfirmation: true,
  notificationsEnabled: true,
  browserNotificationsEnabled: true,
  notifBudgetLimit: true,
  budgetAlertThresholds: { 50: false, 75: true, 90: true, 100: true },
  notifExpenseReminders: true,
  notifTaskReminders: true,
  notifOverdueTasks: true,
  notifCalendarReminders: true,
  reminderTiming: '1_day_before', // 'same_day' | '1_day_before' | '3_days_before'
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  toastDuration: 3500,
  soundEnabled: false,
  soundVolume: 0.5,
  themeMode: 'dark', // 'light' | 'dark' | 'system'
};

export const getLocalDateStr = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  CAD: 'C$',
  AUD: 'A$',
};

// Helper to get storage keys based on user UID
const getUserStorageKeys = (uid) => {
  if (!uid) {
    return {
      profile: 'campusflow_profile_v2',
      expenses: 'campusflow_expenses_v2',
      budget: 'campusflow_budget_v2',
      todos: 'campusflow_todos_v2',
      categories: 'campusflow_categories_v2',
      preferences: 'campusflow_preferences_v2',
      migrated: 'campusflow_migrated_v2',
      deletedExpenses: 'campusflow_deleted_expenses_v2',
      deletedTodos: 'campusflow_deleted_todos_v2',
    };
  }
  return {
    profile: `campusflow_${uid}_profile`,
    expenses: `campusflow_${uid}_expenses`,
    budget: `campusflow_${uid}_budget`,
    todos: `campusflow_${uid}_todos`,
    categories: `campusflow_${uid}_categories`,
    preferences: `campusflow_${uid}_preferences`,
    migrated: `campusflow_${uid}_migrated`,
    deletedExpenses: `campusflow_${uid}_deleted_expenses`,
    deletedTodos: `campusflow_${uid}_deleted_todos`,
  };
};

const readTombstones = (key) => {
  try {
    const parsed = safeParseJSON(localStorage.getItem(key), []);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
};

const addTombstone = (key, id) => {
  if (!key || !id) return;
  try {
    const next = readTombstones(key);
    next.add(id);
    const arr = Array.from(next).slice(-500);
    localStorage.setItem(key, JSON.stringify(arr));
  } catch { /* ignore quota */ }
};

export const AppProvider = ({ children }) => {
  const { currentUser, updateUserProfile } = useAuth();
  const currentUid = currentUser?.uid || null;

  // Initial load helper (non-destructive: merges UID-scoped + legacy v2 keys without deleting legacy data)
  const loadInitialData = useCallback((uid) => {
    const keys = getUserStorageKeys(uid);
    let loadedProfile = { ...defaultProfile };
    let loadedExpenses = [];
    let loadedBudget = 0;
    let loadedTodos = [];
    let loadedCategories = [];
    let loadedPreferences = { ...defaultPreferences };

    try {
      const legacyProfile = safeParseJSON(localStorage.getItem('campusflow_profile_v2'), null);
      const legacyExpenses = safeParseJSON(localStorage.getItem('campusflow_expenses_v2'), []);
      const legacyBudget = safeParseJSON(localStorage.getItem('campusflow_budget_v2'), 0);
      const legacyTodos = safeParseJSON(localStorage.getItem('campusflow_todos_v2'), []);
      const legacyCategories = safeParseJSON(localStorage.getItem('campusflow_categories_v2'), []);
      const legacyPrefs = safeParseJSON(localStorage.getItem('campusflow_preferences_v2'), null);

      const savedProfile = safeParseJSON(localStorage.getItem(keys.profile), null);
      const savedExpenses = safeParseJSON(localStorage.getItem(keys.expenses), []);
      const savedBudget = safeParseJSON(localStorage.getItem(keys.budget), 0);
      const savedTodos = safeParseJSON(localStorage.getItem(keys.todos), []);
      const savedCategories = safeParseJSON(localStorage.getItem(keys.categories), []);
      const savedPreferences = safeParseJSON(localStorage.getItem(keys.preferences), null);

      loadedProfile = {
        ...defaultProfile,
        ...(legacyProfile || {}),
        ...(savedProfile || {}),
      };
      if (!loadedProfile.name && currentUser?.displayName) {
        loadedProfile.name = currentUser.displayName;
      }
      if (!loadedProfile.avatarUrl && currentUser?.photoURL) {
        loadedProfile.avatarUrl = currentUser.photoURL;
      }

      if (uid) {
        // Non-destructive merge: recover legacy expenses/todos/categories while respecting deletion tombstones
        const deletedExpIds = readTombstones(keys.deletedExpenses);
        const deletedTodoIds = readTombstones(keys.deletedTodos);
        const isAlreadyMigrated = localStorage.getItem(keys.migrated);
        const safeScopedExpenses = (Array.isArray(savedExpenses) ? savedExpenses : []).filter(e => !deletedExpIds.has(e?.id));
        const safeLegacyExpenses = (Array.isArray(legacyExpenses) ? legacyExpenses : []).filter(e => !deletedExpIds.has(e?.id));
        const safeScopedTodos = (Array.isArray(savedTodos) ? savedTodos : []).filter(t => !deletedTodoIds.has(t?.id));
        const safeLegacyTodos = (Array.isArray(legacyTodos) ? legacyTodos : []).filter(t => !deletedTodoIds.has(t?.id));

        loadedExpenses = safeScopedExpenses.length > 0
          ? safeScopedExpenses
          : mergeRecordsById(safeScopedExpenses, safeLegacyExpenses);
        loadedTodos = safeScopedTodos.length > 0
          ? safeScopedTodos
          : mergeRecordsById(safeScopedTodos, safeLegacyTodos);
        loadedCategories = (Array.isArray(savedCategories) && savedCategories.length > 0)
          ? savedCategories
          : (Array.isArray(legacyCategories) ? legacyCategories : []);
        loadedBudget = (typeof savedBudget === 'number' && savedBudget > 0)
          ? savedBudget
          : (typeof legacyBudget === 'number' ? legacyBudget : 0);

        const parsedPrefs = savedPreferences || legacyPrefs;
        if (parsedPrefs && typeof parsedPrefs === 'object') {
          loadedPreferences = {
            ...defaultPreferences,
            ...parsedPrefs,
            budgetAlertThresholds: {
              ...defaultPreferences.budgetAlertThresholds,
              ...(parsedPrefs?.budgetAlertThresholds || {}),
            },
          };
        }

        if (!isAlreadyMigrated && (loadedExpenses.length > 0 || loadedTodos.length > 0 || loadedBudget > 0)) {
          localStorage.setItem(keys.migrated, 'true');
        }
      } else {
        loadedExpenses = Array.isArray(savedExpenses) ? savedExpenses : [];
        loadedTodos = Array.isArray(savedTodos) ? savedTodos : [];
        loadedCategories = Array.isArray(savedCategories) ? savedCategories : [];
        loadedBudget = typeof savedBudget === 'number' ? savedBudget : 0;
        if (savedPreferences && typeof savedPreferences === 'object') {
          loadedPreferences = {
            ...defaultPreferences,
            ...savedPreferences,
            budgetAlertThresholds: {
              ...defaultPreferences.budgetAlertThresholds,
              ...(savedPreferences?.budgetAlertThresholds || {}),
            },
          };
        }
      }
    } catch (e) {
      console.error('[CampusFlow] Failed to load data from storage:', e);
    }

    return {
      profile: loadedProfile,
      expenses: loadedExpenses,
      budget: loadedBudget,
      todos: loadedTodos,
      categories: loadedCategories,
      preferences: loadedPreferences,
    };
  }, [currentUser]);

  const initialData = loadInitialData(currentUid);

  const [profile, setProfile] = useState(initialData.profile);
  const [expenses, setExpenses] = useState(initialData.expenses);
  const [monthlyBudget, setMonthlyBudget] = useState(initialData.budget);
  const [todos, setTodos] = useState(initialData.todos);
  const [customCategories, setCustomCategories] = useState(initialData.categories);
  const [preferences, setPreferences] = useState(initialData.preferences);

  // Guard preventing stale state writes from overwriting another user's localStorage during UID transitions
  const hydratedUidRef = useRef(currentUid);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'offline'

  const reconcileWithCloud = useCallback(async (uid, localSnapshot) => {
    if (!uid) return;
    setSyncStatus('syncing');
    const cloud = await fetchUserFirestoreData(uid);
    if (!cloud) {
      setSyncStatus('offline');
      return;
    }

    const keys = getUserStorageKeys(uid);
    const deletedExpIds = readTombstones(keys.deletedExpenses);
    const deletedTodoIds = readTombstones(keys.deletedTodos);

    const cloudExpensesFiltered = (cloud.expenses || []).filter(e => !deletedExpIds.has(e?.id));
    const cloudTodosFiltered = (cloud.todos || []).filter(t => !deletedTodoIds.has(t?.id));

    // Retry pending cloud deletions for any tombstoned records that still exist in Firestore
    (cloud.expenses || []).forEach(e => {
      if (e?.id && deletedExpIds.has(e.id)) deleteExpenseFromFirestore(uid, e.id);
    });
    (cloud.todos || []).forEach(t => {
      if (t?.id && deletedTodoIds.has(t.id)) deleteTodoFromFirestore(uid, t.id);
    });

    const mergedExpenses = mergeRecordsById(
      (localSnapshot.expenses || []).filter(e => !deletedExpIds.has(e?.id)),
      cloudExpensesFiltered
    );
    const mergedTodos = mergeRecordsById(
      (localSnapshot.todos || []).filter(t => !deletedTodoIds.has(t?.id)),
      cloudTodosFiltered
    );
    const mergedBudget =
      typeof localSnapshot.budget === 'number' && localSnapshot.budget > 0
        ? localSnapshot.budget
        : (typeof cloud.monthlyBudget === 'number' ? cloud.monthlyBudget : 0);
    const mergedCategories =
      Array.isArray(cloud.categories) && cloud.categories.length > 0
        ? mergeRecordsById(localSnapshot.categories, cloud.categories)
        : localSnapshot.categories;
    const mergedProfile = {
      ...defaultProfile,
      ...(cloud.profile || {}),
      ...(localSnapshot.profile?.name ? localSnapshot.profile : {}),
    };
    const mergedPrefs = cloud.preferences
      ? {
          ...defaultPreferences,
          ...cloud.preferences,
          ...localSnapshot.preferences,
          budgetAlertThresholds: {
            ...defaultPreferences.budgetAlertThresholds,
            ...(cloud.preferences?.budgetAlertThresholds || {}),
            ...(localSnapshot.preferences?.budgetAlertThresholds || {}),
          },
        }
      : localSnapshot.preferences;

    if (hydratedUidRef.current !== uid) return;

    setExpenses(mergedExpenses);
    setTodos(mergedTodos);
    setMonthlyBudget(mergedBudget);
    setCustomCategories(mergedCategories);
    setProfile(mergedProfile);
    setPreferences(mergedPrefs);

    // Push any local-only records (e.g. recovered from legacy keys or created offline) up to Firestore safely
    const cloudExpIds = new Set((cloud.expenses || []).map(e => e.id));
    const cloudTodoIds = new Set((cloud.todos || []).map(t => t.id));
    const missingExpenses = mergedExpenses.filter(e => !cloudExpIds.has(e.id));
    const missingTodos = mergedTodos.filter(t => !cloudTodoIds.has(t.id));
    const needBudgetPush = mergedBudget > 0 && (!cloud.monthlyBudget || cloud.monthlyBudget <= 0);

    if (missingExpenses.length > 0 || missingTodos.length > 0 || needBudgetPush) {
      await migrateLocalDataToFirestore(uid, {
        profile: mergedProfile,
        monthlyBudget: mergedBudget,
        expenses: missingExpenses,
        todos: missingTodos,
        categories: mergedCategories,
      });
    }

    setSyncStatus('synced');
  }, []);

  // When authenticated user changes, reload local data synchronously guard-first, then reconcile with Firestore
  useEffect(() => {
    const data = loadInitialData(currentUid);
    hydratedUidRef.current = currentUid;
    setProfile(data.profile);
    setExpenses(data.expenses);
    setMonthlyBudget(data.budget);
    setTodos(data.todos);
    setCustomCategories(data.categories);
    setPreferences(data.preferences);
    setNotifications(loadUserNotifications(currentUid));

    if (currentUid) {
      reconcileWithCloud(currentUid, data);
    } else {
      setSyncStatus('idle');
    }
  }, [currentUid, loadInitialData, reconcileWithCloud]);

  // Re-sync cleanly when browser returns online
  useEffect(() => {
    if (typeof window === 'undefined' || !currentUid) return;
    const onOnline = () => {
      const data = loadInitialData(currentUid);
      reconcileWithCloud(currentUid, data);
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [currentUid, loadInitialData, reconcileWithCloud]);

  // UI & Navigation States
  const [activePage, setActivePageState] = useState('dashboard');
  const setActivePage = useCallback((page) => {
    setActivePageState(page === 'analytics' ? 'dashboard' : page);
  }, []);
  const [toasts, setToasts] = useState([]);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [railPinned, setRailPinned] = useState(() => {
    try {
      return localStorage.getItem('campusflow_rail_pinned') === 'true';
    } catch {
      return false;
    }
  });

  const toggleRailPinned = useCallback(() => {
    setRailPinned(prev => {
      const next = !prev;
      try { localStorage.setItem('campusflow_rail_pinned', String(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  // Notification permission & Notification Center state (user-scoped)
  const [notifPermission, setNotifPermission] = useState(() => getNotifPermission());
  const [notifications, setNotifications] = useState(() => loadUserNotifications(currentUid));
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isNotifPermissionModalOpen, setIsNotifPermissionModalOpen] = useState(false);

  // PWA Installation state
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [isPWAInstalled, setIsPWAInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator?.standalone === true
    );
  });
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  // Modal & Detail States
  const [isQuickAddExpenseOpen, setIsQuickAddExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [prefilledDate, setPrefilledDate] = useState(null);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const [resolvedTheme, setResolvedTheme] = useState(() => {
    const mode = initialData.preferences?.themeMode || initialData.profile?.theme || 'dark';
    if (mode === 'system' && typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return mode === 'light' ? 'light' : 'dark';
  });

  // Theme Resolution: Support Light, Dark, or System
  useEffect(() => {
    const mode = preferences.themeMode || profile.theme || 'dark';

    const applyTheme = (themeName) => {
      document.documentElement.setAttribute('data-theme', themeName);
      document.documentElement.classList.toggle('dark', themeName === 'dark');
      setResolvedTheme(themeName);
    };

    if (mode === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(media.matches ? 'dark' : 'light');

      const listener = (e) => applyTheme(e.matches ? 'dark' : 'light');
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    } else {
      applyTheme(mode);
    }
  }, [preferences.themeMode, profile.theme]);

  // Synchronize to LocalStorage using user-scoped keys (guarded against UID race condition)
  useEffect(() => {
    if (hydratedUidRef.current !== currentUid) return;
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.profile, JSON.stringify(profile));
    } catch (e) {
      console.error('Failed to save profile', e);
    }
  }, [profile, currentUid]);

  useEffect(() => {
    if (hydratedUidRef.current !== currentUid) return;
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.expenses, JSON.stringify(expenses));
    } catch (e) {
      console.error('Failed to save expenses', e);
    }
  }, [expenses, currentUid]);

  useEffect(() => {
    if (hydratedUidRef.current !== currentUid) return;
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.budget, JSON.stringify(monthlyBudget));
    } catch (e) {
      console.error('Failed to save budget', e);
    }
  }, [monthlyBudget, currentUid]);

  useEffect(() => {
    if (hydratedUidRef.current !== currentUid) return;
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.todos, JSON.stringify(todos));
    } catch (e) {
      console.error('Failed to save todos', e);
    }
  }, [todos, currentUid]);

  useEffect(() => {
    if (hydratedUidRef.current !== currentUid) return;
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.categories, JSON.stringify(customCategories));
    } catch (e) {
      console.error('Failed to save custom categories', e);
    }
  }, [customCategories, currentUid]);

  useEffect(() => {
    if (hydratedUidRef.current !== currentUid) return;
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.preferences, JSON.stringify(preferences));
    } catch (e) {
      console.error('Failed to save preferences', e);
    }
  }, [preferences, currentUid]);

  // Stacked Instant Toast Helpers (pause/dismiss handled per toast item)
  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success', options = {}) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts(prev => [
      {
        id,
        message,
        type,
        duration: options.duration ?? prefsRef.current?.toastDuration ?? 3500,
      },
      ...prev,
    ].slice(0, 4));
    return id;
  }, []);

  // Atomic Modal Openers (prevents stale editing state or unopened modals)
  const openExpenseDetail = useCallback((expense) => {
    if (!expense) return;
    setSelectedExpense(expense);
  }, []);

  const openAddExpenseModal = useCallback((dateStr = null) => {
    setSelectedExpense(null);
    setEditingExpense(null);
    setPrefilledDate(typeof dateStr === 'string' ? dateStr : null);
    setIsQuickAddExpenseOpen(true);
  }, []);

  const openEditExpenseModal = useCallback((expense) => {
    if (!expense) return;
    setSelectedExpense(null);
    setPrefilledDate(null);
    setEditingExpense(expense);
    setIsQuickAddExpenseOpen(true);
  }, []);

  const openAddTaskModal = useCallback((dateStr = null) => {
    setEditingTask(null);
    setPrefilledDate(typeof dateStr === 'string' ? dateStr : null);
    setIsTaskModalOpen(true);
  }, []);

  const openEditTaskModal = useCallback((task) => {
    if (!task) return;
    setPrefilledDate(null);
    setEditingTask(task);
    setIsTaskModalOpen(true);
  }, []);

  // ── Currency and Date Formatting Helpers ──
  const currencySymbol = CURRENCY_SYMBOLS[preferences.currency] || '₹';

  const formatCurrency = useCallback((amount) => {
    const num = Number(amount) || 0;
    return `${currencySymbol}${num.toLocaleString('en-IN')}`;
  }, [currencySymbol]);

  const formatDate = useCallback((dateString) => {
    if (!dateString) return '';
    try {
      const parts = dateString.split('-');
      if (parts.length === 3) {
        const [year, month, day] = parts;
        if (preferences.dateFormat === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
        if (preferences.dateFormat === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
        return `${day}/${month}/${year}`;
      }
      return dateString;
    } catch {
      return dateString;
    }
  }, [preferences.dateFormat]);

  // ── Persist user-scoped notifications ──
  useEffect(() => {
    saveUserNotifications(currentUid, notifications);
  }, [notifications, currentUid]);

  // ── PWA Install & Shortcut Handlers ──
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = (e) => {
      if (e.matches) {
        setIsPWAInstalled(true);
        setDeferredInstallPrompt(null);
      }
    };
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setIsPWAInstalled(true);
      setDeferredInstallPrompt(null);
      setIsInstallModalOpen(false);
      showToast('CampusFlow installed on your device!', 'success');
    };

    media.addEventListener?.('change', onDisplayChange);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      media.removeEventListener?.('change', onDisplayChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [showToast]);

  // Handle manifest shortcuts (?action=add-expense / ?action=add-task) and notification ?page=
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const page = params.get('page');
    let handled = false;
    if (page && ['dashboard', 'expenses', 'todos', 'calendar', 'profile', 'settings'].includes(page)) {
      setActivePage(page);
      handled = true;
    }
    if (action === 'add-expense') {
      openAddExpenseModal();
      handled = true;
    } else if (action === 'add-task') {
      openAddTaskModal();
      handled = true;
    }
    if (handled) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [setActivePage, openAddExpenseModal, openAddTaskModal]);

  // Listen to Service Worker notification clicks while app is open
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onSWMessage = (event) => {
      if (event.data?.type === 'NOTIFICATION_NAVIGATE' && event.data?.page) {
        setActivePage(event.data.page);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSWMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSWMessage);
  }, [setActivePage]);

  const triggerInstallPrompt = useCallback(async () => {
    if (!deferredInstallPrompt) return 'unavailable';
    try {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredInstallPrompt(null);
        setIsPWAInstalled(true);
      }
      return outcome;
    } catch {
      return 'unavailable';
    }
  }, [deferredInstallPrompt]);

  const openInstallExperience = useCallback(async () => {
    if (isPWAInstalled) return;
    if (deferredInstallPrompt) {
      await triggerInstallPrompt();
    } else {
      setIsInstallModalOpen(true);
    }
  }, [isPWAInstalled, deferredInstallPrompt, triggerInstallPrompt]);

  // ── Smart Notification & Sound Helpers ──
  const todosRef = useRef(todos);
  const expensesRef = useRef(expenses);
  const prefsRef = useRef(preferences);
  const uidRef = useRef(currentUid);

  useEffect(() => { todosRef.current = todos; }, [todos]);
  useEffect(() => { expensesRef.current = expenses; }, [expenses]);
  useEffect(() => { prefsRef.current = preferences; }, [preferences]);
  useEffect(() => { uidRef.current = currentUid; }, [currentUid]);

  const pushNotificationItems = useCallback((newItems, { allowSound = true, allowBrowser = true } = {}) => {
    if (!Array.isArray(newItems) || newItems.length === 0) return;
    const activePrefs = prefsRef.current;
    if (activePrefs.notificationsEnabled === false) return;

    const addedItems = [];
    setNotifications(prev => {
      const existingDedup = new Set(prev.map(n => n.dedupKey).filter(Boolean));
      const fresh = newItems.filter(item => !item.dedupKey || !existingDedup.has(item.dedupKey));
      if (fresh.length === 0) return prev;
      addedItems.push(...fresh);
      return [...fresh, ...prev].slice(0, 40);
    });

    if (addedItems.length === 0) return;

    const quietNow = isWithinQuietHours(activePrefs);
    const wantsSound = !quietNow && allowSound && Boolean(activePrefs.soundEnabled);
    if (wantsSound) {
      playReminderChime({ volume: activePrefs.soundVolume ?? 0.5 });
    }

    if (
      !quietNow &&
      allowBrowser &&
      activePrefs.browserNotificationsEnabled !== false &&
      getNotifPermission() === 'granted'
    ) {
      // Dispatch at most top 2 browser alerts per batch to stay calm & non-intrusive
      addedItems.slice(0, 2).forEach(item => {
        dispatchBrowserNotification({
          title: item.title,
          body: item.message,
          tag: item.dedupKey || item.id,
          targetPage: item.targetPage || 'dashboard',
          silent: wantsSound, // avoid double OS sound if CampusFlow chime played
          onClick: (page) => setActivePage(page),
        });
      });
    }
  }, [setActivePage]);

  // Listen for Service Worker update events to add an app_update notification
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onSwUpdate = () => {
      const todayKey = getLocalDateStr();
      pushNotificationItems(
        [
          {
            id: `notif-app-update-${todayKey}`,
            dedupKey: `app-update-${todayKey}`,
            category: 'app_update',
            title: 'CampusFlow update ready',
            message: 'A new version of CampusFlow is available. Reload from the update prompt to apply it.',
            createdAt: new Date().toISOString(),
            read: false,
            targetPage: 'dashboard',
            targetId: null,
          },
        ],
        { allowSound: false, allowBrowser: false }
      );
    };
    window.addEventListener('campusflow-sw-update', onSwUpdate);
    return () => window.removeEventListener('campusflow-sw-update', onSwUpdate);
  }, [pushNotificationItems]);

  const runSmartReminderEvaluation = useCallback(() => {
    const uid = uidRef.current;
    const activePrefs = prefsRef.current;
    if (activePrefs.notificationsEnabled === false) return;
    const taskItems = evaluateTaskReminders({
      uid,
      todos: todosRef.current,
      preferences: activePrefs,
      formatDate,
    });
    const expenseItems = evaluateExpenseReminder({
      uid,
      expenses: expensesRef.current,
      preferences: activePrefs,
    });
    const calendarItems = evaluateCalendarReminders({
      uid,
      todos: todosRef.current,
      preferences: activePrefs,
      formatDate,
    });
    const combined = [...taskItems, ...calendarItems, ...expenseItems];
    if (combined.length > 0) {
      pushNotificationItems(combined);
    }
  }, [formatDate, pushNotificationItems]);

  // Periodic scheduler for task, custom-time & expense reminders (checks every 60s)
  useEffect(() => {
    startNotifScheduler(() => {
      runSmartReminderEvaluation();
    }, 60 * 1000);
    return () => { stopNotifScheduler(); };
  }, [runSmartReminderEvaluation, currentUid, todos, preferences.notificationsEnabled, preferences.notifTaskReminders, preferences.notifOverdueTasks, preferences.notifCalendarReminders, preferences.reminderTiming, preferences.notifExpenseReminders]);

  // Reactive check for budget threshold alerts (50%, 75%, 90%, 100%)
  useEffect(() => {
    const monthPrefix = getLocalDateStr().substring(0, 7);
    const monthSpent = expenses
      .filter(e => e.date && e.date.startsWith(monthPrefix))
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const alerts = evaluateBudgetAlerts({
      uid: currentUid,
      monthlySpent: monthSpent,
      monthlyBudget,
      preferences,
      formatCurrency,
    });
    if (alerts.length > 0) {
      pushNotificationItems(alerts);
    }
  }, [currentUid, expenses, monthlyBudget, preferences, formatCurrency, pushNotificationItems]);

  const markNotificationRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => (n.read ? n : { ...n, read: true })));
  }, []);

  const deleteNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter(n => !n.read).length,
    [notifications]
  );

  // Opens explanation dialog before requesting browser permission
  const requestNotifications = useCallback(() => {
    const currentPerm = getNotifPermission();
    setNotifPermission(currentPerm);
    if (currentPerm === 'granted') {
      setPreferences(prev => ({ ...prev, browserNotificationsEnabled: true }));
      runSmartReminderEvaluation();
      return currentPerm;
    }
    setIsNotifPermissionModalOpen(true);
    return currentPerm;
  }, [runSmartReminderEvaluation]);

  const confirmAndRequestNotifications = useCallback(async () => {
    const result = await requestNotifPermission();
    setNotifPermission(result);
    setIsNotifPermissionModalOpen(false);
    if (result === 'granted') {
      setPreferences(prev => ({ ...prev, browserNotificationsEnabled: true }));
      showToast('Browser notifications enabled!', 'success');
      runSmartReminderEvaluation();
    } else if (result === 'denied') {
      setPreferences(prev => ({ ...prev, browserNotificationsEnabled: false }));
      showToast('Notifications blocked in browser settings.', 'danger');
    }
    return result;
  }, [runSmartReminderEvaluation, showToast]);

  const sendTestNotification = useCallback(async () => {
    const testItem = {
      id: `notif-test-${Date.now()}`,
      dedupKey: null,
      category: 'task_upcoming',
      title: 'Test ledger reminder',
      message: 'Smart reminders and notification routing are working on this device.',
      createdAt: new Date().toISOString(),
      read: false,
      targetPage: 'settings',
      targetId: null,
    };
    setNotifications(prev => [testItem, ...prev].slice(0, 40));

    if (preferences.soundEnabled) {
      await playReminderChime({ volume: preferences.soundVolume ?? 0.5, forcePreview: true });
    }

    const perm = getNotifPermission();
    setNotifPermission(perm);
    if (perm === 'granted' && preferences.browserNotificationsEnabled !== false) {
      await dispatchBrowserNotification({
        title: testItem.title,
        body: testItem.message,
        tag: `campusflow-test-${Date.now()}`,
        targetPage: 'settings',
        silent: Boolean(preferences.soundEnabled),
        onClick: (p) => setActivePage(p),
      });
      showToast('Test notification sent!', 'success');
    } else {
      showToast('Test reminder added to your Notification Center.', 'info');
    }
  }, [preferences.soundEnabled, preferences.soundVolume, preferences.browserNotificationsEnabled, setActivePage, showToast]);

  const previewReminderSound = useCallback(async (volumeOverride) => {
    const ok = await playReminderChime({
      volume: volumeOverride ?? preferences.soundVolume ?? 0.5,
      forcePreview: true,
    });
    if (!ok) {
      showToast('Audio playback is unavailable or volume is muted.', 'info');
    }
  }, [preferences.soundVolume, showToast]);

  const resetCurrentMonthBudgetAlerts = useCallback(() => {
    const monthPrefix = getLocalDateStr().substring(0, 7);
    resetBudgetAlertPeriod(currentUid, monthPrefix);
    showToast('Budget alert cycle reset for this month.', 'info');
  }, [currentUid, showToast]);

  // Greeting Generator
  const getGreeting = () => {
    const hour = new Date().getHours();
    const displayName = profile.name || currentUser?.displayName || 'Student';
    if (hour >= 5 && hour < 12) {
      return `Good morning, ${displayName}`;
    } else if (hour >= 12 && hour < 17) {
      return `Good afternoon, ${displayName}`;
    } else {
      return `Good evening, ${displayName}`;
    }
  };

  // Onboarding Complete
  const completeOnboarding = (userName) => {
    const trimmed = userName.trim();
    if (!trimmed) return;
    setProfile(prev => ({
      ...prev,
      name: trimmed,
      isOnboarded: true,
    }));
    showToast(`Welcome to CampusFlow, ${trimmed}!`);
  };

  // ── Expense Handlers ──
  const addExpense = (newExp) => {
    const amountNum = parseFloat(newExp.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast('Please enter a valid expense amount (> 0)', 'danger');
      return false;
    }
    const item = {
      id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: newExp.title.trim(),
      amount: amountNum,
      category: newExp.category || preferences.defaultCategory || 'Food',
      paymentMethod: newExp.paymentMethod || preferences.defaultPaymentMethod || 'UPI',
      date: newExp.date || getLocalDateStr(),
      notes: newExp.notes ? newExp.notes.trim() : '',
      createdAt: new Date().toISOString(),
    };
    setExpenses(prev => [item, ...prev]);
    if (currentUid) syncExpenseToFirestore(currentUid, item);
    if (preferences.expenseConfirmation) {
      showToast(`Expense "${item.title}" added (${formatCurrency(item.amount)})`);
      pushNotificationItems(
        [
          {
            id: `notif-exp-${item.id}`,
            dedupKey: `exp-added-${item.id}`,
            category: 'expense_added',
            title: 'Expense recorded',
            message: `Added "${item.title}" (${formatCurrency(item.amount)}) in ${item.category}.`,
            createdAt: new Date().toISOString(),
            read: false,
            targetPage: 'expenses',
            targetId: item.id,
          },
        ],
        { allowSound: false, allowBrowser: false }
      );
    }
    return true;
  };

  const editExpense = (id, fields) => {
    const amountNum = parseFloat(fields.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast('Please enter a valid expense amount (> 0)', 'danger');
      return false;
    }
    const updatedFields = {
      title: fields.title.trim(),
      amount: amountNum,
      category: fields.category || 'Food',
      paymentMethod: fields.paymentMethod || 'UPI',
      date: fields.date,
      notes: fields.notes !== undefined ? fields.notes.trim() : undefined,
    };
    setExpenses(prev => prev.map(e => {
      if (e.id !== id) return e;
      const updated = {
        ...e,
        title: updatedFields.title,
        amount: updatedFields.amount,
        category: fields.category || e.category || 'Food',
        paymentMethod: fields.paymentMethod || e.paymentMethod || 'UPI',
        date: fields.date || e.date,
        notes: updatedFields.notes !== undefined ? updatedFields.notes : (e.notes || ''),
        updatedAt: new Date().toISOString(),
      };
      if (currentUid) syncExpenseToFirestore(currentUid, updated);
      return updated;
    }));
    setSelectedExpense(prev => prev && prev.id === id ? {
      ...prev,
      title: updatedFields.title,
      amount: updatedFields.amount,
      category: fields.category || prev.category || 'Food',
      paymentMethod: fields.paymentMethod || prev.paymentMethod || 'UPI',
      date: fields.date || prev.date,
      notes: updatedFields.notes !== undefined ? updatedFields.notes : (prev.notes || ''),
    } : prev);
    showToast('Expense updated successfully!');
    return true;
  };

  const deleteExpense = (id) => {
    const keys = getUserStorageKeys(currentUid);
    addTombstone(keys.deletedExpenses, id);
    setExpenses(prev => prev.filter(e => e.id !== id));
    if (currentUid) deleteExpenseFromFirestore(currentUid, id);
    setSelectedExpense(prev => prev && prev.id === id ? null : prev);
    setEditingExpense(prev => prev && prev.id === id ? null : prev);
    showToast('Expense deleted', 'info');
  };

  const duplicateExpense = (id) => {
    const target = expenses.find(e => e.id === id);
    if (target) {
      const dup = {
        ...target,
        id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        title: `${target.title} (Copy)`,
        createdAt: new Date().toISOString(),
      };
      setExpenses(prev => [dup, ...prev]);
      if (currentUid) syncExpenseToFirestore(currentUid, dup);
      showToast(`Duplicated "${target.title}"`);
    }
  };

  // ── Custom Category Handlers ──
  const addCustomCategory = ({ name, iconName = 'Tag', light = '#4C9A6A', dark = '#67B986' }) => {
    const trimmed = (name || '').trim();
    if (!trimmed) {
      showToast('Category name is required', 'danger');
      return false;
    }
    const exists = customCategories.some(c => c.label.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      showToast('A category with this name already exists', 'danger');
      return false;
    }
    const newCat = {
      id: `custom-${Date.now()}`,
      label: trimmed,
      iconName,
      light,
      dark,
    };
    setCustomCategories(prev => {
      const next = [...prev, newCat];
      if (currentUid) syncCategoriesToFirestore(currentUid, next);
      return next;
    });
    showToast(`Category "${trimmed}" created!`);
    return newCat;
  };

  const deleteCustomCategory = (id) => {
    setCustomCategories(prev => {
      const next = prev.filter(c => c.id !== id);
      if (currentUid) syncCategoriesToFirestore(currentUid, next);
      return next;
    });
    showToast('Custom category removed', 'info');
  };

  // ── Task Handlers ──
  const addTodo = (newTodo) => {
    if (!newTodo.title || !newTodo.title.trim()) {
      showToast('Task title is required', 'danger');
      return false;
    }
    const item = {
      id: `todo-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: newTodo.title.trim(),
      priority: newTodo.priority || 'Medium',
      dueDate: newTodo.dueDate || getLocalDateStr(),
      tag: newTodo.tag ? newTodo.tag.trim() : '',
      reminderDate: newTodo.reminderDate || null,
      reminderTime: newTodo.reminderDate ? (newTodo.reminderTime || '09:00') : null,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTodos(prev => [item, ...prev]);
    if (currentUid) syncTodoToFirestore(currentUid, item);
    showToast(`Task "${item.title}" created!`);
    if (preferences.notifTaskReminders) {
      pushNotificationItems(
        [
          {
            id: `notif-task-add-${item.id}`,
            dedupKey: `task-created-${item.id}`,
            category: 'task_created',
            title: 'Task created',
            message: `"${item.title}" scheduled for ${formatDate(item.dueDate)}.`,
            createdAt: new Date().toISOString(),
            read: false,
            targetPage: 'todos',
            targetId: item.id,
          },
        ],
        { allowSound: false, allowBrowser: false }
      );
    }
    return true;
  };

  const editTodo = (id, fields) => {
    if (!fields.title || !fields.title.trim()) {
      showToast('Task title is required', 'danger');
      return false;
    }
    setTodos(prev => prev.map(t => {
      if (t.id !== id) return t;
      const updated = {
        ...t,
        title: fields.title.trim(),
        priority: fields.priority || 'Medium',
        dueDate: fields.dueDate || t.dueDate,
        tag: fields.tag !== undefined ? fields.tag.trim() : (t.tag || ''),
        reminderDate: fields.reminderDate !== undefined ? (fields.reminderDate || null) : (t.reminderDate || null),
        reminderTime: fields.reminderDate !== undefined ? (fields.reminderDate ? (fields.reminderTime || '09:00') : null) : (t.reminderTime || null),
        updatedAt: new Date().toISOString(),
      };
      if (currentUid) syncTodoToFirestore(currentUid, updated);
      return updated;
    }));
    showToast('Task updated!');
    return true;
  };

  const toggleTodoCompleted = (id) => {
    const target = todos.find(t => t.id === id);
    setTodos(prev => prev.map(t => {
      if (t.id === id) {
        const nextState = !t.completed;
        const updated = { ...t, completed: nextState, updatedAt: new Date().toISOString() };
        if (currentUid) syncTodoToFirestore(currentUid, updated);
        showToast(nextState ? 'Task completed' : 'Task pending', nextState ? 'success' : 'info');
        return updated;
      }
      return t;
    }));
    if (target && !target.completed && preferences.notifTaskReminders) {
      pushNotificationItems(
        [
          {
            id: `notif-task-done-${target.id}-${Date.now()}`,
            dedupKey: `task-done-${target.id}-${getLocalDateStr()}`,
            category: 'task_completed',
            title: 'Task completed',
            message: `Completed "${target.title}".`,
            createdAt: new Date().toISOString(),
            read: false,
            targetPage: 'todos',
            targetId: target.id,
          },
        ],
        { allowSound: false, allowBrowser: false }
      );
    }
  };

  const deleteTodo = (id) => {
    const keys = getUserStorageKeys(currentUid);
    addTombstone(keys.deletedTodos, id);
    setTodos(prev => prev.filter(t => t.id !== id));
    if (currentUid) deleteTodoFromFirestore(currentUid, id);
    showToast('Task deleted', 'info');
  };

  // ── Budget Handlers ──
  const saveMonthlyBudget = (amount) => {
    const val = parseFloat(amount);
    if (isNaN(val) || val < 0) {
      showToast('Please enter a valid budget amount', 'danger');
      return false;
    }
    setMonthlyBudget(val);
    if (currentUid) syncBudgetToFirestore(currentUid, val);
    showToast(`Monthly budget set to ${formatCurrency(val)}`);
    return true;
  };

  // ── Profile & Theme Handlers ──
  const updateProfile = async (fields) => {
    setProfile(prev => {
      const next = { ...prev, ...fields };
      if (currentUid) syncProfileToFirestore(currentUid, next);
      return next;
    });
    if (currentUser && (fields.name || fields.avatarUrl)) {
      try {
        await updateUserProfile?.({
          displayName: fields.name,
          photoURL: fields.avatarUrl,
        });
      } catch (e) {
        console.warn('Firebase profile sync notice:', e);
      }
    }
    showToast('Profile updated!');
  };

  const updatePreferences = (newPrefs) => {
    setPreferences(prev => {
      const next = { ...prev, ...newPrefs };
      if (currentUid) syncPreferencesToFirestore(currentUid, next);
      return next;
    });
    if (newPrefs.themeMode === 'light' || newPrefs.themeMode === 'dark') {
      setProfile(prev => ({ ...prev, theme: newPrefs.themeMode }));
    }
    showToast('Preferences saved');
  };

  const toggleTheme = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setPreferences(prev => ({ ...prev, themeMode: next }));
    setProfile(prev => ({ ...prev, theme: next }));
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} theme`, 'info');
  };

  // ── Backup & Restore Handlers ──
  const exportDataAsJSON = () => {
    try {
      const backupData = {
        app: 'CampusFlow',
        version: '2.1.0',
        userId: currentUid,
        userEmail: currentUser?.email || null,
        exportDate: new Date().toISOString(),
        profile,
        preferences,
        customCategories,
        expenses,
        monthlyBudget,
        todos,
      };
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `CampusFlow_Backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Backup JSON file downloaded!');
    } catch {
      showToast('Failed to export backup JSON', 'danger');
    }
  };

  const importDataFromJSON = (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid JSON format');
      }
      if (parsed.profile) setProfile(parsed.profile);
      if (parsed.preferences) setPreferences(prev => ({ ...prev, ...parsed.preferences }));
      if (Array.isArray(parsed.customCategories)) setCustomCategories(parsed.customCategories);
      if (Array.isArray(parsed.expenses)) setExpenses(parsed.expenses);
      if (typeof parsed.monthlyBudget === 'number') setMonthlyBudget(parsed.monthlyBudget);
      if (Array.isArray(parsed.todos)) setTodos(parsed.todos);
      showToast('Data imported successfully!', 'success');
      return true;
    } catch {
      showToast('Failed to import JSON file. Please check file format.', 'danger');
      return false;
    }
  };

  const resetAllDataToDefaults = () => {
    const keys = getUserStorageKeys(currentUid);
    const notifKeys = getNotifStorageKeys(currentUid);
    try {
      localStorage.removeItem(keys.profile);
      localStorage.removeItem(keys.expenses);
      localStorage.removeItem(keys.budget);
      localStorage.removeItem(keys.todos);
      localStorage.removeItem(keys.categories);
      localStorage.removeItem(keys.preferences);
      localStorage.removeItem(notifKeys.list);
      localStorage.removeItem(notifKeys.fired);
    } catch (e) {
      console.error(e);
    }
    setProfile(defaultProfile);
    setExpenses([]);
    setMonthlyBudget(0);
    setTodos([]);
    setCustomCategories([]);
    setPreferences(defaultPreferences);
    setNotifications([]);
    setActivePage('dashboard');
    showToast('Your user data has been reset.', 'info');
  };

  // Dynamic Calculations
  const todayStr = getLocalDateStr();
  const currentMonthStr = todayStr.substring(0, 7); // YYYY-MM

  const todayExpensesTotal = expenses
    .filter(e => e.date === todayStr)
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const monthlyExpensesTotal = expenses
    .filter(e => e.date && e.date.startsWith(currentMonthStr))
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const totalExpensesAllTime = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const remainingBudget = monthlyBudget > 0 ? monthlyBudget - monthlyExpensesTotal : 0;
  const budgetUsagePercent = monthlyBudget > 0 ? Math.min(Math.round((monthlyExpensesTotal / monthlyBudget) * 100), 100) : 0;
  const isOverBudget = monthlyBudget > 0 && monthlyExpensesTotal > monthlyBudget;

  const pendingTasksCount = todos.filter(t => !t.completed).length;
  const completedTasksCount = todos.filter(t => t.completed).length;
  const totalTasksCount = todos.length;
  const taskCompletionPercent = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  const runway = useMemo(
    () => computeBudgetRunway({ expenses, monthlyBudget }),
    [expenses, monthlyBudget]
  );

  return (
    <AppContext.Provider
      value={{
        profile,
        updateProfile,
        preferences,
        updatePreferences,
        completeOnboarding,
        getGreeting,
        theme: resolvedTheme,
        toggleTheme,

        currencySymbol,
        formatCurrency,
        formatDate,

        expenses,
        addExpense,
        editExpense,
        deleteExpense,
        duplicateExpense,

        customCategories,
        addCustomCategory,
        deleteCustomCategory,

        monthlyBudget,
        saveMonthlyBudget,
        remainingBudget,
        budgetUsagePercent,
        isOverBudget,

        todos,
        addTodo,
        editTodo,
        toggleTodoCompleted,
        deleteTodo,

        activePage,
        setActivePage,
        isMobileMoreOpen,
        setIsMobileMoreOpen,
        railPinned,
        toggleRailPinned,

        toasts,
        toastMessage: toasts[0] || null,
        showToast,
        dismissToast,
        syncStatus,

        // Modal triggers
        isQuickAddExpenseOpen,
        setIsQuickAddExpenseOpen,
        editingExpense,
        setEditingExpense,
        selectedExpense,
        setSelectedExpense,
        prefilledDate,
        setPrefilledDate,
        openExpenseDetail,
        openAddExpenseModal,
        openEditExpenseModal,
        isTaskModalOpen,
        setIsTaskModalOpen,
        editingTask,
        setEditingTask,
        openAddTaskModal,
        openEditTaskModal,
        isBudgetModalOpen,
        setIsBudgetModalOpen,
        isGlobalSearchOpen,
        setIsGlobalSearchOpen,
        isReportModalOpen,
        setIsReportModalOpen,

        // Backup
        exportDataAsJSON,
        importDataFromJSON,
        resetAllDataToDefaults,

        // Notifications & Sound
        notifPermission,
        requestNotifications,
        confirmAndRequestNotifications,
        isNotifPermissionModalOpen,
        setIsNotifPermissionModalOpen,
        notifications,
        unreadNotificationsCount,
        isNotificationCenterOpen,
        setIsNotificationCenterOpen,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        clearAllNotifications,
        sendTestNotification,
        previewReminderSound,
        resetCurrentMonthBudgetAlerts,

        // PWA Install
        canInstallNatively: Boolean(deferredInstallPrompt) && !isPWAInstalled,
        isPWAInstalled,
        isInstallModalOpen,
        setIsInstallModalOpen,
        triggerInstallPrompt,
        openInstallExperience,

        // Dynamic Calculations
        todayExpensesTotal,
        monthlyExpensesTotal,
        totalExpensesAllTime,
        pendingTasksCount,
        completedTasksCount,
        totalTasksCount,
        taskCompletionPercent,
        runway,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
