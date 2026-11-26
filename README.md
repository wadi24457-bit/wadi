# wadi (Wadi Translate)

Arabic-first translator PWA: text, voice, camera, documents, dictionary, saved lists. Live at https://wadi-9ni.pages.dev

- `src/` React + TypeScript app. `public/` static site, service worker, `_worker.js` (Cloudflare Pages function for `/api/stt`, Workers AI Whisper) and the built `app.js`/`app.css`.
- `android/` native WebView wrapper (package `com.instinct.wadi`) with microphone permission support. See `android/build.sh`.
- Backend: Supabase (email/password auth, `profiles` table, admin RPCs). The anon key in the source is public by design; row-level security protects data.

## Build the web app
```
npm install
npx esbuild src/main.tsx --bundle --minify --format=iife --target=es2019 --jsx=automatic --loader:.js=jsx --external:fonts/* --outfile=public/app.js
```
Deploy `public/` to Cloudflare Pages. Add a Workers AI binding named `AI` for speech-to-text.

## Android
Sign with your own keystore (never commit it). To update the published APK in place, use the same keystore as the original.
