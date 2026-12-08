# SplitDaily — Daily-wise Splitwise PWA

Separated **Frontend (React + Vite + Tailwind PWA)** and **Backend (Node + Express + MongoDB API)**.

## 1. Run Backend Separately (`server/`)
1. Open `server/.env` and set your `MONGO_URI`:
   ```env
   MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/splitwise_daily
   PORT=5000
   JWT_SECRET=your_secret_key
   ```
2. Install & start backend:
   ```bash
   cd server
   npm install
   npm run dev
   ```
   > Database, collections, Superadmin (`admin@splitwise.app` / `admin123`), and Web Push VAPID keys are created **automatically** on first startup.

## 2. Run Frontend Separately (`client/`)
1. Check `client/.env`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install & start frontend:
   ```bash
   cd client
   npm install
   npm run dev
   ```

## 3. Deploy Backend on Render + Frontend + PWABuilder APK
1. **Backend on Render**:
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Env Vars: `MONGO_URI`, `JWT_SECRET`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`, and optionally `CLIENT_URL` (your deployed frontend URL).
2. **Frontend (Vercel / Netlify / Render Static Site)**:
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Publish Directory: `dist`
   - Env Var: `VITE_API_URL=https://your-backend.onrender.com`
3. **Android APK via PWABuilder**:
   - Open [pwabuilder.com](https://www.pwabuilder.com/), paste your deployed **Frontend HTTPS URL**, and package for Android.
