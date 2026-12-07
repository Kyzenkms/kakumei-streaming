# Kakumei

Kakumei is a streaming site for **movies, series and anime** — browse a large catalog with multi-language dubs, multiple playback servers, watch party, continue watching and profiles.

**Live site:** https://noctra.solisk.org

## Downloads

Choose **Kakumei 2.0 (Newer Crystal OLED UI)** or the **Classic v1.x** release on the [latest release](https://github.com/Kyzenkms/kakumei-streaming/releases) or website:

| App | Download | Also on the site |
| --- | --- | --- |
| **Kakumei 2.0 — Android (Newer UI)** | [kakumei-2.0.0.apk](https://noctra.solisk.org/downloads/kakumei-2.0.0.apk) | https://noctra.solisk.org/downloads/kakumei-2.0.0.apk |
| **Kakumei 2.0 — Windows (Newer UI)** | [Kakumei-Setup-2.0.0.exe](https://noctra.solisk.org/downloads/Kakumei-Setup-2.0.0.exe) | https://noctra.solisk.org/downloads/Kakumei-Setup-2.0.0.exe |
| Classic — Windows (installer) | [Kakumei-Setup-0.1.13.exe](https://github.com/Kyzenkms/kakumei-streaming/releases/download/v1.1.15/Kakumei-Setup-0.1.13.exe) | https://noctra.solisk.org/downloads/Kakumei-Setup-0.1.13.exe |
| Classic — Android arm64-v8a | [kakumei-1.1.15-arm64-v8a.apk](https://github.com/Kyzenkms/kakumei-streaming/releases/download/v1.1.15/kakumei-1.1.15-arm64-v8a.apk) | https://noctra.solisk.org/downloads/kakumei-android-1.1.15.apk |
| Classic — Android armeabi-v7a | [kakumei-1.1.15-armeabi-v7a.apk](https://github.com/Kyzenkms/kakumei-streaming/releases/download/v1.1.15/kakumei-1.1.15-armeabi-v7a.apk) | https://noctra.solisk.org/downloads/kakumei-android-1.1.15.apk |

The universal APK (~81 MB) works on any phone and lives on the site and the release page. If you don't know your phone's architecture, pick arm64-v8a — every modern Android device uses it.

### Windows: install via command (skip the SmartScreen prompt)

The installer is not code-signed, so Windows shows a SmartScreen warning when it's downloaded in a browser. To skip it, download from the command line instead — open Command Prompt (Win + R â†’ `cmd`) and run:

```cmd
curl -Lo %TEMP%\Kakumei.exe https://noctra.solisk.org/downloads/Kakumei-Setup-0.1.13.exe && %TEMP%\Kakumei.exe
```

Files fetched this way don't carry the browser's Mark of the Web, so the installer opens without the warning.

## Updates

- **Windows** — checks GitHub releases on launch and auto-installs new versions (a restart prompt appears once downloaded).
- **Android** — checks `/version.json` on launch: minor updates show a dismissible banner, builds below the minimum supported version are locked until updated.
- **Web** — updates itself on every deploy.

## What's inside this repo

- `src/` — web app (React + Vite): catalog, player, watch party, profiles
- `desktop/` — Windows desktop app (Electron) built from the same UI
- `mobile/` — Android app source (Expo / React Native)
- `landing/` — landing page with download links
- `deploy/` — deploy + release verification scripts
- `downloads/` — published installers and APKs

The streaming backend is private and is not part of this repository.

## Development

```bash
npm install
npm run dev
```

Desktop app:

```bash
cd desktop
npm install
npm run dev      # run
npm run pack     # build win-unpacked
npm run dist     # build installer
```
