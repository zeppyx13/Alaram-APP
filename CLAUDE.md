# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Critical

Expo SDK **56** (React Native 0.85, React 19.2). APIs differ from older SDKs you may recall. Read the versioned docs at https://docs.expo.dev/versions/v56.0.0/ before writing any Expo/RN code.

## Commands

```bash
npm start              # Expo dev server (dev client)
npm run android        # build/run on Android
npm run ios            # build/run on iOS
npm run web            # run web target
npm run lint           # expo lint (ESLint)
npm run reset-project  # move starter code to app-example/, scaffold blank src/app
```

No test runner is configured.

A native dev build is required (`expo-dev-client`, `@expo/ui`, TensorFlow, GL, camera) — Expo Go will not load this app. Build with EAS or `npx expo run:android` / `run:ios`.

## Architecture

Expo Router file-based app under `src/app/`. Two-screen tab starter:
- `src/app/_layout.tsx` — root: `ThemeProvider` + animated splash overlay + `AppTabs`.
- `src/app/index.tsx`, `src/app/explore.tsx` — tab screens (route = filename).
- `src/components/app-tabs.tsx` — tab bar via `expo-router/unstable-native-tabs` (`NativeTabs`). Adding a screen = new file in `src/app/` **and** a `NativeTabs.Trigger` here.

**State:** the app is currently the unmodified Expo tabs template. `package.json` carries deps for the intended feature — object detection (`@tensorflow-models/coco-ssd`, `@tensorflow/tfjs`, `@tensorflow/tfjs-react-native`, `expo-gl`), `expo-camera`, `expo-notifications`, `expo-task-manager` — but none are wired up yet.

### Path aliases (tsconfig)
- `@/*` → `src/*`
- `@/assets/*` → `assets/*` (assets live at repo-root `assets/`, not `src/`)

### Theming
Single source of truth: `src/constants/theme.ts` (`Colors` light/dark, `Spacing` scale, `Fonts` per-platform). Consume via:
- `useTheme()` (`src/hooks/use-theme.ts`) → resolved color object for current scheme.
- `<ThemedText>` / `<ThemedView>` — typed `type`/`themeColor` props; prefer these over raw `Text`/`View`. Use `Spacing.*` tokens, not hardcoded numbers.

### Platform-specific files
`.web.tsx` siblings override the default for web (e.g. `animated-icon.web.tsx`, `app-tabs.web.tsx`, `use-color-scheme.web.ts`). Metro picks the right one per platform — keep prop contracts in sync across variants. Use `Platform.OS` / `Platform.select` for in-file branching.

### Config
- `app.json` — Expo config. `scheme: alaram`, native tabs, splash via `expo-splash-screen` plugin. `experiments.typedRoutes` (typed route strings) and `experiments.reactCompiler` (React Compiler — avoid manual memo unless profiling shows need) are **on**.
- TypeScript `strict` mode is on.
