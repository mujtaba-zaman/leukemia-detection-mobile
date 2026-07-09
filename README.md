# Leukemia Detection — Mobile App (Expo)

React Native (Expo) mobile client for the **Leukemia Detection System**. It mirrors
the web app (`folesia-ai`) feature-for-feature — same Firebase backend, same FastAPI
model API, same dark/light theme — but redesigned for mobile with a **bottom tab bar**.

## Tech stack

- **Expo SDK 54** + **expo-router** (file-based navigation)
- **React Native 0.81**, TypeScript
- **Firebase** (Auth + Firestore) — same project as the web app
- **expo-image-picker** (gallery + camera), **expo-print** + **expo-sharing** (PDF report)
- **expo-linear-gradient**, **@expo/vector-icons** (Ionicons / MaterialCommunityIcons)

## What it does

- **Auth**: email/password login & register (Firebase), session persisted with AsyncStorage.
- **Roles**: `user` and `admin`, gated by the Firestore `users/{uid}.role` field.
- **User flow** (bottom tabs): Home (dashboard stats) · Analyze (pick/capture a smear + patient form) · Results (history) · Settings (profile, theme, sign out).
- **Result detail**: prediction, confidence, Grad-CAM heatmap, patient info, per-class probability bars, and a **PDF report** (share sheet).
- **Admin** (bottom tabs): Analytics (7-day upload trend + detection distribution) · Reports · Activity · Users (change roles, theme, sign out).
- **Model**: posts the image to the FastAPI `/predict` endpoint. If no backend is
  configured (or it's unreachable), a **local mock classifier** is used so the app
  still runs for demos.

## Setup

```bash
cd d:/folesia-mobile
npm install          # (.npmrc sets legacy-peer-deps for Expo SDK 57)
cp .env.example .env # fill in the values (see below)
npm start            # scan the QR with Expo Go, or press a / i / w
```

### Environment (`.env`)

All vars are prefixed `EXPO_PUBLIC_` (inlined at build time).

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_FIREBASE_*` | Firebase config — same project as `folesia-ai`. |
| `EXPO_PUBLIC_BACKEND_URL` | FastAPI base URL. Use your PC's **LAN IP** (e.g. `http://192.168.1.10:8000`), **not** `localhost`, so a physical phone can reach it. Empty = mock classifier. |
| `EXPO_PUBLIC_DEMO_IMAGE_URL` | Optional placeholder when no upload backend is set. |

### Connecting to the FastAPI model

1. Start the backend so it listens on all interfaces:
   ```bash
   cd "d:/FYP-Train Model/api"
   python -m uvicorn main:app --host 0.0.0.0 --port 8000
   ```
2. Find your PC's LAN IP (`ipconfig` on Windows → IPv4 Address).
3. Set `EXPO_PUBLIC_BACKEND_URL=http://<that-ip>:8000` in `.env` and restart `npm start`.
4. Phone and PC must be on the **same Wi-Fi**.

> **Uploaded-image URLs & `localhost`:** the FastAPI `/upload` and `/predict`
> endpoints build absolute URLs from `API_PUBLIC_URL`, which defaults to
> `http://localhost:8000`. On a phone, "localhost" is the phone itself, so those
> images won't load. The app auto-rewrites any `localhost`/`127.0.0.1` host to
> `EXPO_PUBLIC_BACKEND_URL`, so it works out of the box. To fix it at the source,
> start the backend with the public URL set:
>
> ```bash
> # Windows (cmd):   set API_PUBLIC_URL=http://192.168.1.47:8000
> # bash / Git Bash:
> API_PUBLIC_URL=http://192.168.1.47:8000 python -m uvicorn main:app --host 0.0.0.0 --port 8000
> ```

## Project structure

```
app/                       # expo-router routes
  _layout.tsx              # providers + auth gating (redirects by role)
  index.tsx                # landing (redirected)
  (auth)/                  # login, register
  (app)/                   # user bottom tabs: dashboard, upload, results, settings
    result/[id].tsx        # analysis detail + PDF export
  (admin)/                 # admin bottom tabs: index (analytics), reports, activity, users
src/
  theme/                   # colors (ported from web CSS vars) + ThemeContext
  context/AuthContext.tsx  # Firebase auth + role loading
  services/                # firebase, detectCancer, uploadImageApi, uploadService, userService
  components/              # GlassCard, Button, Screen, ui, SelectField, Logo, PatientForm, BarChart
  constants/leukemia.ts    # class labels + normalization
  utils/                   # patientForm, firebaseAuthErrors, generateReportPdf
  types/index.ts           # shared types
```

## Notes

- The theme tokens (`src/theme/colors.ts`) are a 1:1 port of the web app's
  `--ld-*` CSS variables — dark = charcoal + cyan/violet, light = white + medical red.
- Grad-CAM heatmaps come **only** from the backend; the mobile mock has no
  client-side heatmap (unlike the web canvas fallback).
- For educational/research use only — not a medical device.
