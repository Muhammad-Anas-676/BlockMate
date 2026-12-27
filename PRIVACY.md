# BlockMate Privacy Policy

**Effective date:** 2026

BlockMate is built to operate locally on your device with no accounts, no analytics, no tracking SDKs, and no backend server of its own.

## Local DNS Filtering
- DNS decisions run directly on your device using your custom rules and bundled blocklists.
- Allowed lookups are forwarded encrypted using DNS-over-HTTPS to Cloudflare (`https://cloudflare-dns.com/dns-query`, or `https://family.cloudflare-dns.com/dns-query` when Adult content filtering is enabled).

## App Blocker
- On Android, BlockMate's AccessibilityService inspects only the foreground app package name to show the Block Shield when a blocked app opens.
- Screen text, passwords, messages, and keystrokes are never read, recorded, or transmitted.
- Critical system, settings, and emergency dialer packages are excluded from blocking.

## Logs & PIN Storage
- Session logs of blocked lookups and app launches are kept in memory only and cleared when the app closes.
- Your PIN is never stored directly. Only an adaptive salted PBKDF2-HMAC-SHA256 hash (`iterations:salt:hash`) is stored locally.

## Contact
For privacy questions regarding BlockMate, please open an issue on the project repository.
