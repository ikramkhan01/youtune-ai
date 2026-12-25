# Install YouTune AI on Your Android Phone

YouTune AI is configured as a **Progressive Web App (PWA)** with full Android icons (`192×192`, `512×512`, and adaptive `maskable-512`), `manifest.webmanifest`, a service worker (`sw.js`), and an in-app **Install** prompt.

Because this app lives in a remote cloud workspace, it cannot be pushed directly onto your phone over USB. Use either option below:

---

## Option 1: Install as an Android App (Recommended — 2 Minutes, No APK Needed)

### Step 1: Deploy the Backend (`server/`)
1. Push `youtune-ai/` to GitHub (or connect GitHub in Antigravity and ask me to push it for you).
2. Create a free web service on **Render** or **Railway**:
   - **Root Directory:** `server`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `YOUTUBE_API_KEY` = your Google Cloud YouTube Data API v3 key
     - `ALLOWED_ORIGIN` = your deployed frontend HTTPS URL (after Step 2)
3. Copy your backend URL (e.g., `https://youtune-api.onrender.com`).

### Step 2: Deploy the Frontend (`web/`)
1. Import the repo into **Vercel** or **Netlify**:
   - **Root Directory:** `web`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variable:**
     - `VITE_API_BASE_URL` = your backend URL from Step 1
     - *(Optional)* `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`
2. Open the deployed `https://...` URL in **Google Chrome on Android**.

### Step 3: Add to Android Home Screen
- Tap the in-app **Install** banner at the bottom of the screen, **OR**
- Tap Chrome's **⋮ menu → Add to Home screen → Install**.
- YouTune AI will now appear in your Android app drawer with its own icon and launch full-screen without the browser address bar!

---

## Option 2: Build a Native Android `.apk` (Using Capacitor)

If you prefer a standalone `.apk` file via Android Studio on your own computer:

```bash
cd youtune-ai/web
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "YouTune AI" "com.youtuneai.app" --web-dir=dist
npm run build
npx cap add android
npx cap sync
npx cap open android
```

Then in Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

> **Important:** Set `VITE_API_BASE_URL` to your deployed HTTPS backend before running `npm run build` so the APK can reach your YouTube Data API server securely.
