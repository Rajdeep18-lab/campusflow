import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  getNotifPermission,
  requestNotifPermission,
  checkAndNotify,
  startNotifScheduler,
  stopNotifScheduler,
  checkBudgetAndNotify,
} from '../services/NotificationService';
import { useAuth } from './AuthContext';
import { migrateLocalDataToFirestore } from '../firebase/firestore';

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
  notifBudgetLimit: true,
  notifExpenseReminders: true,
  notifTaskReminders: true,
  themeMode: 'dark', // 'light' | 'dark' | 'system'
};

export const getLocalDateStr = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getLocalTimeStr = (date = new Date()) => {
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
};

const generateUniqueId = (prefix = 'id') => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const normalizeExpenses = (list) => {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list
    .filter(item => item && typeof item === 'object')
    .map(item => {
      let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : generateUniqueId('exp');
      while (seen.has(id)) {
        id = generateUniqueId('exp');
      }
      seen.add(id);
      return {
        ...item,
        id,
        title: String(item.title || '').trim() || 'Untitled expense',
        amount: Number(item.amount) || 0,
        category: item.category || 'Other',
        paymentMethod: item.paymentMethod || 'UPI',
        date: item.date || getLocalDateStr(),
        time: typeof item.time === 'string' ? item.time : '',
        notes: typeof item.notes === 'string' ? item.notes : '',
      };
    });
};

const normalizeTodos = (list) => {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list
    .filter(item => item && typeof item === 'object')
    .map(item => {
      let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : generateUniqueId('todo');
      while (seen.has(id)) {
        id = generateUniqueId('todo');
      }
      seen.add(id);
      return {
        ...item,
        id,
      };
    });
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
  };
};

export const AppProvider = ({ children }) => {
  const { currentUser, updateUserProfile } = useAuth();
  const currentUid = currentUser?.uid || null;

  // Initial load helper
  const loadInitialData = useCallback((uid) => {
    const keys = getUserStorageKeys(uid);
    let loadedProfile = { ...defaultProfile };
    let loadedExpenses = [];
    let loadedBudget = 0;
    let loadedTodos = [];
    let loadedCategories = [];
    let loadedPreferences = { ...defaultPreferences };

    try {
      if (uid) {
        const isAlreadyMigrated = localStorage.getItem(keys.migrated);
        const userHasExistingData = localStorage.getItem(keys.expenses);

        if (!isAlreadyMigrated && !userHasExistingData) {
          const legacyProfileStr = localStorage.getItem('campusflow_profile_v2');
          const legacyExpensesStr = localStorage.getItem('campusflow_expenses_v2');
          const legacyBudgetStr = localStorage.getItem('campusflow_budget_v2');
          const legacyTodosStr = localStorage.getItem('campusflow_todos_v2');

          if (legacyProfileStr) {
            try { loadedProfile = { ...defaultProfile, ...JSON.parse(legacyProfileStr) }; } catch { /* ignore */ }
          }
          if (legacyExpensesStr) {
            try { loadedExpenses = JSON.parse(legacyExpensesStr); } catch { /* ignore */ }
          }
          if (legacyBudgetStr) {
            try { loadedBudget = JSON.parse(legacyBudgetStr); } catch { /* ignore */ }
          }
          if (legacyTodosStr) {
            try { loadedTodos = JSON.parse(legacyTodosStr); } catch { /* ignore */ }
          }

          if (!loadedProfile.name && currentUser?.displayName) {
            loadedProfile.name = currentUser.displayName;
          }
          if (!loadedProfile.avatarUrl && currentUser?.photoURL) {
            loadedProfile.avatarUrl = currentUser.photoURL;
          }

          localStorage.setItem(keys.profile, JSON.stringify(loadedProfile));
          localStorage.setItem(keys.expenses, JSON.stringify(loadedExpenses));
          localStorage.setItem(keys.budget, JSON.stringify(loadedBudget));
          localStorage.setItem(keys.todos, JSON.stringify(loadedTodos));
          localStorage.setItem(keys.migrated, 'true');

          migrateLocalDataToFirestore(uid, {
            profile: loadedProfile,
            expenses: loadedExpenses,
            monthlyBudget: loadedBudget,
            todos: loadedTodos,
          }).catch(err => console.warn('[CampusFlow] Background Firestore migration note:', err));

          return {
            profile: loadedProfile,
            expenses: normalizeExpenses(loadedExpenses),
            budget: loadedBudget,
            todos: normalizeTodos(loadedTodos),
            categories: loadedCategories,
            preferences: loadedPreferences,
          };
        }
      }

      // Standard load from scoped keys
      const savedProfile = localStorage.getItem(keys.profile);
      if (savedProfile) {
        loadedProfile = { ...defaultProfile, ...JSON.parse(savedProfile) };
      } else if (currentUser?.displayName) {
        loadedProfile.name = currentUser.displayName;
      }
      if (currentUser?.photoURL && !loadedProfile.avatarUrl) {
        loadedProfile.avatarUrl = currentUser.photoURL;
      }

      const savedExpenses = localStorage.getItem(keys.expenses);
      if (savedExpenses) {
        loadedExpenses = JSON.parse(savedExpenses);
      }

      const savedBudget = localStorage.getItem(keys.budget);
      if (savedBudget) {
        loadedBudget = JSON.parse(savedBudget);
      }

      const savedTodos = localStorage.getItem(keys.todos);
      if (savedTodos) {
        loadedTodos = JSON.parse(savedTodos);
      }

      const savedCategories = localStorage.getItem(keys.categories);
      if (savedCategories) {
        loadedCategories = JSON.parse(savedCategories);
      }

      const savedPreferences = localStorage.getItem(keys.preferences);
      if (savedPreferences) {
        loadedPreferences = { ...defaultPreferences, ...JSON.parse(savedPreferences) };
      }
    } catch (e) {
      console.error('[CampusFlow] Failed to load data from storage:', e);
    }

    return {
      profile: loadedProfile,
      expenses: normalizeExpenses(loadedExpenses),
      budget: loadedBudget,
      todos: normalizeTodos(loadedTodos),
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

  // When authenticated user changes, reload data
  useEffect(() => {
    const data = loadInitialData(currentUid);
    setProfile(data.profile);
    setExpenses(data.expenses);
    setMonthlyBudget(data.budget);
    setTodos(data.todos);
    setCustomCategories(data.categories);
    setPreferences(data.preferences);
  }, [currentUid, loadInitialData]);

  // UI & Navigation States
  const [activePage, setActivePage] = useState('dashboard');
  const [toastMessage, setToastMessage] = useState(null);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);

  // Notification permission state
  const [notifPermission, setNotifPermission] = useState(() => getNotifPermission());

  // Modal & Detail States
  const [isQuickAddExpenseOpen, setIsQuickAddExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedExpenseId, setSelectedExpenseId] = useState(null);
  const [prefilledDate, setPrefilledDate] = useState(null);

  const selectedExpense = useMemo(
    () => (selectedExpenseId ? expenses.find(e => e.id === selectedExpenseId) || null : null),
    [expenses, selectedExpenseId]
  );

  const setSelectedExpense = useCallback((expenseOrId) => {
    if (!expenseOrId) {
      setSelectedExpenseId(null);
      return;
    }
    const id = typeof expenseOrId === 'string' ? expenseOrId : expenseOrId.id;
    setSelectedExpenseId(id || null);
  }, []);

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

  // Synchronize to LocalStorage using user-scoped keys
  useEffect(() => {
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.profile, JSON.stringify(profile));
    } catch (e) {
      console.error('Failed to save profile', e);
    }
  }, [profile, currentUid]);

  useEffect(() => {
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.expenses, JSON.stringify(expenses));
    } catch (e) {
      console.error('Failed to save expenses', e);
    }
  }, [expenses, currentUid]);

  useEffect(() => {
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.budget, JSON.stringify(monthlyBudget));
    } catch (e) {
      console.error('Failed to save budget', e);
    }
  }, [monthlyBudget, currentUid]);

  useEffect(() => {
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.todos, JSON.stringify(todos));
    } catch (e) {
      console.error('Failed to save todos', e);
    }
  }, [todos, currentUid]);

  useEffect(() => {
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.categories, JSON.stringify(customCategories));
    } catch (e) {
      console.error('Failed to save custom categories', e);
    }
  }, [customCategories, currentUid]);

  useEffect(() => {
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.setItem(keys.preferences, JSON.stringify(preferences));
    } catch (e) {
      console.error('Failed to save preferences', e);
    }
  }, [preferences, currentUid]);

  // Toast Helper with timer cleanup
  const toastTimerRef = useRef(null);
  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage({ message, type, id: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  // Atomic Modal Openers (prevents stale editing state or unopened modals)
  const openExpenseDetail = useCallback((expenseOrId) => {
    if (!expenseOrId) return;
    const id = typeof expenseOrId === 'string' ? expenseOrId : expenseOrId.id;
    if (!id) return;
    setSelectedExpenseId(id);
  }, []);

  const openAddExpenseModal = useCallback((dateStr = null) => {
    setSelectedExpenseId(null);
    setEditingExpense(null);
    setPrefilledDate(typeof dateStr === 'string' ? dateStr : null);
    setIsQuickAddExpenseOpen(true);
  }, []);

  const openEditExpenseModal = useCallback((expense) => {
    if (!expense) return;
    const latest = (expense.id && expenses.find(e => e.id === expense.id)) || expense;
    setSelectedExpenseId(null);
    setPrefilledDate(null);
    setEditingExpense(latest);
    setIsQuickAddExpenseOpen(true);
  }, [expenses]);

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

  const formatCurrency = (amount) => {
    const num = Number(amount) || 0;
    return `${currencySymbol}${num.toLocaleString('en-IN')}`;
  };

  const formatDate = (dateString) => {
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
  };

  // ── Notification helpers ──
  const todosRef = useRef(todos);
  useEffect(() => { todosRef.current = todos; }, [todos]);

  const goToTodos = useCallback(() => {
    try {
      setActivePage('todos');
      if (typeof window !== 'undefined') window.focus();
    } catch { /* ignore */ }
  }, []);

  const goToExpenses = useCallback(() => {
    try {
      setActivePage('expenses');
      if (typeof window !== 'undefined') window.focus();
    } catch { /* ignore */ }
  }, []);

  // Scheduler for notifications
  useEffect(() => {
    try {
      if (notifPermission === 'granted') {
        startNotifScheduler(
          () => todosRef.current,
          goToTodos,
          preferences.notifTaskReminders
        );
      } else {
        stopNotifScheduler();
      }
    } catch { /* ignore */ }
    return () => { try { stopNotifScheduler(); } catch { /* ignore */ } };
  }, [notifPermission, goToTodos, preferences.notifTaskReminders]);

  // Dynamic Calculations (placed before notification effects that consume them)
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

  // Check budget limit alert
  useEffect(() => {
    if (notifPermission === 'granted' && preferences.notifBudgetLimit && monthlyBudget > 0) {
      checkBudgetAndNotify(monthlyExpensesTotal, monthlyBudget, goToExpenses);
    }
  }, [monthlyBudget, monthlyExpensesTotal, notifPermission, preferences.notifBudgetLimit, goToExpenses]);

  const requestNotifications = async () => {
    try {
      const result = await requestNotifPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        showToast("Notifications enabled! You'll receive budget and task alerts.", 'success');
        if (preferences.notifTaskReminders) checkAndNotify(todos, goToTodos);
      } else if (result === 'denied') {
        showToast('Notifications blocked. Enable them in browser settings.', 'danger');
      }
      return result;
    } catch {
      return 'unsupported';
    }
  };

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
      id: generateUniqueId('exp'),
      title: newExp.title.trim(),
      amount: amountNum,
      category: newExp.category || preferences.defaultCategory || 'Food',
      paymentMethod: newExp.paymentMethod || preferences.defaultPaymentMethod || 'UPI',
      date: newExp.date || getLocalDateStr(),
      time: typeof newExp.time === 'string' && newExp.time.trim() ? newExp.time.trim() : getLocalTimeStr(),
      notes: newExp.notes ? newExp.notes.trim() : '',
      createdAt: new Date().toISOString(),
    };
    setExpenses(prev => [item, ...prev]);
    if (preferences.expenseConfirmation) {
      showToast(`Expense "${item.title}" added (${formatCurrency(item.amount)})`);
    }
    return item;
  };

  const editExpense = (id, fields) => {
    if (!id) return false;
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
      time: fields.time !== undefined ? fields.time : undefined,
      notes: fields.notes !== undefined ? fields.notes.trim() : undefined,
    };
    setExpenses(prev => prev.map(e => e.id === id ? {
      ...e,
      id: e.id,
      title: updatedFields.title,
      amount: updatedFields.amount,
      category: fields.category || e.category || 'Food',
      paymentMethod: fields.paymentMethod || e.paymentMethod || 'UPI',
      date: fields.date || e.date,
      time: updatedFields.time !== undefined ? updatedFields.time : (e.time || ''),
      notes: updatedFields.notes !== undefined ? updatedFields.notes : (e.notes || ''),
      updatedAt: new Date().toISOString(),
    } : e));
    setEditingExpense(prev => prev && prev.id === id ? null : prev);
    showToast('Expense updated successfully!');
    return true;
  };

  const deleteExpense = (id) => {
    if (!id) return;
    setExpenses(prev => prev.filter(e => e.id !== id));
    setSelectedExpenseId(prev => prev === id ? null : prev);
    setEditingExpense(prev => prev && prev.id === id ? null : prev);
    showToast('Expense deleted', 'info');
  };

  const duplicateExpense = (id) => {
    if (!id) return null;
    const target = expenses.find(e => e.id === id);
    if (!target) return null;
    const dup = {
      ...target,
      id: generateUniqueId('exp'),
      title: `${target.title} (Copy)`,
      createdAt: new Date().toISOString(),
    };
    delete dup.updatedAt;
    setExpenses(prev => [dup, ...prev]);
    showToast(`Duplicated "${target.title}"`);
    return dup;
  };

  // ── Custom Category Handlers ──
  const addCustomCategory = ({ name, iconName = 'Tag', light = '#1F4D3A', dark = '#5FA37F' }) => {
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
    setCustomCategories(prev => [...prev, newCat]);
    showToast(`Category "${trimmed}" created!`);
    return newCat;
  };

  const deleteCustomCategory = (id) => {
    setCustomCategories(prev => prev.filter(c => c.id !== id));
    showToast('Custom category removed', 'info');
  };

  // ── Task Handlers ──
  const addTodo = (newTodo) => {
    if (!newTodo.title || !newTodo.title.trim()) {
      showToast('Task title is required', 'danger');
      return false;
    }
    const item = {
      id: generateUniqueId('todo'),
      title: newTodo.title.trim(),
      priority: newTodo.priority || 'Medium',
      dueDate: newTodo.dueDate || getLocalDateStr(),
      tag: newTodo.tag ? newTodo.tag.trim() : '',
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTodos(prev => [item, ...prev]);
    showToast(`Task "${item.title}" created!`);
    return true;
  };

  const editTodo = (id, fields) => {
    if (!fields.title || !fields.title.trim()) {
      showToast('Task title is required', 'danger');
      return false;
    }
    setTodos(prev => prev.map(t => t.id === id ? {
      ...t,
      title: fields.title.trim(),
      priority: fields.priority || 'Medium',
      dueDate: fields.dueDate || t.dueDate,
      tag: fields.tag !== undefined ? fields.tag.trim() : (t.tag || ''),
    } : t));
    showToast('Task updated!');
    return true;
  };

  const toggleTodoCompleted = (id) => {
    setTodos(prev => prev.map(t => {
      if (t.id === id) {
        const nextState = !t.completed;
        showToast(nextState ? 'Task completed' : 'Task pending', nextState ? 'success' : 'info');
        return { ...t, completed: nextState };
      }
      return t;
    }));
  };

  const deleteTodo = (id) => {
    setTodos(prev => prev.filter(t => t.id !== id));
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
    showToast(`Monthly budget set to ${formatCurrency(val)}`);
    return true;
  };

  // ── Profile & Theme Handlers ──
  const updateProfile = async (fields) => {
    setProfile(prev => ({ ...prev, ...fields }));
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
    setPreferences(prev => ({ ...prev, ...newPrefs }));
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
      if (Array.isArray(parsed.expenses)) setExpenses(normalizeExpenses(parsed.expenses));
      if (typeof parsed.monthlyBudget === 'number') setMonthlyBudget(parsed.monthlyBudget);
      if (Array.isArray(parsed.todos)) setTodos(normalizeTodos(parsed.todos));
      showToast('Data imported successfully!', 'success');
      return true;
    } catch {
      showToast('Failed to import JSON file. Please check file format.', 'danger');
      return false;
    }
  };

  const resetAllDataToDefaults = () => {
    const keys = getUserStorageKeys(currentUid);
    try {
      localStorage.removeItem(keys.profile);
      localStorage.removeItem(keys.expenses);
      localStorage.removeItem(keys.budget);
      localStorage.removeItem(keys.todos);
      localStorage.removeItem(keys.categories);
      localStorage.removeItem(keys.preferences);
    } catch (e) {
      console.error(e);
    }
    setProfile(defaultProfile);
    setExpenses([]);
    setMonthlyBudget(0);
    setTodos([]);
    setCustomCategories([]);
    setPreferences(defaultPreferences);
    setSelectedExpenseId(null);
    setEditingExpense(null);
    setActivePage('dashboard');
    showToast('Your user data has been reset.', 'info');
  };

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

        toastMessage,
        showToast,
        dismissToast,

        // Modal triggers
        isQuickAddExpenseOpen,
        setIsQuickAddExpenseOpen,
        editingExpense,
        setEditingExpense,
        selectedExpense,
        selectedExpenseId,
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

        // Notifications
        notifPermission,
        requestNotifications,

        // Dynamic Calculations
        todayExpensesTotal,
        monthlyExpensesTotal,
        totalExpensesAllTime,
        pendingTasksCount,
        completedTasksCount,
        totalTasksCount,
        taskCompletionPercent,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
