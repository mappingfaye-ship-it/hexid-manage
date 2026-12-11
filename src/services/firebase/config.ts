import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSy5DGuGVjYc8f5iqDgBcJQ3mYP96jhf_W8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'hexid-a7c24.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'hexid-a7c24',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'hexid-a7c24.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '210881219673',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:210881219673:web:95df28ed8ec956d7aeb548',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-9LBKTCV1H9',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * Secondary Firebase app — create Auth users without signing out the admin.
 * Spark-compatible (no Cloud Functions).
 */
const secondaryApp =
  getApps().find((a) => a.name === 'Secondary') ||
  initializeApp(firebaseConfig, 'Secondary');
export const secondaryAuth = getAuth(secondaryApp);

export { app, firebaseConfig };
