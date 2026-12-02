# NanTee — Wear Your Own Story

Full-stack custom & graphic T-shirt store built with **React + Vite** (`frontend/`) and **Flask + SQLAlchemy + JWT** (`backend/`).

## Local Development

### 1. Backend
```bash
cd backend
.venv/bin/flask --app run run --port 5000
```
- SQLite DB auto-initializes and seeds 3 NanTee products + default admin (`admin@nantee.in` / `admin123`).

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
- Runs on **http://localhost:5173** and proxies `/api` requests to `http://127.0.0.1:5000`.

---

## 100% Free Hosting (Zero Payment / Zero Credit Card): Vercel + Neon

You do **not** need Render at all — Vercel hosts both the React frontend and the Flask API (`api/index.py`) for free, and **Neon** provides free persistent PostgreSQL without a credit card.

### 1. Create a Free PostgreSQL Database on Neon
1. Sign up free at [neon.tech](https://neon.tech) (no credit card required).
2. Create a project (e.g. `nantee`) and copy the **Connection String** (`postgresql://...`).

### 2. Push to GitHub & Import to Vercel
1. Push this entire repo to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import your repo.
3. Keep **Root Directory** at `./` (the repo root — uses root [`vercel.json`](./vercel.json), [`api/index.py`](./api/index.py), and [`requirements.txt`](./requirements.txt)).
4. Add Environment Variables in Vercel:
   - `DATABASE_URL` = your Neon `postgresql://...` connection string
   - `SECRET_KEY` = any random 32+ char string
   - `JWT_SECRET_KEY` = another random 32+ char string
   - `UPI_ID` = your UPI ID (e.g. `8095124534@upi`)
   - `UPI_NAME` = `NanTee`
   - `WHATSAPP_NUMBER` = `918095124534`
5. Click **Deploy**.
