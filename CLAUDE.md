# CLAUDE.md

This file provides guidance to Claude Code when working with this repository.

@AGENTS.md

> Native Alarm Mode includes manual Android code under
> `android/app/src/main/java/com/anonymous/SnapWake/nativealarm/` plus manual
> AndroidManifest/MainActivity/MainApplication edits. Do not run
> `npx expo prebuild --clean` without porting these native changes to a config
> plugin — see `docs/NATIVE_ALARM_MODE.md`.

---

## Critical Project Context

This repository is the **frontend mobile app** for the UAS/final project named **FAlaram / ScanWake**.

FAlaram is an alarm app with a special dismiss flow:

> Users cannot dismiss an alarm with a normal button. When the alarm rings, they must scan a physical target object using the phone camera. Object detection will use COCO-SSD on-device.

The backend already exists separately using **Express.js + Prisma + MySQL + JWT Auth**. This Expo app consumes that backend through REST API.

Primary MVP requirements:

1. Register and login with JWT.
2. CRUD alarms through backend REST API.
3. Schedule alarm notifications locally on device.
4. When alarm rings, open camera scan screen.
5. Detect target object using COCO-SSD.
6. If detected object matches `alarm.targetObject`, dismiss the alarm and create an alarm log through backend API.

Do not build unrelated features before MVP is stable.

---

## Stack

- Expo SDK **56**
- React Native **0.85**
- React **19.2**
- TypeScript strict mode enabled
- Expo Router file-based routing under `src/app/`
- Native development build expected for full feature testing
- Backend: Express REST API, JWT, Prisma, MySQL

Important:

- Expo SDK 56 APIs may differ from older Expo/RN versions.
- Read versioned docs at `https://docs.expo.dev/versions/v56.0.0/` before writing code that touches Expo APIs.
- A native dev build is required for full app functionality because this project uses `expo-dev-client`, TensorFlow, GL, camera, and notifications.
- Expo Go may work only for basic UI screens, but do not rely on Expo Go for final camera/ML/alarm testing.

---

## Commands

```bash
npm start              # Expo dev server / dev client
npm run android        # build/run Android native dev build
npm run ios            # build/run iOS native dev build
npm run web            # run web target
npm run lint           # expo lint
npm run reset-project  # move starter code to app-example/, scaffold blank src/app
```

Useful manual commands:

```bash
npx expo start --tunnel -c
npx expo start --dev-client -c
npx expo run:android --device
npx expo prebuild --clean
```

No test runner is configured.

---

## Current Repository State

The app currently starts from the Expo tabs template.

Existing important paths:

```txt
src/app/_layout.tsx
src/app/index.tsx
src/app/explore.tsx
src/components/app-tabs.tsx
src/components/app-tabs.web.tsx
src/components/themed-text.tsx
src/components/themed-view.tsx
src/constants/theme.ts
src/hooks/use-theme.ts
```

The app must be refactored from a starter tabs template into the FAlaram app structure.

Do not assume `App.tsx` exists. This app uses Expo Router, so screens are created from files under `src/app/`.

---

## Recommended Final App Architecture

Use a combo of **Auth Flow + Bottom Tabs + Stack Screens**.

Recommended route structure:

```txt
src/app/
├── _layout.tsx
├── index.tsx
│
├── (auth)/
│   ├── login.tsx
│   └── register.tsx
│
├── (tabs)/
│   ├── _layout.tsx
│   ├── home.tsx
│   ├── history.tsx
│   └── profile.tsx
│
├── create-alarm.tsx
├── edit-alarm/
│   └── [id].tsx
└── scan.tsx
```

Routing behavior:

```txt
Not logged in:
/index -> /(auth)/login

Logged in:
/index -> /(tabs)/home

Main tabs:
/(tabs)/home     -> alarm list
/(tabs)/history  -> alarm logs
/(tabs)/profile  -> user/profile/logout

Stack screens outside tabs:
/create-alarm      -> create alarm
/edit-alarm/[id]   -> edit alarm
/scan              -> camera object detection
```

Use Expo Router navigation:

```ts
import { router } from "expo-router";

router.push("/(auth)/login");
router.replace("/(tabs)/home");
router.push("/create-alarm");
router.push({ pathname: "/edit-alarm/[id]", params: { id: String(alarm.id) } });
router.push({ pathname: "/scan", params: { alarmId: String(alarm.id) } });
```

When typed routes complain, use valid typed route strings or adapt the route object to SDK 56 typed routes.

---

## Design Direction

Design style:

- Dark only
- Modern
- Minimalist
- Elegant
- Alarm-focused UI inspired by premium alarm/clock apps

Do not implement light mode for now.

Primary palette from the provided references:

```ts
export const Colors = {
  background: "#0D2B2B",
  backgroundDeep: "#092222",
  surface: "#123C3C",
  surfaceSoft: "#194747",
  card: "#123C3C",
  cardElevated: "#1A4646",

  primary: "#E2C293",
  primarySoft: "#F4E0C0",
  accent: "#BA9C70",
  brownDark: "#332813",

  white: "#FFFFFF",
  black: "#000000",
  muted: "rgba(244, 224, 192, 0.65)",
  border: "rgba(244, 224, 192, 0.10)",
  overlay: "rgba(0, 0, 0, 0.45)",
  danger: "#FF6B6B",
};
```

Recommended spacing tokens:

```ts
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};
```

Recommended radius tokens:

```ts
export const Radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};
```

Font:

- Target font: **Alan Sans**
- Font file is not available yet.
- Until font files are added, use system font fallback.
- Prepare the code so custom font loading can be added later through `expo-font` if needed.
- Never invent or bundle font files. Only use font files that exist in the repository.

UI guidance:

- Prefer large typography for next alarm time.
- Use warm beige text on deep teal backgrounds.
- Cards should have large radius and calm spacing.
- Avoid cluttered UI.
- Use minimal iconography.
- Use simple bottom tabs: `Alarm`, `History`, `Profile`.
- The home screen is the visual anchor of the app.

---

## File Placement Rules

### Screens / Routes

All screens go under:

```txt
src/app/
```

Examples:

```txt
src/app/(auth)/login.tsx
src/app/(auth)/register.tsx
src/app/(tabs)/home.tsx
src/app/create-alarm.tsx
src/app/edit-alarm/[id].tsx
src/app/scan.tsx
```

### Reusable Components

Reusable UI components go under:

```txt
src/components/
```

Recommended additions:

```txt
src/components/AlarmCard.tsx
src/components/AppButton.tsx
src/components/AppInput.tsx
src/components/ObjectPicker.tsx
src/components/EmptyState.tsx
src/components/LoadingState.tsx
```

### API Services

Create:

```txt
src/services/api.ts
```

This file owns Axios instance, token injection, and REST API functions.

### Auth / Domain Hooks

Create hooks under:

```txt
src/hooks/
```

Recommended additions:

```txt
src/hooks/use-auth.ts
src/hooks/use-alarms.ts
src/hooks/use-model.ts
src/hooks/use-notifications.ts
```

### Utilities

Create utility helpers under:

```txt
src/utils/
```

Recommended additions:

```txt
src/utils/storage.ts
src/utils/time.ts
src/utils/notifications.ts
```

### Constants

Keep constants under:

```txt
src/constants/
```

Recommended additions:

```txt
src/constants/objects.ts
```

---

## Path Aliases

Configured aliases:

```txt
@/*          -> src/*
@/assets/*  -> assets/*
```

Assets live at repo-root `assets/`, not `src/assets/`.

Prefer alias imports when practical:

```ts
import { Colors, Spacing } from "@/constants/theme";
import { getAlarms } from "@/services/api";
```

---

## Theming Rules

Single source of truth:

```txt
src/constants/theme.ts
```

The app is dark only, but existing template may still have light/dark theme objects. Refactor carefully.

Preferred approach:

- Keep or simplify `Colors` to dark-first tokens.
- Use `Spacing`, `Radius`, and font tokens.
- Avoid hardcoded colors inside screens unless truly local.
- Prefer theme tokens in components.
- Existing `ThemedText` and `ThemedView` can be reused, but do not overcomplicate if direct `Text`/`View` is faster for MVP.

---

## Backend API Contract

Base URL comes from environment variable:

```env
EXPO_PUBLIC_API_URL=http://YOUR_LAPTOP_IP:3000/api
```

Important:

- Do not use `localhost` when testing on a physical phone.
- Use the laptop LAN IP, for example `http://192.168.1.10:3000/api`.
- Token is stored in AsyncStorage under key `token`.
- Axios interceptor must attach `Authorization: Bearer <token>`.

Expected backend response format generally uses:

```ts
type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error?: string | null;
};
```

Backend endpoints:

```txt
GET    /api/health
GET    /api/health/db

POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

GET    /api/alarms
POST   /api/alarms
GET    /api/alarms/:id
PUT    /api/alarms/:id
DELETE /api/alarms/:id

GET    /api/scan-objects

GET    /api/logs
POST   /api/logs
POST   /api/logs/trigger
GET    /api/logs/:id
PATCH  /api/logs/:id/dismiss
```

Recommended `src/services/api.ts` functions:

```ts
healthCheck();
dbCheck();

register(data);
login(data);
getMe();
logout(); // local only: remove token

getAlarms();
getAlarmById(id);
createAlarm(data);
updateAlarm(id, data);
deleteAlarm(id);

getScanObjects();

getLogs();
createLog(data);
triggerAlarmLog(alarmId);
dismissAlarmLog(logId, method);
```

---

## Core Data Types

Use these frontend-friendly types:

```ts
export type User = {
  id: number;
  email: string;
  name: string | null;
  isPro: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type Alarm = {
  id: number;
  userId: number;
  label: string;
  time: string; // HH:MM
  targetObject: string;
  isActive: boolean;
  repeatDays: string | null; // backend stores JSON string
  createdAt?: string;
  updatedAt?: string;
};

export type ScanObject = {
  id: number;
  cocoLabel: string;
  nameId: string;
  isPro: boolean;
  emoji: string | null;
};

export type AlarmLog = {
  id: number;
  alarmId: number;
  userId: number;
  triggeredAt: string;
  dismissedAt: string | null;
  method: "scan" | "skip";
  alarm?: Pick<Alarm, "id" | "label" | "time" | "targetObject">;
};
```

---

## Auth Flow Rules

Implement auth before alarm CRUD UI.

Required behavior:

1. On app start, read token from AsyncStorage.
2. If no token, redirect to `/(auth)/login`.
3. If token exists, call `/auth/me`.
4. If `/auth/me` succeeds, redirect to `/(tabs)/home`.
5. If `/auth/me` fails, remove token and redirect to login.
6. Login/register saves token and user, then redirects to home.
7. Logout removes token and redirects to login.

Keep auth state simple for MVP. Avoid heavy global state libraries unless necessary.

---

## Alarm Feature Rules

Home screen must show:

- Header: `Alarm` and plus button.
- Next alarm card, visually similar to reference.
- Alarm list cards.
- Toggle active/inactive.
- Tap alarm card to edit.
- Plus button navigates to create alarm.

Alarm creation fields:

- Label
- Time, `HH:MM`
- Target object from `/scan-objects`
- Repeat days optional
- Active status optional

Backend constraints:

- Free users can create maximum 3 alarms.
- Free users can use only non-Pro scan objects.
- Backend validates object availability.

Frontend must handle backend validation errors gracefully.

---

## Notifications Rules

Use `expo-notifications` for local alarm scheduling.

Do not implement notifications before auth + alarm CRUD UI work.

High-level behavior:

1. When an alarm is created or updated, schedule a local notification.
2. When alarm is deleted or disabled, cancel the scheduled notification.
3. When notification is tapped, open `/scan` with alarm/log info if possible.
4. For MVP, if background task complexity is too high, keep notification scheduling simple and document limitations.

Recommended files:

```txt
src/hooks/use-notifications.ts
src/utils/notifications.ts
```

---

## Object Detection Rules

Object detection runs on-device in the Expo app, not in the backend.

Packages involved:

```txt
@tensorflow/tfjs
@tensorflow/tfjs-react-native
@tensorflow-models/coco-ssd
expo-camera
expo-gl
```

Recommended hook:

```txt
src/hooks/use-model.ts
```

Core logic:

```ts
const predictions = await model.detect(frameOrTensor);

const found = predictions.some(
  (prediction) =>
    prediction.class === alarm.targetObject && prediction.score > 0.65,
);
```

Important:

- Call `await tf.ready()` before loading COCO-SSD.
- Cache the model globally so it is not reloaded on every screen mount.
- Dispose tensors after detection to avoid memory leaks.
- Do not implement ML before auth + alarm CRUD + scan screen routing are stable.
- Camera and ML must be tested on a real Android device.

Recommended detection threshold:

```ts
const DETECTION_THRESHOLD = 0.65;
```

If TensorFlow becomes unstable near deadline, implement a fallback plan using a cloud vision API or a mock scan mode for demo, but only after documenting the tradeoff.

---

## COCO Object Mapping

Create:

```txt
src/constants/objects.ts
```

Recommended mapping:

```ts
export const COCO_TO_ID = {
  bottle: { name: "Botol Minum", emoji: "🍶" },
  cup: { name: "Cangkir", emoji: "☕" },
  book: { name: "Buku", emoji: "📖" },
  "cell phone": { name: "Handphone", emoji: "📱" },
  laptop: { name: "Laptop", emoji: "💻" },
  keyboard: { name: "Keyboard", emoji: "⌨️" },
  chair: { name: "Kursi", emoji: "🪑" },
  toothbrush: { name: "Sikat Gigi", emoji: "🪥" },
};
```

---

## Development Order

Follow this order strictly:

1. Refactor routing layout to auth + tabs + stack.
2. Create theme tokens for dark-only design.
3. Create `src/services/api.ts`.
4. Create auth screens and auth state flow.
5. Create home alarm list UI with mock data.
6. Connect home alarm list to backend.
7. Create alarm create/edit screens.
8. Connect scan objects picker to backend.
9. Implement alarm logs history screen.
10. Implement notification scheduling.
11. Implement scan screen UI.
12. Implement COCO-SSD object detection.
13. Polish, handle errors, and prepare demo.

Do not start TensorFlow/camera code before steps 1-9 are stable.

---

## Starter Template Refactor Guidance

The current Expo tabs starter contains:

```txt
src/app/index.tsx
src/app/explore.tsx
src/components/app-tabs.tsx
```

For FAlaram, replace the generic starter screens.

Possible approach:

1. Keep `src/app/_layout.tsx`, but make it a root Stack layout.
2. Move tab UI into `src/app/(tabs)/_layout.tsx`.
3. Delete or ignore `explore.tsx` once `history.tsx` and `profile.tsx` exist.
4. Replace starter copy/content with FAlaram screens.
5. Keep useful themed components if they fit the design.

Simple route group target:

```txt
(auth) = login/register
(tabs) = home/history/profile
root stack = create/edit/scan
```

---

## Code Style Rules

- Use TypeScript.
- Keep components small and readable.
- Prefer explicit types for API data.
- Handle loading and error states on every API screen.
- Avoid overengineering state management.
- Do not introduce Redux/Zustand unless explicitly requested.
- Keep code MVP-oriented.
- Do not add payment/Midtrans until the full MVP works.
- Do not add premium UI beyond `isPro` object filtering unless requested.

---

## Platform-Specific Files

`.web.tsx` files override native files on web.

Examples:

```txt
animated-icon.web.tsx
app-tabs.web.tsx
use-color-scheme.web.ts
```

Keep prop contracts consistent across native and web variants.

Use:

```ts
Platform.OS;
Platform.select;
```

when platform-specific logic is needed.

---

## Config Notes

`app.json` currently includes Expo config.

Important fields:

- `scheme: alaram`
- Native tabs / splash plugin from starter template may exist.
- `experiments.typedRoutes` is on.
- `experiments.reactCompiler` is on.

Be careful with typed routes. Prefer route strings that match real files under `src/app/`.

If adding permissions, update Expo config carefully:

```json
{
  "android": {
    "permissions": ["CAMERA", "POST_NOTIFICATIONS", "SCHEDULE_EXACT_ALARM"]
  },
  "plugins": ["expo-camera", "expo-notifications"]
}
```

After native config changes, rebuild the native app:

```bash
npx expo prebuild --clean
npx expo run:android --device
```

---

## Known Dependency Notes

TensorFlow React Native may conflict with newer AsyncStorage peer dependencies.

This repository may use `.npmrc`:

```txt
legacy-peer-deps=true
```

If dependency install fails because of `@tensorflow/tfjs-react-native`, do not downgrade Expo packages blindly. Use the existing `.npmrc` or install with legacy peer deps.

---

## MVP Completion Checklist

Frontend is MVP-ready when:

```txt
✅ App opens in native dev build
✅ Dark theme is consistent
✅ Login works
✅ Register works
✅ Token persists in AsyncStorage
✅ Logout works
✅ Home lists alarms from backend
✅ User can create alarm
✅ User can edit alarm
✅ User can delete alarm
✅ User can enable/disable alarm
✅ Scan objects load from backend
✅ History screen shows logs
✅ Local alarm notification can be scheduled
✅ Scan screen opens camera
✅ COCO-SSD loads on real device
✅ Matching object dismisses alarm
✅ Dismiss creates backend alarm log
```

Focus on these items before adding any optional features.
