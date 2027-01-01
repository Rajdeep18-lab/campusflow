import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const cleanEnv = (val) => {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/^['"]|['"]$/g, '');
};

const firebaseConfig = {
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID),
  measurementId: cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID),
};

// Check if Firebase keys are provided and non-placeholder
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId &&
  !firebaseConfig.apiKey.includes('your_api_key') &&
  !firebaseConfig.projectId.includes('your_project_id')
);

let app = null;
let auth = null;
let db = null;
let authPersistenceReady = Promise.resolve();

if (isFirebaseConfigured) {
  app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  auth = getAuth(app);
  db = getFirestore(app);
  authPersistenceReady = setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('[CampusFlow Auth] Could not set browserLocalPersistence:', err?.code || err);
  });
} else {
  console.warn(
    '[CampusFlow] Firebase environment variables not detected or incomplete. ' +
    'Please configure VITE_FIREBASE_* variables in your .env or Vercel dashboard.'
  );
  try {
    app = !getApps().length ? initializeApp({
      apiKey: 'dummy-api-key',
      authDomain: 'localhost',
      projectId: 'campusflow-demo',
      appId: '1:123456789:web:abcdef',
    }) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (e) {
    console.error('[CampusFlow] Error initializing fallback Firebase instance:', e);
  }
}

export { app, auth, db, authPersistenceReady };
export default app;
