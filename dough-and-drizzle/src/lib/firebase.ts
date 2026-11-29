// ─────────────────────────────────────────────────────────────────────────────
// Firebase Configuration — Dough & Drizzle
//
// To get your Firebase config:
//   1. Go to https://console.firebase.google.com
//   2. Create a project (or open existing one)
//   3. Click ⚙️ (Project Settings) → "Your apps" → Add a Web App
//   4. Copy the firebaseConfig object values into your .env.local
//   5. In Firestore Database → Rules, set:
//      allow read, write: if true;   ← for now (you can add auth later)
// ─────────────────────────────────────────────────────────────────────────────

import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAgZ47XgM_o7Y6DPSiGVB6yWhmchRBV_xE",
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "dough-and-drizzle.firebaseapp.com",
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "dough-and-drizzle",
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "dough-and-drizzle.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "520086020924",
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:520086020924:web:79c3d36709c6f595957439",
};

// Prevent re-initializing the app on hot-reload in Next.js dev mode
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);
