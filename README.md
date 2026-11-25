# Finance Dashboard

A full-stack personal finance tracker built for the Indian market. Track income and expenses, auto-categorize transactions using a trained ML model, and get AI-generated spending insights powered by Gemini.

---

## Features

- **HttpOnly JWT authentication + refresh rotation** — short-lived access cookies + refresh token rotation (`/api/auth/refresh`), user-scoped data
- **Transaction CRUD** — add, edit, delete transactions with category + date
- **ML auto-categorization** — TF-IDF + Logistic Regression across 11 categories (with optional per-user background retraining)
- **Active learning** — correct a category, save feedback, and trigger background retraining for your personal model
- **AI Insights** — Gemini 2.5 Flash generates 3 actionable spending tips on the dashboard and a structured analytics report
- **Charts** — monthly income vs. expenses area chart, spending-by-category donut, day-of-week bar chart, year-over-year comparison
- **Dark mode** — persisted in `localStorage`
- **CSV upload** — parse a bank statement, auto-categorize every row, save directly to your account

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, TailwindCSS v4, Framer Motion, Recharts |
| Backend | FastAPI (Python), MongoDB (PyMongo) |
| Auth | HttpOnly JWT access & refresh cookies (python-jose) + bcrypt (passlib) |
| ML | scikit-learn — TF-IDF bigrams + Logistic Regression |
| AI | Google Gemini 2.5 Flash |

---

## ML Model

- **Repo dataset (`backend/ml/data/transactions.csv`)**: 105 hand-labeled Indian transaction descriptions
- **Full local dataset**: 911 samples total when combined with the Kaggle Excel dataset (`806` rows from `personal_transactions_dashboard_ready (2).xlsx` + `105` rows from `transactions.csv`, containing `164` unique descriptions). Because `.xlsx` files are gitignored, run `python ml/download_data.py` before training for the full dataset; if the Excel file is absent, `train.py` falls back to `transactions.csv`.
- **Measured evaluation on the full 911-sample local dataset**:
  - **Stratified 80/20 split (183 samples)**: **89.6%** accuracy
  - **5-Fold Stratified CV**: **90.8%** (±2.7%)
  - **5-Fold GroupKFold (unseen descriptions)**: **33.3%** (±19.3%) — because merchant names repeat across the small dataset, unseen-merchant generalization is substantially lower than random/stratified splits
- **Categories (11 ML + `Other` fallback in UI)**: `Food`, `Transport`, `Shopping`, `Housing`, `Finance`, `Entertainment`, `Subscriptions`, `Utilities`, `Income`, `Personal Care`, `Healthcare`

To download the Kaggle dataset and retrain from scratch:

```bash
cd backend
python ml/download_data.py
python ml/train.py
```

---

## Setup

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env` (see `backend/.env.example`):

```env
MONGO_URI=<your MongoDB URI>
JWT_SECRET=<a long random secret>
GEMINI_API_KEY=<your Gemini API key>
ADMIN_USER_ID=<your MongoDB user _id — required to enable /api/retrain>
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
```

Run the server:

```bash
uvicorn main:app --reload
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env   # sets VITE_API_URL=http://localhost:8000/api
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Environment Variables

| Variable | Side | Required | Description |
|---|---|---|---|
| `MONGO_URI` | Backend | ✅ | MongoDB connection string |
| `JWT_SECRET` | Backend | ✅ | Secret key for signing JWTs (min 32 chars) |
| `GEMINI_API_KEY` | Backend | ✅ | Google Gemini API key |
| `ADMIN_USER_ID` | Backend | Optional | User `_id` permitted to call `POST /api/retrain` (disabled if unset) |
| `CORS_ORIGINS` | Backend | Optional | Comma-separated allowed origins (default `http://localhost:5173,http://127.0.0.1:5173`) |
| `COOKIE_SECURE` | Backend | Optional | Set `true` in HTTPS production (default `false`) |
| `COOKIE_SAMESITE` | Backend | Optional | Cookie `SameSite` policy (default `lax`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | Optional | Access cookie TTL in minutes (default `15`) |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Backend | Optional | Refresh cookie TTL in days (default `7`) |
| `VITE_API_URL` | Frontend | Optional | Backend `/api` base URL (default `http://localhost:8000/api`) |

---

## API Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | — | Register and set HttpOnly auth cookies |
| POST | `/api/auth/login` | — | Log in and set HttpOnly auth cookies |
| POST | `/api/auth/refresh` | Refresh Cookie | Rotate access & refresh cookies |
| POST | `/api/auth/logout` | — | Clear auth cookies |
| GET | `/api/auth/me` | Access Cookie / JWT | Get current authenticated user |
| GET | `/api/transactions` | Access Cookie / JWT | List all user transactions |
| POST | `/api/transactions` | Access Cookie / JWT | Create transaction |
| PUT | `/api/transactions/:id` | Access Cookie / JWT | Update (user-scoped, validates ID) |
| DELETE | `/api/transactions/:id` | Access Cookie / JWT | Delete (user-scoped, 404 if missing) |
| POST | `/api/categorize` | Access Cookie / JWT | Predict category (uses personal model if trained) |
| POST | `/api/feedback` | Access Cookie / JWT | Save a category correction |
| POST | `/api/retrain` | Access Cookie / JWT + Admin | Queue background per-user model retrain |
| GET | `/api/retrain/status` | Access Cookie / JWT | Check background retrain job status |
| POST | `/api/upload` | Access Cookie / JWT | Preview a CSV bank statement |
| POST | `/api/parse` | Access Cookie / JWT | Parse + import a CSV bank statement |
| GET | `/api/insights` | Access Cookie / JWT | Gemini dashboard insights |
| GET | `/api/insights/analytics` | Access Cookie / JWT | Gemini analytics report |
