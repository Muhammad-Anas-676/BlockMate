# BlockMate
Android app (8.0+) jo phone par hi DNS level pe websites block karti hai. Made by Anas.

## APK kaise banayen (sirf phone se)
1. GitHub par nayi repository banayen (private ya public).
2. Zip phone par extract karein aur saari files **isi folder structure** ke saath upload karein.
   Web UI hidden `.github` folder chhor sakta hai, is liye `.github/workflows/build.yml` ko
   "Add file > Create new file" se yahi path likh kar paste karein.
3. Actions tab > Build APK > run complete hone dein.
4. Artifact `BlockMate-apk` download karke zip kholen aur APK install karein.

Termux option (folder ke andar):
`git init -b main && git add . && git commit -m "BlockMate 1.0" && git remote add origin <repo-url> && git push -u origin main`

## Note
- Permanent key ke baghair har build ki signing key alag hoti hai: update se pehle uninstall karna parta hai.

## Permanent signing key (ek dafa)
1. Repo **private** rakhein.
2. Settings > Secrets and variables > Actions: `KEYSTORE_PASSWORD` banayen (12+ characters).
3. GitHub manager mein "signing-key workflow" tick karke push karein, phir Actions > Create BlockMate signing key > Run.
4. Artifact download karein, `keystore.b64.txt` ka text `KEYSTORE_BASE64` secret mein paste karein.
5. Artifact/run delete karein, file aur password safe jagah rakhein (kho gaye to updates band).
6. Pehli signed APK se pehle purani app ek dafa uninstall karein.
- Build ke waqt Dancing Script font aur StevenBlack ad list download hoti hai.
- Behtar chalne ke liye: VPN settings mein Always-on on karein, battery optimization off karein.
- Android 9+ par Private DNS off rakhein. Browser ka "Secure DNS" bhi off rakhein.

## Permissions
| Permission | Kyun |
|---|---|
| INTERNET | DNS lookups (HTTPS) |
| FOREGROUND_SERVICE, _SYSTEM_EXEMPTED | VPN filter background mein chalane ke liye |
| POST_NOTIFICATIONS | Status notification (Android 13+) |
| RECEIVE_BOOT_COMPLETED | Auto ON at phone start |
| BIND_VPN_SERVICE (service) | Sirf Android system service ko bind kar sake |
