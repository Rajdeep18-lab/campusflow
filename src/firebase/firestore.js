import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config';

/**
 * Cloud Firestore Data Schema:
 *
 * /users/{uid}
 * /users/{uid}/profile/info
 * /users/{uid}/settings/budget
 * /users/{uid}/settings/preferences
 * /users/{uid}/settings/categories
 * /users/{uid}/expenses/{expenseId}
 * /users/{uid}/todos/{todoId}
 */

const canSync = (uid) => Boolean(isFirebaseConfigured && db && uid);

/* ── Safe Non-Destructive Write Helpers ── */

export const syncExpenseToFirestore = async (uid, expense) => {
  if (!canSync(uid) || !expense?.id) return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'expenses', expense.id),
      { ...expense, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Expense sync deferred (offline/rules):', error?.code || error);
    return false;
  }
};

export const deleteExpenseFromFirestore = async (uid, expenseId) => {
  if (!canSync(uid) || !expenseId) return false;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Expense delete deferred:', error?.code || error);
    return false;
  }
};

export const syncTodoToFirestore = async (uid, todo) => {
  if (!canSync(uid) || !todo?.id) return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'todos', todo.id),
      { ...todo, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Task sync deferred:', error?.code || error);
    return false;
  }
};

export const deleteTodoFromFirestore = async (uid, todoId) => {
  if (!canSync(uid) || !todoId) return false;
  try {
    await deleteDoc(doc(db, 'users', uid, 'todos', todoId));
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Task delete deferred:', error?.code || error);
    return false;
  }
};

export const syncBudgetToFirestore = async (uid, monthlyBudget) => {
  if (!canSync(uid) || typeof monthlyBudget !== 'number') return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'settings', 'budget'),
      { monthlyBudget, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Budget sync deferred:', error?.code || error);
    return false;
  }
};

export const syncProfileToFirestore = async (uid, profile) => {
  if (!canSync(uid) || !profile) return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'profile', 'info'),
      { ...profile, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Profile sync deferred:', error?.code || error);
    return false;
  }
};

export const syncPreferencesToFirestore = async (uid, preferences) => {
  if (!canSync(uid) || !preferences) return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'settings', 'preferences'),
      { ...preferences, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Preferences sync deferred:', error?.code || error);
    return false;
  }
};

export const syncCategoriesToFirestore = async (uid, categories) => {
  if (!canSync(uid) || !Array.isArray(categories)) return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'settings', 'categories'),
      { items: categories, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('[CampusFlow Sync] Categories sync deferred:', error?.code || error);
    return false;
  }
};

/**
 * Idempotent, non-destructive migration of local records into Cloud Firestore.
 * Never overwrites existing Firestore budget > 0 with 0, and merges items by ID.
 */
export const migrateLocalDataToFirestore = async (uid, localData = {}) => {
  if (!canSync(uid)) return { success: false, reason: 'unconfigured' };

  const hasLocalExpenses = Array.isArray(localData.expenses) && localData.expenses.length > 0;
  const hasLocalTodos = Array.isArray(localData.todos) && localData.todos.length > 0;
  const hasLocalBudget = typeof localData.monthlyBudget === 'number' && localData.monthlyBudget > 0;
  const hasLocalCategories = Array.isArray(localData.categories) && localData.categories.length > 0;

  if (!hasLocalExpenses && !hasLocalTodos && !hasLocalBudget && !hasLocalCategories && !localData.profile?.name) {
    return { success: true, skippedEmpty: true };
  }

  try {
    const batch = writeBatch(db);
    let opCount = 0;

    if (localData.profile && (localData.profile.name || localData.profile.isOnboarded)) {
      const profileRef = doc(db, 'users', uid, 'profile', 'info');
      batch.set(profileRef, {
        name: localData.profile.name || '',
        avatarUrl: localData.profile.avatarUrl || null,
        theme: localData.profile.theme || 'dark',
        isOnboarded: Boolean(localData.profile.isOnboarded),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      opCount += 1;
    }

    if (hasLocalBudget) {
      const budgetRef = doc(db, 'users', uid, 'settings', 'budget');
      batch.set(budgetRef, {
        monthlyBudget: localData.monthlyBudget,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      opCount += 1;
    }

    if (hasLocalExpenses) {
      localData.expenses.slice(0, 200).forEach(exp => {
        if (!exp?.id) return;
        const expRef = doc(db, 'users', uid, 'expenses', exp.id);
        batch.set(expRef, { ...exp, updatedAt: serverTimestamp() }, { merge: true });
        opCount += 1;
      });
    }

    if (hasLocalTodos) {
      localData.todos.slice(0, 200).forEach(todo => {
        if (!todo?.id) return;
        const todoRef = doc(db, 'users', uid, 'todos', todo.id);
        batch.set(todoRef, { ...todo, updatedAt: serverTimestamp() }, { merge: true });
        opCount += 1;
      });
    }

    if (hasLocalCategories) {
      const catRef = doc(db, 'users', uid, 'settings', 'categories');
      batch.set(catRef, { items: localData.categories, updatedAt: serverTimestamp() }, { merge: true });
      opCount += 1;
    }

    if (opCount > 0) {
      const userDocRef = doc(db, 'users', uid);
      batch.set(userDocRef, {
        migratedFromLocal: true,
        lastActive: serverTimestamp(),
      }, { merge: true });
      await batch.commit();
    }

    return { success: true, syncedOps: opCount };
  } catch (error) {
    console.warn('[CampusFlow] Error syncing local data to Firestore:', error?.code || error);
    return { success: false, error };
  }
};

/**
 * Fetch all user data from Firestore (returns null on error so callers never overwrite local data).
 */
export const fetchUserFirestoreData = async (uid) => {
  if (!canSync(uid)) return null;

  try {
    const [profileSnap, budgetSnap, prefsSnap, catsSnap, expensesSnap, todosSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid, 'profile', 'info')),
      getDoc(doc(db, 'users', uid, 'settings', 'budget')),
      getDoc(doc(db, 'users', uid, 'settings', 'preferences')),
      getDoc(doc(db, 'users', uid, 'settings', 'categories')),
      getDocs(collection(db, 'users', uid, 'expenses')),
      getDocs(collection(db, 'users', uid, 'todos')),
    ]);

    return {
      profile: profileSnap.exists() ? profileSnap.data() : null,
      monthlyBudget: budgetSnap.exists() ? (budgetSnap.data()?.monthlyBudget ?? null) : null,
      preferences: prefsSnap.exists() ? prefsSnap.data() : null,
      categories: catsSnap.exists() && Array.isArray(catsSnap.data()?.items) ? catsSnap.data().items : null,
      expenses: expensesSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      todos: todosSnap.docs.map(d => ({ id: d.id, ...d.data() })),
    };
  } catch (error) {
    console.warn('[CampusFlow] Error fetching Firestore user data (preserving local cache):', error?.code || error);
    return null;
  }
};
