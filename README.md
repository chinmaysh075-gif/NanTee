# NanTee — Wear Your Own Story

Full-stack custom & graphic T-shirt store built with **React + Vite** (`frontend/`) and **Flask + SQLAlchemy + JWT** (`backend/`).

## Local Development

### 1. Backend
```bash
cd backend
.venv/bin/flask --app run run --port 5000
```
- SQLite DB auto-initializes and seeds 3 NanTee products + default admin (`admin@nantee.in` / `admin123`).
- Optional: copy `backend/.env.example` to `backend/.env` to set `UPI_ID`, `WHATSAPP_NUMBER`, or Razorpay test keys.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
- Runs on **http://localhost:5173** and proxies `/api` requests to `http://127.0.0.1:5000`.

---

## Hosting (Option A: Frontend on Vercel + Backend on Render / Railway)

### Step 1: Deploy Backend (`backend/`) to Render
1. Push this repo to GitHub.
2. In Render, click **New → Blueprint** and select this repository (uses [`render.yaml`](./render.yaml)), **or** create a Web Service manually:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn --workers 1 --threads 4 --bind 0.0.0.0:$PORT run:app`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: See `backend/.env.example` (`SECRET_KEY`, `JWT_SECRET_KEY`, `UPI_ID`, `WHATSAPP_NUMBER`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
   - **Storage**: Use Render's persistent disk at `/var/data` (`DATABASE_URL=sqlite:////var/data/nantee.db`, `UPLOAD_FOLDER=/var/data/uploads`), or connect a PostgreSQL database via `DATABASE_URL`.
3. Copy your backend URL (e.g. `https://nantee-backend.onrender.com`).

> **Note:** Railway also works using `backend/Procfile` (`Root Directory: backend`).

### Step 2: Deploy Frontend (`frontend/`) to Vercel
1. In Vercel, import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (Build command: `npm run build`, Output directory: `dist`).
4. Add Environment Variable:
   - `VITE_API_URL` = `https://your-nantee-backend.onrender.com/api`
5. Deploy! `frontend/vercel.json` handles SPA client routing automatically.
