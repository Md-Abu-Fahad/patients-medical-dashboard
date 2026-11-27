# Patients Medical Dashboard

## 📌 Project Overview

**Patients Medical Dashboard** (`MedAnalytics`) is an end-to-end healthcare statistics and patient cohort analytics application built using **1,000 synthetic patient records** (`25` clinical, demographic, vital-sign, and hospital admission attributes). It helps users explore population-level health patterns, monitor clinical distributions, filter patient cohorts dynamically, and manage synthetic patient records through an interactive dashboard.

The repository includes two complete, aligned implementations:

1. **Interactive Web Application (Root)**: A full-stack **React + TypeScript + Vite + Tailwind CSS + Recharts** dashboard backed by an **Express** server (`server.ts`) featuring session-based admin authentication, interactive filtering, 10 clinical visualizations, patient management (add/delete), and CSV export.
2. **Python Data Pipeline & Streamlit Dashboard (`medical_dashboard/`)**: A **Python + PySpark + Databricks + Turso SQLite (`libsql`) + Pandas + Streamlit + Plotly** pipeline that generates synthetic records, cleans and aggregates data into Parquet tables, and renders an interactive Streamlit analytics dashboard.

> **Disclaimer:** This project is strictly a healthcare **analytics and visualization system** built on synthetic data for educational and portfolio demonstration purposes. It does **not** diagnose diseases, provide clinical recommendations, or replace professional medical evaluation.

---

## 🎯 Objectives

- Perform structured **patient data analysis** across demographics, clinical vitals, chronic conditions, and admission trends.
- Provide **interactive data visualization** across bar, horizontal bar, pie, donut, and line charts.
- Simplify exploration of multi-attribute healthcare datasets using **dynamic cohort filtering** and searchable tables.
- Surface **data-driven population insights** (such as BMI, blood pressure, diabetes, hypertension, and smoking indicators) without making diagnostic claims.
- Demonstrate both **full-stack web analytics** (Express + React) and **scalable data engineering** (PySpark + Databricks + Turso SQLite + Streamlit).

---

## ✨ Features

### Web Application (`server.ts` + `src/`)

- **Session-Based Admin Authentication**:
  - Strict pre-render authentication gate: only the Login screen is accessible before signing in.
  - First-run admin password setup (`/api/auth/setup-admin`) or credential login (`/api/auth/login`) using `scrypt` password hashing and timing-safe verification.
  - In-memory Bearer token sessions (`/api/auth/me`, `/api/auth/logout`) and protected `/api/patients` endpoints.
  - Logout immediately clears session state, revokes the server token, resets client patient state, and blocks browser Back navigation from restoring dashboard routes.
- **Multi-View Navigation**:
  - `Overview`: Full dashboard with KPI grid, 10 charts, Health Risk Overview, and Patient Records table.
  - `Risk Analytics`: Focused KPI metrics and Health Risk Overview.
  - `Patient Records`: Focused KPI metrics and searchable/sortable Patient Records table.
  - `Manage Patients`: Authenticated admin interface to add new patient records (with live BMI calculation and validation) or delete existing records with confirmation.
- **Interactive Cohort Filter Sidebar**:
  - Filter by **Gender**, **Age Group**, **Blood Group**, **Medical Condition**, **Diabetes**, **Smoking Status**, **City**, and **Admission Date Range** (`From` / `To`).
  - Explicit **Apply Filters** and **Reset Filters** controls with pending-change indicator and live matching cohort count.
- **Patient Records Data Table**:
  - Live search across Patient ID, Medical Condition, City, and Blood Group.
  - Column sorting (`Patient ID`, `Age`, `BMI`, `Glucose`, `Admission Date`) and pagination (`12` records per page).
- **CSV Export**:
  - One-click **Download CSV** / **Download Filtered Patient Data** exporting the currently filtered cohort.

### Python / PySpark / Streamlit Pipeline (`medical_dashboard/`)

- **Synthetic Data Generator (`generate_data.py`)**: Reproducible generation (`seed=42`) of `1,000` synthetic records with medical range validations, exported to `data/patients.csv` and Turso SQLite.
- **Turso Cloud SQLite Layer (`database.py`)**: Parameterized SQL CRUD via `libsql` with `.env`-based credential loading (`python-dotenv`).
- **PySpark ETL (`spark_processing.py` & `databricks/medical_data_processing.py`)**: Deduplication, missing-value handling, standardization, derived classification columns (`age_group`, `bmi_category`, `bp_category`, `admission_month`), and `11` analytical Parquet summary tables.
- **Streamlit + Plotly Dashboard (`app.py`)**: Sidebar filters, `6` KPI cards, `10` interactive Plotly charts, Health Risk Overview table, Patient Records table, and filtered CSV download.

---

## 📊 Dashboard Visualizations

### KPI / Summary Metric Cards (`6` Cards)

1. **Total Patients** — Filtered cohort size (`N`).
2. **Average Age** — Mean patient age (years) across filtered records.
3. **Average BMI** — Mean body mass index (`kg/m²`).
4. **Average Heart Rate** — Mean resting heart rate (`bpm`).
5. **Diabetes Patients** — Count and percentage with recorded diabetes (`Yes`).
6. **Hypertension Patients** — Count and percentage with recorded hypertension (`Yes`).

### Interactive Charts (`10` Visualizations)

| # | Chart Name | Chart Type | What It Displays | Why It Is Useful |
|---|---|---|---|---|
| 01 | **Patient Count by Gender** | Vertical Bar Chart | Total patients grouped by `Male`, `Female`, and `Other` | Identifies demographic gender balance in the selected cohort |
| 02 | **Patient Age-Group Distribution** | Vertical Bar Chart | Patient counts across brackets (`0-18`, `19-30`, `31-45`, `46-60`, `61+`) | Highlights age concentration and pediatric vs. senior representation |
| 03 | **Medical Condition Distribution** | Horizontal Bar Chart | Ranked patient counts by primary recorded condition | Compares prevalence of conditions (e.g., Hypertension, Type 2 Diabetes, Asthma) |
| 04 | **Blood Group Distribution** | Vertical Bar Chart | Counts across ABO/Rh blood groups (`O+`, `A+`, `B+`, `AB+`, `O-`, `A-`, `B-`, `AB-`) | Summarizes blood type distribution across the cohort |
| 05 | **BMI Category Distribution** | Donut Chart | Proportions across `Underweight`, `Normal`, `Overweight`, and `Obese` | Visualizes weight-class breakdown derived from height and weight |
| 06 | **Diabetes Distribution** | Pie Chart | Proportion of patients with vs. without recorded diabetes | Quickly communicates diabetes prevalence in the filtered population |
| 07 | **Smoking Status Distribution** | Vertical Bar Chart | Patient counts across `Never`, `Former`, and `Current` smoking history | Evaluates lifestyle risk exposure across cohorts |
| 08 | **Blood Pressure Category Distribution** | Vertical Bar Chart | Counts across `Normal`, `Elevated`, and `High` BP categories | Tracks systolic/diastolic blood pressure distribution |
| 09 | **Patients by City** | Vertical Bar Chart | Geographic distribution across `8` cities (`Mumbai`, `Delhi`, `Bengaluru`, `Hyderabad`, `Chennai`, `Pune`, `Kolkata`, `Ahmedabad`) | Compares regional patient volume across participating hospitals |
| 10 | **Monthly Patient Admissions** | Line Chart | Monthly admission volume trend (`2025-01` to `2025-12`) | Reveals seasonal or temporal admission patterns over the year |

### Additional Analytical Views

- **Health Risk Overview**: Statistical indicator table / progress bars tracking recorded diabetes, recorded hypertension, Obese BMI (`≥ 30.0 kg/m²`), current smoking, and high BP readings (`≥ 140/90 mmHg`).
- **Patient Records Table**: Interactive tabular view displaying `Patient ID`, `Age`, `Gender`, `Blood Group`, `BMI`, `Blood Pressure`, `Glucose`, `Diabetes`, `Medical Condition`, `City`, and `Admission Date`.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| **TypeScript & React 19** | Frontend UI components, state management, and authentication gating |
| **Vite 8** | Frontend build tool and HMR middleware |
| **Tailwind CSS 4** | Utility-first styling and responsive layout |
| **Recharts 3** | Interactive React charts (Bar, Horizontal Bar, Pie, Donut, Line) |
| **Lucide React** | UI icons |
| **Node.js & Express** | Backend HTTP server, session auth API, and patient CRUD API (`server.ts`) |
| **Python 3** | Data generation, database integration, PySpark ETL, and Streamlit UI |
| **Streamlit** | Python interactive web dashboard (`medical_dashboard/app.py`) |
| **Plotly** | Interactive Python charts (`px.bar`, `px.pie`, `px.line`) |
| **Pandas & NumPy** | Data manipulation, synthetic data generation, and derived analytics |
| **PySpark & PyArrow** | Distributed-ready cleaning, standardization, and Parquet analytical tables |
| **Turso (`libsql`) & `python-dotenv`** | Cloud SQLite-compatible storage and `.env` credential management |
| **Databricks** | Cloud PySpark notebook (`medical_dashboard/databricks/medical_data_processing.py`) |

---

## 🏗️ Project Architecture

### Web Dashboard Flow (Root)

```text
User Browser
    ↓
Login Gate (src/components/AuthView.tsx + src/App.tsx)
    ↓ (Authenticated Bearer Token)
Express Backend API (server.ts — Port 3000)
    ↓
In-Memory Synthetic Patient Store (1,000 Records + Admin CRUD)
    ↓
React Filter Engine & Analytics Computation (src/App.tsx)
    ↓
KPI Cards + 10 Recharts Visualizations + Health Risk Overview + Patient Table + CSV Export
```

### Python / PySpark Pipeline Flow (`medical_dashboard/`)

```text
Synthetic Patient Generator (generate_data.py)
    ↓
CSV Backup (data/patients.csv) + Turso SQLite Cloud DB (database.py)
    ↓
PySpark Pipeline (spark_processing.py) / Databricks Notebook
    • Deduplication, null handling & standardization
    • Derived categories (age_group, bmi_category, bp_category)
    • 11 Parquet analytical summary tables (data/processed/)
    ↓
Streamlit + Plotly Dashboard (app.py — Port 8501)
```

---

## 📁 Project Structure

```text
patients-medical-dashboard/
│
├── index.html                                  # HTML entry point for the React dashboard
├── package.json                                # Node.js dependencies and scripts
├── package-lock.json                           # Locked npm dependency tree
├── bun.lock                                    # Bun lockfile
├── tsconfig.json                               # TypeScript compiler configuration
├── vite.config.ts                              # Vite configuration
├── server.ts                                   # Express server, auth API, patient API, Vite middleware
├── metadata.json                               # Project metadata
├── requirements.txt                            # Python dependencies for Streamlit & PySpark pipeline
├── .env.example                                # Template environment variables (Node/Admin/Gemini)
├── .gitignore                                  # Excludes node_modules, venv, caches, builds, and .env secrets
├── LICENSE                                     # MIT License
├── README.md                                   # Project documentation
│
├── src/                                        # React + TypeScript frontend
│   ├── main.tsx                                # React DOM mount point
│   ├── index.css                               # Tailwind CSS & typography configuration
│   ├── App.tsx                                 # Auth gate, session/history handling, filtering, routing
│   ├── types/
│   │   └── patient.ts                          # TypeScript interfaces for patient records & filters
│   ├── data/
│   │   └── patientsData.ts                     # Deterministic synthetic generator & CSV exporter
│   └── components/
│       ├── AuthView.tsx                        # First-run admin password setup & login form
│       ├── FilterSidebar.tsx                   # Multi-attribute cohort filter sidebar
│       ├── KpiGrid.tsx                         # 6 KPI metric cards
│       ├── AnalyticsCharts.tsx                 # 10 interactive Recharts visualizations
│       ├── HealthRiskOverview.tsx              # Descriptive statistical risk indicators
│       ├── PatientRecordsTable.tsx             # Searchable, sortable, paginated patient table
│       └── ManagePatientsView.tsx              # Authenticated admin Add/Delete patient workflow
│
├── public/
│   └── assets/
│       └── aistudio/
│           └── image_7ccc105e.png
│
└── medical_dashboard/                          # Python + PySpark + Streamlit implementation
    ├── app.py                                  # Streamlit + Plotly analytics dashboard
    ├── database.py                             # Turso SQLite (libsql) connection & CRUD helpers
    ├── generate_data.py                        # Synthetic patient generator -> CSV + Turso
    ├── spark_processing.py                     # Local PySpark cleaning + 11 Parquet tables
    ├── requirements.txt                        # Python package requirements
    ├── README.md                               # Detailed Python/Databricks/Viva guide
    ├── .env.example                            # Template Turso database environment variables
    ├── .gitignore                              # Python/Spark/env exclusions
    ├── data/
    │   ├── patients.csv                        # 1,000 synthetic patient records (CSV backup)
    │   └── processed/
    │       └── .gitkeep                        # Target directory for PySpark Parquet outputs
    └── databricks/
        └── medical_data_processing.py          # Databricks PySpark notebook
```

---

## 🔄 How the Project Works

1. **Application Starts & Enforces Auth**: Opening the web app (`server.ts` + `src/App.tsx`) renders only the Login screen (`/login`) with empty patient state until authenticated.
2. **Authentication**: On first launch without `ADMIN_PASSWORD` configured, the user sets an admin password (`POST /api/auth/setup-admin`); subsequent visits verify credentials against `scrypt` hashes (`POST /api/auth/login`) and issue an in-memory Bearer token.
3. **Authorized Data Fetch**: Once authenticated, `src/App.tsx` requests `GET /api/patients` with the Bearer token, receives the `1,000` synthetic records, and unlocks the full dashboard (`/overview`).
4. **Data Processing & Derived Categories**: Both `src/data/patientsData.ts` (TypeScript) and `medical_dashboard/spark_processing.py` (PySpark) compute derived classifications (`age_group`, `bmi_category`, `bp_category`, `admission_month`).
5. **Interactive Filtering & Visualization**: Selecting criteria in `FilterSidebar` and clicking **Apply Filters** updates the filtered cohort in real time, recalculating all `6` KPI cards, `10` charts, Health Risk indicators, and the paginated `PatientRecordsTable`.
6. **Record Management & Export**: Admins can add or delete records in `Manage Patients` (updating all charts and KPIs immediately) or export the filtered cohort to CSV.
7. **Logout & Session Cleanup**: Clicking **Logout** revokes the server token (`POST /api/auth/logout`), clears React auth and patient state, and redirects to `/login` while preventing browser Back navigation from exposing dashboard views.

---

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Md-Abu-Fahad/patients-medical-dashboard.git
cd patients-medical-dashboard
```

### 2. Option A — Web Application Setup (Node.js)

**Prerequisites:** Node.js (LTS recommended)

```bash
npm install --legacy-peer-deps
npm install react-is@^19.0.0 --legacy-peer-deps --no-save
```

*(Optional)* Configure environment variables by copying `.env.example` to `.env`:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env` if you prefer pre-configured credentials instead of the first-run setup form.

### 3. Option B — Python / PySpark / Streamlit Setup

**Prerequisites:** Python 3.10+ (Java 8/11/17 required only if running local PySpark)

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

*(Optional)* To connect `medical_dashboard/` to Turso SQLite, copy `medical_dashboard/.env.example` to `medical_dashboard/.env` and add your `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Without `.env`, `app.py` automatically falls back to `medical_dashboard/data/patients.csv`.

---

## ▶️ Running the Application

### Run the React + Express Web Dashboard

```bash
npm run dev
```

Open your browser at:

```text
http://localhost:3000
```

### Run the Python + Streamlit Dashboard

```bash
cd medical_dashboard

# Optional: regenerate synthetic data or process Parquet tables via PySpark
python generate_data.py
python spark_processing.py

# Launch Streamlit dashboard
streamlit run app.py
```

Open your browser at:

```text
http://localhost:8501
```

---

## 📦 Dependencies

### Node.js (`package.json`)

- **Runtime**: `react`, `react-dom`, `express`, `recharts`, `lucide-react`, `motion`, `dotenv`, `@google/genai`, `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`
- **Dev/Tooling**: `typescript`, `tsx`, `tailwindcss`, `autoprefixer`, `esbuild`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/express`
- **Peer dependency**: `react-is` (required by `recharts`)

### Python (`requirements.txt` & `medical_dashboard/requirements.txt`)

- `streamlit>=1.38.0`
- `pandas>=2.2.0`
- `numpy>=1.26.0`
- `plotly>=5.24.0`
- `python-dotenv>=1.0.1`
- `libsql>=0.1.0`
- `pyspark>=3.5.0`
- `pyarrow>=17.0.0`

---

## 🖥️ Usage

1. **Open the App**: Navigate to `http://localhost:3000`. On first run (when `ADMIN_PASSWORD` is unset), set an admin username and password (min 6 characters) on the **Set Admin Password** screen; otherwise sign in on **Admin Login**.
2. **Navigate Views**: Use the top bar to switch between **Overview**, **Risk Analytics**, **Patient Records**, and **Manage Patients**.
3. **Filter Cohorts**: Use the left **Filter Records** sidebar to narrow records by gender, age group, blood group, condition, diabetes, smoking status, city, or admission dates, then click **Apply Filters** (or **Reset Filters** to clear).
4. **Inspect Charts & Tables**: Hover over any of the `10` charts for exact counts, review the **Health Risk Overview**, or search and sort individual records in the **Patient Records** table.
5. **Manage & Export**: Add or delete synthetic patient records in **Manage Patients**, or click **Download CSV** to export the active filtered cohort.
6. **Logout**: Click **Logout** to terminate the session and return to the Login page.

---

## 📈 Analytics

Metrics and distributions computed across the active cohort include:

- **Cohort Size & Demographics**: Total patients, mean age, gender breakdown, age-group distribution (`0-18`, `19-30`, `31-45`, `46-60`, `61+`), blood-group distribution, and city distribution.
- **Clinical Vitals & Classifications**: Mean BMI and BMI categories (`Underweight`, `Normal`, `Overweight`, `Obese`), mean heart rate, blood pressure categories (`Normal`, `Elevated`, `High`), and glucose/cholesterol tracking.
- **Condition & Risk Prevalence**: Diabetes and hypertension counts/percentages, primary medical condition frequency, smoking status breakdown, and monthly hospital admission trends.

---

## 🔐 Security / Privacy

- **Synthetic Data Only**: All `1,000` patient records in both `src/data/patientsData.ts` and `medical_dashboard/data/patients.csv` are synthetically generated (`PAT-0001` through `PAT-1000`) with zero real patient-identifiable information (PII/PHI). Do not upload real patient records to public repositories.
- **Credential Hygiene**: Real `.env` files, database tokens, passwords, virtual environments, and local database files are excluded via `.gitignore`. Only `.env.example` templates with placeholder values are committed.
- **Session Protection**: Passwords are hashed using Node's `crypto.scryptSync` with per-credential random salts and verified with `crypto.timingSafeEqual`. Protected API routes require valid Bearer session tokens, and the dashboard UI is gated behind authentication.

---

## 📸 Dashboard Preview

Run the application locally to explore the live interactive dashboards:

- **React + Express Web Dashboard**: `http://localhost:3000` (Login screen -> 6 KPI cards, 10 Recharts charts, Risk Analytics, Patient Records table, and Manage Patients)
- **Streamlit + Plotly Dashboard**: `http://localhost:8501`

---

## 🔮 Future Enhancements

- Persist patient additions and deletions from the Express web backend directly to Turso SQLite or PostgreSQL.
- Add role-based access control (e.g., read-only Analyst vs. Admin roles).
- Add automated unit and end-to-end integration tests for API endpoints and PySpark transformations.
- Containerize both services with Docker and deploy to a cloud platform.
- Add scheduled PDF/Excel cohort summary report generation.

---

## 👨‍💻 Author

**Md Abu Fahad**

GitHub: https://github.com/Md-Abu-Fahad

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.
