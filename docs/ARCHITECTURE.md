# Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────┐
│                     Firebase (Cloud)                     │
│  ┌───────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  Firestore DB │  │     Auth     │  │   Hosting    │  │
│  │  (real-time)  │  │ Email/Google │  │  (web app)   │  │
│  └───────┬───────┘  └──────┬───────┘  └──────────────┘  │
└──────────┼────────────────┼─────────────────────────────┘
           │  onSnapshot     │  auth state
     ┌─────┴──────┐    ┌────┴────────┐
     │  Web App   │    │  Mobile App │
     │ React+Vite │    │ Expo RN 0.76│
     │  (app/)    │    │  (mobile/)  │
     └────────────┘    └─────────────┘
```

## Frontend Architecture

### Web App (`app/`)

| Layer | Technology | Location |
|---|---|---|
| Build tool | Vite 5 | `vite.config.ts` |
| UI framework | React 19 + TypeScript | `src/` |
| State | React Context + Firestore listeners | `src/context/` |
| Routing | React Router (or tab-based layout) | `src/App.tsx` |
| Firebase SDK | Firebase v11 Modular | `src/firebase.ts` |
| Styles | Tailwind CSS / global CSS | `src/global.css` |

### Mobile App (`mobile/`)

| Layer | Technology | Location |
|---|---|---|
| Framework | React Native 0.76 + Expo 52 | `App.tsx` |
| Navigation | React Navigation v7 | `App.tsx` |
| State | React Context + Firestore listeners | `context/AppContext.tsx` |
| Firebase SDK | Firebase v11 Modular | `firebase.ts` |
| Theme | Shared color constants | `theme.ts` |

## Backend (Firebase)

### Firebase Auth

- Email/Password sign-in
- Google OAuth (web only)
- `onAuthStateChanged` listener drives `AppContext` auth state

### Firestore

All data lives in top-level collections (flat structure):

| Collection | Key fields |
|---|---|
| `groups` | `groupId`, `name`, `description`, `createdBy`, `members[]` |
| `themes` | `themeId`, `name`, `emoji`, `description` |
| `styles` | `styleId`, `name`, `minPerformers`, `maxPerformers` |
| `songs` | `songId`, `title`, `artist`, `themeIds[]` |
| `events` | `eventId`, `ownerGroupId`, `participatingGroupIds[]`, `facilitatorIds[]`, `title`, `themeId`, `status`, `date` |
| `queueItems` | `queueItemId`, `eventRef`, `styleId`, `songTitle`, `artist`, `performers[]`, `status`, `order` |

### Firebase Hosting

- Serves the Vite production build from `app/dist/`
- Configured in `app/firebase.json` and `app/firestore.rules`
- CI/CD via GitHub Actions (`.github/workflows/deploy-web.yml`)

## Data Flow

```
Firestore (cloud)
      │
      │  onSnapshot (real-time push)
      ▼
AppContextProvider  ──────────────────────────────┐
  groups, themes,                                  │
  styles, songs,                                   │
  events, queueItems                               │
      │                                            │
      │  React Context                             │
      ▼                                            │
  Screen components                               │
  (read state, call handlers)                     │
      │                                            │
      │  handler (e.g. addQueueItem)               │
      ▼                                            │
  services/firestore.ts  ──── Firestore write ────┘
  (fs* functions)               (triggers onSnapshot
                                 on all clients)
```

## Navigation Structure

### Web

```
App.tsx
  └── Router
        ├── /login       → LoginPage
        ├── /events      → EventsPage
        │     └── /events/:id/queue → QueuePage
        └── /setup       → SetupPage
```

### Mobile

```
App.tsx
  └── NavigationContainer
        └── Root Stack
              ├── Login (unauthenticated)
              └── Main Tabs (authenticated)
                    ├── Events Tab
                    │     └── EventsStack
                    │           ├── EventsList → EventsScreen
                    │           └── Queue      → QueueScreen
                    └── Setup Tab → SetupScreen
```

## Security

- **Auth required**: All Firestore reads and writes require an authenticated user (enforced by `firestore.rules`)
- **No server-side logic**: All business logic runs client-side; Firestore rules are the security boundary
- **Role enforcement**: `canManage` and `isHost` checks are client-side guards for UX; Firestore rules enforce the hard limits
- **Secrets**: Firebase config values are stored in `app/.env.local` (gitignored) and `mobile/firebase.ts` (not committed with real values)

## Deployment Topology

```
GitHub (main branch push)
      │
      │  .github/workflows/deploy-web.yml
      ▼
GitHub Actions (ubuntu-latest)
  1. npm ci
  2. npm run build  (injects VITE_FIREBASE_* secrets)
  3. firebase deploy --only hosting
      │
      ▼
Firebase Hosting CDN  →  users (web)

Mobile releases:
  Developer machine → eas build → EAS Cloud Build → App Store / Play Store
```
