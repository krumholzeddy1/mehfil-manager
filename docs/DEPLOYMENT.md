# Deployment Guide

## Web Deployment

### Option 1: Firebase Hosting (recommended)

Firebase Hosting serves the Vite build output with a global CDN, automatic HTTPS, and easy rollbacks.

```bash
npm install -g firebase-tools
firebase login
cd app
npm run build
firebase deploy --only hosting
```

Live URL: `https://mehfil-manager-prod.web.app`

> Make sure `app/firebase.json` points hosting to the `dist` folder (already configured in this repo).

### Option 2: Docker (self-hosted)

Build and run the web app in a Docker container behind nginx.

```bash
cd app
docker build -t mehfil-manager-web .
docker run -p 80:80 mehfil-manager-web
```

The `Dockerfile` uses a multi-stage build (Node 20 → nginx:alpine). The nginx config at `app/nginx.conf` handles SPA routing via `try_files`.

> Pass Firebase config as build args or bake them into the image at build time. Do not commit secrets.

### Option 3: Static hosting (Netlify, Vercel, Cloudflare Pages, etc.)

Any static host works. The build output lives in `app/dist/`.

```bash
cd app
npm run build
# upload contents of app/dist/ to your host
```

Configure your host to redirect all routes to `index.html` for SPA routing.

---

## Mobile Deployment (EAS Build)

Expo Application Services (EAS) handles cloud builds and app store submissions.

### Prerequisites

- An [Expo account](https://expo.dev)
- EAS CLI installed
- Apple Developer account (for iOS)
- Google Play Console account (for Android)

### Setup

```bash
npm install -g eas-cli
eas login
```

### Build for internal testing (Preview)

```bash
cd mobile
eas build --platform ios      # Generates an IPA for TestFlight
eas build --platform android  # Generates an APK for direct install
```

### Build for production

```bash
cd mobile
eas build --platform ios --profile production     # Release IPA
eas build --platform android --profile production # AAB for Play Store
```

### Submit to app stores

```bash
eas submit --platform ios     # Submits to App Store Connect (TestFlight → Review → Release)
eas submit --platform android # Submits to Play Store internal track
```

Before submitting, fill in your credentials in `mobile/eas.json`:

- `appleId` — your Apple ID email
- `ascAppId` — App Store Connect app ID (found in App Store Connect → App → App Information)
- `appleTeamId` — your Apple Team ID (found in developer.apple.com → Membership)
- `serviceAccountKeyPath` — path to your Google Play service account JSON key

> `google-service-account.json` is gitignored. Never commit it.

---

## Environment summary

| Environment | Web URL | Mobile distribution |
|---|---|---|
| Development | `http://localhost:5173` | Expo Go via `npx expo start` |
| Preview | Firebase Hosting preview channel | EAS internal APK/IPA |
| Production | `https://mehfil-manager-prod.web.app` | App Store + Play Store |
