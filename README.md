# Moneta — Personal Finance Dashboard

A full-stack personal finance ledger and analytics platform tailored for the Indian market (`₹`). Track inflows and outflows, import bank statements, auto-classify transactions with an interactive scikit-learn pipeline, and generate actionable spending diagnostics with Google Gemini.

---

## Key Features

- **Secure Cookie-Based Authentication** — Short-lived `access_token` and rotating `refresh_token` JWTs stored in `HttpOnly` cookies, backed by `bcrypt` password hashing and automatic frontend 401 refresh-and-retry.
- **User-Scoped Transaction Ledger** — Full CRUD (`GET`, `POST`, `PUT`, `DELETE`) with `ObjectId` validation, search, category/flow-type filtering, sorting, and CSV export.
- **ML Auto-Categorization & Per-User Active Learning** — Real-time category prediction (`TF-IDF` unigrams/bigrams + `LogisticRegression`) across 11 categories, user feedback collection, and background per-user model retraining (`POST /api/retrain`) without mutating the shared base model.
- **CSV Bank Statement Import** — Upload `.csv` bank statements for column preview (`POST /api/upload`), auto-map Date/Description/Amount columns, and bulk-import ML-categorized entries (`POST /api/parse`), with client-side parsing fallback.
- **AI Financial Copilot & Diagnostics** — Powered by **Gemini 2.5 Flash** (`google-generativeai`) to generate dashboard spending tips and structured analytics reports (Daily Pattern, Monthly Trend, Expense Reduction).
- **Interactive Analytics & Dark Mode** — Monthly cash flow area charts, category spend evolution, day-of-week cadence bars, spending-by-category donuts, year-over-year comparisons, and persistent Light/Dark themes.

---

## Screenshots

### Dashboard (Light & Dark Mode)

| Light Mode | Dark Mode |
|---|---|
| ![Dashboard Light](docs/images/dashboard.png) | ![Dashboard Dark](docs/images/dashboard-dark.png) |

### Ledger & Transactions

![Ledger & Transactions](docs/images/transactions.png)

### Financial Analytics & AI Diagnostics

![Financial Analytics](docs/images/analytics.png)

### Authentication

![Sign In](docs/images/login.png)

---

## Tech Stack

| Layer | Technologies Used |
|---|---|
| **Frontend Framework** | React 19, Vite 8 (`@vitejs/plugin-react`), React Router DOM v7 |
| **Styling & Design System** | Tailwind CSS v4 (`@tailwindcss/vite`), custom CSS variables, Google Fonts (`Fraunces`, `Inter`, `JetBrains Mono`) |
| **Animation & Icons** | Framer Motion 13, Lucide React |
| **Data Visualization** | Recharts 3 (`AreaChart`, `BarChart`, `PieChart`, responsive containers & custom tooltips) |
| **HTTP Client** | Axios (centralized `apiClient` with `withCredentials: true` and refresh-token interceptor) |
| **Backend & API** | Python, FastAPI, Uvicorn, Pydantic v2, `python-multipart`, `email-validator` |
| **Database** | MongoDB via PyMongo (remote `MONGO_URI` with local `127.0.0.1:27017` fallback) |
| **Auth & Security** | `python-jose` (HS256 JWT), `passlib` + `bcrypt`, `HttpOnly` / `SameSite` cookies, `python-dotenv`, configurable CORS |
| **Machine Learning** | `scikit-learn` (`TfidfVectorizer` + `LogisticRegression`), `pandas`, `numpy`, `joblib`, `openpyxl`, `kagglehub`, `ThreadPoolExecutor` |
| **Generative AI** | Google Gemini 2.5 Flash (`google-generativeai`) |
| **Linting & Testing** | `oxlint` (frontend), `unittest` + FastAPI `TestClient` / `httpx` (backend) |

---

## Project Structure

```text
finance-dashboard/
├── backend/
│   ├── main.py                  # FastAPI app initialization & env-driven CORS setup
│   ├── auth.py                  # Password hashing (bcrypt) & JWT access/refresh helpers
│   ├── mongo.py                 # PyMongo client & collections (users, transactions, ml_feedback)
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example             # Backend environment template
│   ├── ml/
│   │   ├── pipeline.py          # Shared dataset loader, CATEGORY_MAP, stratified/group CV & model I/O
│   │   ├── train.py             # CLI training & evaluation script -> backend/ml/model.pkl
│   │   ├── predict.py           # Thread-safe model loader with per-user model lookup & base fallback
│   │   ├── download_data.py     # Downloads Kaggle personal-finance Excel dataset via kagglehub
│   │   └── data/
│   │       └── transactions.csv # 105 hand-labeled Indian transaction descriptions
│   ├── routes/
│   │   ├── auth_routes.py       # /auth/signup, /login, /refresh, /logout, /me
│   │   ├── transactions.py      # User-scoped transaction CRUD with ObjectId validation
│   │   ├── categorize.py        # /categorize, /feedback, background per-user /retrain & /retrain/status
│   │   ├── upload.py            # CSV preview (/upload) & bulk ML import (/parse)
│   │   └── insights.py          # Gemini 2.5 Flash dashboard & analytics insight endpoints
│   └── tests/
│       └── test_api.py          # Unit & FastAPI TestClient integration tests
└── frontend/
    ├── package.json             # React, Vite, Tailwind v4, Recharts, Framer Motion, Axios, oxlint
    ├── vite.config.js           # Vite + React + Tailwind CSS v4 plugins
    ├── .env.example             # Frontend environment template (VITE_API_URL)
    └── src/
        ├── App.jsx              # Session verification (/auth/me), routing & dark-mode state
        ├── index.css            # Ledger design tokens, theme variables & utility classes
        ├── context/             # ToastContext for notifications
        ├── pages/               # Dashboard, Transactions, Analytics, Login, Signup
        ├── components/          # Sidebar, StatsCards, TransactionList, TransactionModal,
        │                        # CsvImportModal, AIInsights, AnalyticsInsights, YearComparison, PeriodFilter
        └── utils/               # apiClient.js, api.js, authApi.js, categorize.js, dateFilters.js, sampleData.js
```

---

## ML Pipeline & Evaluation

- **Shared Training Module**: `backend/ml/pipeline.py` serves as the single source of truth for `CATEGORY_MAP`, dataset loading, evaluation, and model serialization used by both `backend/ml/train.py` and `POST /api/retrain`.
- **Datasets**:
  - **Repository dataset (`backend/ml/data/transactions.csv`)**: 105 hand-labeled Indian transaction descriptions.
  - **Full local dataset**: 911 samples (`806` rows from the Kaggle Excel dataset `personal_transactions_dashboard_ready (2).xlsx` + `105` rows from `transactions.csv`, covering `164` unique descriptions). Because `.xlsx` files are gitignored, run `python ml/download_data.py` to include the Kaggle dataset; if absent, `pipeline.py` falls back cleanly to `transactions.csv`.
- **Measured Metrics (full 911-sample local dataset)**:
  - **Stratified 80/20 split (183 samples)**: **89.6%** accuracy
  - **5-Fold Stratified CV**: **90.8%** (±2.7%)
  - **5-Fold GroupKFold (unseen merchant descriptions)**: **33.3%** (±19.3%) — highlights lower generalization on completely unseen merchant strings due to repeated merchants in the small dataset
- **Categories (11 ML classes + UI `Other` fallback)**: `Food`, `Transport`, `Shopping`, `Housing`, `Finance`, `Entertainment`, `Subscriptions`, `Utilities`, `Income`, `Personal Care`, `Healthcare`.
- **Per-User Retraining**: When triggered by an authorized admin with at least 5 feedback entries, `/api/retrain` runs asynchronously in a background `ThreadPoolExecutor` and saves `backend/ml/models/<user_id>.pkl` rather than overwriting the shared `model.pkl`.

To download the Kaggle dataset and retrain the base model:

```bash
cd backend
python ml/download_data.py
python ml/train.py
```

---

## Getting Started

### Prerequisites

- **Python 3.9+** (Python 3.11+ recommended)
- **Node.js 18+** & **npm**
- **MongoDB** (Atlas URI or local MongoDB on `127.0.0.1:27017`)
- **Google Gemini API key**

### 1. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # Fill in MONGO_URI, JWT_SECRET, GEMINI_API_KEY, etc.
uvicorn main:app --reload
```

The API server runs at `http://localhost:8000`.

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env       # Sets VITE_API_URL=http://localhost:8000/api
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### 3. Running Tests & Linting

```bash
# Backend unit & API integration tests (uses in-memory Mongo stub)
backend/venv/bin/python -m unittest discover -s backend/tests -v

# Frontend lint & production build
cd frontend
npm run lint
npm run build
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | Yes | `mongodb://127.0.0.1:27017` | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Signing secret for JWTs (32+ characters recommended) |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key for insights endpoints |
| `ADMIN_USER_ID` | Optional | — | MongoDB user `_id` allowed to call `POST /api/retrain` (disabled if unset) |
| `CORS_ORIGINS` | Optional | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins |
| `COOKIE_SECURE` | Optional | `false` | Set `true` in HTTPS production environments |
| `COOKIE_SAMESITE` | Optional | `lax` | Cookie `SameSite` policy (`lax`, `strict`, or `none`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional | `15` | Access token cookie lifetime in minutes |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Optional | `7` | Refresh token cookie lifetime in days |

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | Optional | `http://localhost:8000/api` | Base URL for backend `/api` endpoints |

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Public | Register a new account and set `HttpOnly` auth cookies |
| `POST` | `/api/auth/login` | Public | Authenticate user and set `HttpOnly` auth cookies |
| `POST` | `/api/auth/refresh` | Refresh Cookie | Validate refresh cookie and rotate access + refresh cookies |
| `POST` | `/api/auth/logout` | Public | Clear `access_token` and `refresh_token` cookies |
| `GET` | `/api/auth/me` | Access Cookie / Bearer | Retrieve the currently authenticated user profile |
| `GET` | `/api/transactions` | Access Cookie / Bearer | List transactions for the authenticated user |
| `POST` | `/api/transactions` | Access Cookie / Bearer | Create a new transaction |
| `PUT` | `/api/transactions/:id` | Access Cookie / Bearer | Update a user-owned transaction (`400` invalid ID, `404` missing) |
| `DELETE` | `/api/transactions/:id` | Access Cookie / Bearer | Delete a user-owned transaction (`400` invalid ID, `404` missing) |
| `POST` | `/api/categorize` | Access Cookie / Bearer | Predict category using user model (if trained) or base model |
| `POST` | `/api/feedback` | Access Cookie / Bearer | Store a user category correction in `ml_feedback` |
| `POST` | `/api/retrain` | Auth + `ADMIN_USER_ID` | Queue background per-user model retrain (`202 Accepted`) |
| `GET` | `/api/retrain/status` | Access Cookie / Bearer | Check background retrain job status & metrics |
| `POST` | `/api/upload` | Access Cookie / Bearer | Preview columns and sample rows from a CSV statement |
| `POST` | `/api/parse` | Access Cookie / Bearer | Parse, auto-categorize, and save CSV transactions to MongoDB |
| `GET` | `/api/insights` | Access Cookie / Bearer | Generate 3 Gemini 2.5 Flash dashboard spending tips |
| `GET` | `/api/insights/analytics` | Access Cookie / Bearer | Generate structured Gemini 2.5 Flash analytics diagnostics |
