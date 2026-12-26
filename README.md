# BlockMate

DNS-level website blocker rewritten from Android (Kotlin/Jetpack Compose) to React + TypeScript + Tailwind CSS. Made by Anas.

## Features

- **Home**: Protection toggle (`ON` / `OFF`), total blocked lookup counter, and category toggles (My website list, Adult content, Ads and trackers, Social media).
- **Lists**: Blocked and Allowed domain lists with URL/domain normalization and parent-subdomain matching via 64-bit FNV-1a hashes.
- **Log**: In-memory session log of blocked lookups (up to 200 entries) plus a live domain lookup tester using active rules and Cloudflare DNS-over-HTTPS (`application/dns-json`, including family filter sinkhole detection).
- **Settings**:
  - 4 theme modes (Light, Dark, AMOLED true black, Follow system) and 10 accent colors using the exact CIE L* tonal palette generator from the Android app.
  - Salted PBKDF2-HMAC-SHA256 PIN lock (600,000 iterations, 5-failure lockout) and configurable wait delay (`None`, `30s`, `1 min`, `5 min`).
  - Schedule window supporting midnight crossover.
  - Auto-start preference saved in `localStorage`.
- **About**: Dancing Script "Made by Anas" signature card with contrast-aware gradient colors, privacy notes, and limitations.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Browser limitations

Web browsers cannot create a system-wide local VPN tunnel like Android's `VpnService`. In this web app, protection rules and Cloudflare DNS-over-HTTPS lookups run inside the app (via the Log screen's domain lookup tester) rather than intercepting OS-wide DNS traffic. Android-only system settings (`ACTION_VPN_SETTINGS`, boot receiver, foreground notification) are not applicable in the browser.

## Credits

- Ad list: StevenBlack hosts (MIT)
- Font: Dancing Script (OFL)
