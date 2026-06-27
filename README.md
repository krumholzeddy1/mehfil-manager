# Mehfil Manager

**Karaoke Event Management Platform**

Mehfil Manager is a full-stack platform for organizing and hosting live karaoke events. It handles everything from group membership and song libraries to real-time queue management during live shows — available on iOS, Android, and the web.

## Screenshots

> _Coming soon — run the app locally to see it in action._

## Features

- **Event management** — create events with themes, schedule them, and go live in one tap
- **Group & member management** — organize performers into groups with role-based permissions (owner / admin / moderator / member)
- **Live host queue** — real-time queue with reordering, skip/next controls, and turn tracking
- **Theme / Style / Song library** — curate a song catalog organized by theme and performance style
- **Real-time sync** — Firestore `onSnapshot` keeps every device in sync instantly
- **iOS / Android / Web** — Expo mobile app + React/Vite web app sharing the same Firebase backend

## Tech Stack

| Layer | Technology |
|---|---|
| Web frontend | React 19 + Vite + TypeScript |
| Mobile frontend | React Native 0.76 + Expo 52 + TypeScript |
| Backend / Auth / DB | Firebase (Firestore + Auth + Hosting) |
| Navigation (mobile) | React Navigation v7 (stack + bottom tabs) |
| State management | React Context + Firestore real-time listeners |

## Quick Start

### 1. Clone the repo

```bash
git clone https://github.com/your-org/mehfil-manager.git
cd mehfil-manager
```

### 2. Firebase setup

Follow the step-by-step guide in [docs/SETUP.md](docs/SETUP.md) to create your Firebase project, enable Auth and Firestore, and wire up your config values.

### 3. Run the web app

```bash
cd app
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### 4. Run the mobile app

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go (iOS/Android) or press `i`/`a` to open a simulator.

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full instructions covering:

- Firebase Hosting (recommended for web)
- Docker / self-hosted
- EAS Build for iOS App Store and Android Play Store

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes
4. Open a pull request

Please keep PRs focused and include a brief description of what changed and why.

## License

MIT — see [LICENSE](LICENSE) for details.
