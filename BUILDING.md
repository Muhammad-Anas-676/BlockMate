# Building BlockMate

## Web Application (React + Vite)

### Prerequisites
- Node.js 20+ (Node 22 recommended)
- npm 10+

### Commands

```bash
npm install      # install dependencies
npm run dev      # start dev server on http://0.0.0.0:3000
npm run lint     # run TypeScript type checks (tsc --noEmit)
npm run build    # compile production bundle to dist/
npm run preview  # preview the production build locally
```

---

## Android APK via GitHub Actions (Capacitor)

The workflow in [`.github/workflows/build-apk.yml`](./.github/workflows/build-apk.yml) automatically builds an Android APK from `dist/` using **Capacitor 7**, **Java 21 (Temurin)**, and the **Android SDK** configured in `capacitor.config.json` (`com.blockmate.madebyanas`).

### Workflow Triggers
- **Push to `main` / `master`**: Builds and uploads `BlockMate-debug-apk`.
- **Pull request to `main` / `master`**: Type-checks, builds, and verifies Android APK compilation.
- **Manual (`workflow_dispatch`)**: Choose `debug` or `release` from the GitHub **Actions** tab.
- **Version tags (`v*`)**: Builds `BlockMate-release.apk` and attaches it to a new GitHub Release.

### Signing Secrets (Optional)
Configure these under **Repository → Settings → Secrets and variables → Actions** for signed release builds:

- `KEYSTORE_BASE64` — base64-encoded keystore file (`base64 -w 0 your.keystore`)
- `KEYSTORE_PASSWORD` — keystore password
- `KEY_ALIAS` — alias name of the signing key
- `KEY_PASSWORD` — password for the alias (optional if identical to `KEYSTORE_PASSWORD`)

If those secrets are absent, the release job falls back to producing a debug-signed `BlockMate-release.apk` so CI stays green on forks.

### Local Capacitor Build (Optional)
If you have Android Studio and Java 21 installed locally:

```bash
npm install
npm run build
npm install --no-save @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

The generated APK will be located at `android/app/build/outputs/apk/debug/app-debug.apk`.
