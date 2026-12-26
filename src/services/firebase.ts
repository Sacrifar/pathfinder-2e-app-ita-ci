import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAYgilyYTAMqqpFOWkAquYMHJta1LuLOps",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "pathfinder2e-ita.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "pathfinder2e-ita",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "pathfinder2e-ita.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "217684941570",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:217684941570:web:b27cf6cacdff76ee62001b",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-KJR84CXER4"
};

// Initialize Firebase once
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
// initializeFirestore() throws if it runs a second time on the same app with different options (a new persistentLocalCache() object
// each time). That happens when this module is evaluated again in a process that keeps the firebase packages (hot reload, or tests
// that reset the module registry): in that case the Firestore already attached to the app is the one to use.
export const db = (() => {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    return getFirestore(app);
  }
})();
export const googleProvider = new GoogleAuthProvider();
// Set prompt to select account each time or keep default
googleProvider.setCustomParameters({ prompt: 'select_account' });
