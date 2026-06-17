# PawaSupply Score — Mobile App

<p align="center">
  <img src="src/assets/app-icon.svg" alt="PawaSupply Score" width="120" />
</p>

**PawaSupply Score** is a React Native mobile application designed for shopkeepers (boutiquiers) in Cameroon. It provides a real-time credit scoring system, mobile money integration, and supply chain financing — all from a single dashboard.

---

## Features

- **Phone-based authentication** — No passwords. Shopkeepers log in with their registered phone number.
- **Real-time credit score** — Animated gauge that updates live via Socket.IO when transactions complete.
- **Score categories** — Observation → Standard → Or → Platine, each unlocking higher credit limits.
- **Stock purchase (Deposit)** — Pay suppliers directly via MTN MoMo or Orange Money; score updates on confirmation.
- **Emergency credit (Payout)** — Request goods on credit from approved wholesalers, bounded by your credit limit.
- **Credit repayment** — Repay outstanding credits via mobile money with automatic score recalculation.
- **Operator detection** — Automatic MTN / Orange badge based on phone number prefix.
- **USSD fallback** — If mobile money confirmation stalls, the app displays the correct USSD code to validate manually.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native 0.86 (CLI, new architecture) |
| Language | TypeScript + JavaScript |
| Navigation | React Navigation 6 (native stack) |
| Real-time | Socket.IO client |
| Animations | React Native Reanimated 4 |
| Storage | AsyncStorage |
| Graphics | react-native-svg |
| API | REST (fetch) |

---

## Project Structure

```
src/
├── api.js                  # HTTP client wrapper
├── config.js               # API & Socket URLs (ngrok / local)
├── socket.js               # Socket.IO singleton
├── theme.ts                # Design tokens (colors, spacing, typography)
├── components/
│   ├── ProviderBadge.tsx    # MTN / Orange operator badge
│   ├── ScoreGauge.tsx       # Animated half-circle score gauge
│   └── ScoreHistoryChart.tsx# Score trend chart
├── navigation/
│   └── AppNavigator.tsx     # Stack navigator (Login → Dashboard → Action)
├── screens/
│   ├── LoginScreen.tsx      # Phone number login
│   ├── DashboardScreen.tsx  # Score overview + action buttons
│   └── ActionScreen.tsx     # Deposit / Credit / Repayment flows
└── utils/
    ├── detectOperator.js    # Phone prefix → operator mapping
    ├── normalizePhone.js    # Phone number sanitization
    ├── scoreColors.js       # Category color helpers
    └── ussdFallback.js      # USSD codes per operator
```

---

## Getting Started

### Prerequisites

- **Node.js** >= 22.11.0
- **React Native CLI** environment ([official guide](https://reactnative.dev/docs/set-up-your-environment))
- Android Studio (emulator) or a physical device on the same network

### Install

```bash
git clone <repo-url>
cd pawasuplyscorefrontmob
npm install
```

### Configure the backend URL

Edit `src/config.js`:

```js
// Option 1: ngrok (recommended for physical devices)
const NGROK_URL = 'https://your-tunnel.ngrok-free.dev';

// Option 2: local IP (same LAN only)
const LOCAL_IP = '192.168.x.x';
const LOCAL_PORT = 3000;
```

### Run

```bash
# Android
npx react-native run-android

# Start Metro bundler
npx react-native start
```

---

## How It Works

### Login Flow
1. The shopkeeper enters their phone number.
2. The app calls `GET /boutiquiers/:phone` to find the registered profile.
3. On success, the profile is stored in AsyncStorage and the user lands on the Dashboard.

### Dashboard
- Displays the **score gauge** (0–100) with animated needle.
- Shows the current **category** (Observation / Standard / Or / Platine).
- Shows the **credit limit** and any **active credit** status.
- Listens to `score:updated` via Socket.IO for live updates after transactions.

### Transactions

| Action | Endpoint | Description |
|---|---|---|
| Deposit (buy stock) | `POST /deposits` | Mobile money payment to supplier |
| Credit (emergency) | `POST /payouts` | Goods on credit from wholesaler |
| Repayment | `POST /repayments` | Repay active credit via MoMo |

All transactions trigger a score recalculation pushed through Socket.IO.

---

## Score Categories

| Category | Score Range | Color |
|---|---|---|
| Observation | 0 – 24 | Red |
| Standard | 25 – 49 | Orange |
| Or | 50 – 74 | Yellow |
| Platine | 75 – 100 | Green |

---

## Supported Operators (Cameroon)

| Operator | Prefixes | USSD Fallback |
|---|---|---|
| MTN MoMo | 65, 67, 68 | `*126#` |
| Orange Money | 69, 655, 656 | `#150*50#` |

---

## Build a Release APK

```bash
cd android
./gradlew assembleRelease
```

The APK will be at `android/app/build/outputs/apk/release/app-release.apk`.

A pre-built APK is available at the root: `app-release.apk`.

---

## License

Private — All rights reserved.
