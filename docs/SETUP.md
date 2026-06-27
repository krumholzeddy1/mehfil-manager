# Firebase Setup Guide

This guide walks you through connecting Mehfil Manager to Firebase from scratch.

## Step 1 — Create a Firebase project

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** and name it (e.g. `mehfil-manager-prod`)
3. Disable Google Analytics if you don't need it, or leave it enabled
4. Click **Create project**

> If you are working with an existing project (`mehfil-manager-prod`), skip to Step 2.

## Step 2 — Enable Authentication

1. In the left sidebar click **Build → Authentication**
2. Click **Get started**
3. Under **Sign-in providers**, enable:
   - **Email/Password** — click it, toggle the first switch to **Enabled**, save
   - **Google** — click it, toggle to **Enabled**, set a support email, save

## Step 3 — Enable Firestore

1. In the left sidebar click **Build → Firestore Database**
2. Click **Create database**
3. Choose **Start in production mode** (Firestore rules are already included in `app/firestore.rules`)
4. Select your preferred region (e.g. `us-central`) and click **Enable**

## Step 4 — Get your web app config

1. In the left sidebar click the **gear icon ⚙️ → Project settings**
2. Scroll down to **Your apps** and click **Add app → Web (</> icon)**
3. Register the app with a nickname (e.g. `Mehfil Web`)
4. **Do not** check "Also set up Firebase Hosting" here — handle hosting separately
5. Firebase will display a `firebaseConfig` object. Keep this page open — you need all 6 values in the next step.

## Step 5 — Configure the web app

```bash
cp app/.env.local.example app/.env.local
```

Open `app/.env.local` and fill in the 6 values from your Firebase config:

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
```

> `app/.env.local` is gitignored — never commit it.

## Step 6 — Configure the mobile app

Open `mobile/firebase.ts` and replace the placeholder values with the same 6 config values:

```typescript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123",
};
```

## Step 7 — First login seeds default data

On first login, `services/seed.ts` checks whether the Firestore `themes`, `styles`, and `songs` collections are empty. If they are, it inserts a set of defaults automatically. No manual seeding is required.

---

## Firestore security rules

Production rules live in `app/firestore.rules`. Deploy them with:

```bash
cd app
firebase deploy --only firestore:rules
```

Rules require the user to be authenticated for all reads and writes. Adjust as needed for your use case.
