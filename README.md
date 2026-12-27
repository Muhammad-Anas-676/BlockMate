# BlockMate

A privacy-first DNS website and app blocker built with **React**, **TypeScript**, and **Tailwind CSS**, packaged for Android via **Capacitor** and **GitHub Actions**. BlockMate focuses on local-only rules, dynamic CIE L\* tonal theming, smooth 60fps compositor-only motion, and zero telemetry.

---

## Features

### Protection & Control
- **Home**: Animated protection hero orb, rolling blocked-event counter, category breakdown ring, quick toggles for core filter lists, and a dismissible Device Health & Recommendations card.
- **Apps**: App blocker directory with search, All/Blocked filters, custom package entry, critical system-app protection, PIN-guarded unblocking, and an animated full-screen Block Shield.
- **Lists**: Custom Blocked and Allowed domain lists with URL normalization, space/tab-aware hosts parsing, live search, and 64-bit FNV-1a subdomain matching.
- **Log**: In-memory session activity log (up to 200 entries) with search, category filter chips, and a live Cloudflare DNS-over-HTTPS lookup tester backed by an in-memory TTL DNS cache.

### Dedicated PIN & Security Tab
- Full-screen **PIN & Security** view (navigable via `Settings` with history-aware Back and swipe-right support).
- Dynamic security score meter and inline **4- or 6-digit PIN** setup, change, and removal flow with real-time strength feedback.
- **Wait before turning off** cooling-off delay with presets (`None`, `30s`, `1 min`, `5 min`) plus a **Custom** minute/second editor (`+15s`, `+1m`, `+5m` quick steppers).
- **Brute-force auto-lockout** with configurable attempt limits (`Off`, `3`, `5`, `10`) and lockout durations (`Immediately`, `30s`, `1 min`, `5 min`, `15 min`).
- Local-only **PBKDF2-HMAC-SHA256** salted hashing (`120,000`–`600,000` device-tuned iterations).

### Design, Motion & Navigation
- **4 Theme Modes**: Light, Dark, pure-black AMOLED, and Follow System.
- **Expandable Accent Palette**: 10 refined CIE L\* tonal themes (`Cobalt`, `Midnight Indigo`, `Iris Violet`, `Ocean Slate`, `Pine Teal`, `Emerald`, `Bronze Gold`, `Terracotta`, `Crimson`, `Rosewood`) with cohesive primary-to-tertiary hue pairing.
- **Smooth Gesture Navigation**: Axis-locked left/right swipe across tabs, finger-scrubbing along the floating mobile bottom dock, and history-aware Back navigation across the header button, edge-swipe, and device/browser Back button.
- **60fps Adaptive Motion**: Strictly GPU-composited `transform`, `opacity`, and `clip-path` animations that adapt automatically between `RICH_MOTION` and `LITE_MOTION`, respecting `prefers-reduced-motion`.
- **About & Legal**: Features the animated "Made by Anas" select-and-retype signature card, Privacy Policy, Terms of Use, and open-source license notices.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Theming**: Custom CIE L\* tonal generator (`src/theme/tonal.ts`)
- **Security**: Web Crypto API (`PBKDF2-HMAC-SHA256` with random 128-bit salt and constant-time comparison)
- **Android Packaging**: Capacitor 7 + GitHub Actions CI/CD (`.github/workflows/build-apk.yml`)

---

## Local Development

```bash
# Install dependencies
npm install

# Start the development server (http://0.0.0.0:3000)
npm run dev

# Run TypeScript type checking
npm run lint

# Build the production bundle into dist/
npm run build
```

---

## Building the Android APK with GitHub Actions

This repository includes an automated workflow at [`.github/workflows/build-apk.yml`](./.github/workflows/build-apk.yml) that compiles the React/Vite app and wraps it into an installable Android APK using **Capacitor**—no local Android SDK required.

### Option 1: Automatic Debug APK (Zero Setup)
1. Push your code to the `main` or `master` branch on GitHub.
2. Open your repository's **Actions** tab and select **Build Android APK**.
3. Wait for the workflow to finish, then download the **`BlockMate-debug-apk`** artifact (`BlockMate-debug.apk`).
4. Transfer the APK to your Android device and install it (enable *Install unknown apps* if prompted).

### Option 2: Manual Build from GitHub UI
1. Go to **Actions → Build Android APK**.
2. Click **Run workflow**.
3. Choose **`debug`** or **`release`**, then click **Run workflow**.

### Option 3: Signed Release APK & Automated Releases
To sign release APKs automatically with your own keystore, add these repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Description |
| :--- | :--- |
| `KEYSTORE_BASE64` | Base64-encoded `.jks` or `.p12` keystore (`base64 -w 0 release.keystore`) |
| `KEYSTORE_PASSWORD` | Password for the keystore |
| `KEY_ALIAS` | Key alias inside the keystore |
| `KEY_PASSWORD` | Key password (defaults to `KEYSTORE_PASSWORD` if omitted) |

Push a version tag (for example `v1.0.0`) to automatically build `BlockMate-release.apk` and publish it under **Releases**:

```bash
git tag v1.0.0
git push origin v1.0.0
```

> **Note:** If signing secrets are not configured, a `release` workflow run safely falls back to producing a debug-signed APK so builds do not fail on fresh forks.

---

## Privacy & Platform Scope

- **No accounts, analytics, or telemetry**: All settings, lists, PIN hashes, and session logs stay strictly on your device.
- **Direct DNS testing**: Live lookups query Cloudflare DNS-over-HTTPS directly from the client.
- **WebView vs. Native OS Blocking**: This Capacitor-packaged app runs the complete BlockMate web experience, UI, rule engine, and DoH lookup tester. OS-wide background packet interception and app-launch blocking require native Android `VpnService` and `AccessibilityService` implementations.

---

## Documentation & License

- [BUILDING.md](./BUILDING.md) — Detailed web and Android CI build guide
- [PRIVACY.md](./PRIVACY.md) — Privacy policy and local data handling
- [LICENSE](./LICENSE) — Open-source license

Made by **Anas**.
