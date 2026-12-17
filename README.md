![Chennai Civic Intelligence — AI-Powered Smart Civic Complaint Platform](docs/banner.png)

# Chennai Civic Intelligence

### *Your Voice. Our City. Smarter Governance.*

**Live Production App:** https://chennai-civic-intelligence.vercel.app/  
**Demo Video (720p MP4 · 61s):** [`docs/demo/chennai-civic-intelligence-demo.mp4`](docs/demo/chennai-civic-intelligence-demo.mp4) · **Narrated Version (77s):** [`docs/demo/chennai-civic-intelligence-demo-with-audio.mp4`](docs/demo/chennai-civic-intelligence-demo-with-audio.mp4)  
**Model Card & Reproducible Evaluation:** [`MODEL_CARD.md`](MODEL_CARD.md) · [`docs/evaluation/sample-complaints.json`](docs/evaluation/sample-complaints.json) · [`docs/evaluation/latest-results.json`](docs/evaluation/latest-results.json)

**Chennai Civic Intelligence** is an AI-powered smart civic grievance intake, triage, and urban analytics platform built for Chennai residents. Citizens can speak or type civic issues naturally in **Tamil, English, or Tanglish** (e.g., *"Anna Nagar la road full ah potholes irukku"*), and our **Adaption Labs** inference stack (**Qwen 3.5 397B · `stack/qwen3-5-397b-1`**) converts everyday speech into structured, verified municipal routing records in seconds.

> **Experimental Civic-Tech Disclaimer**: Chennai Civic Intelligence is an independent hackathon & civic-tech prototype. It is **not** officially affiliated with Greater Chennai Corporation (GCC) or the Government of Tamil Nadu. Portal submissions are stored in the platform database for demonstration and analytics unless connected to an authorized municipal API.

---

## Why Chennai Civic Intelligence? (Hackathon Pitch)

### The Problem
1. **Language & Literacy Friction**: Most municipal portals require rigid English dropdowns and exact department names, creating friction for residents who communicate naturally in **Tamil** or **Tanglish**.
2. **Misrouted & Delayed Grievances**: Citizens often don't know whether a problem belongs to the *Roads Department*, *Storm Water Drain Department*, or *CMWSSB*, leading to backlogs.
3. **Opaque AI Risks**: Naive LLM wrappers hallucinate missing localities or silently fabricate fake responses when APIs fail.

### Our Solution
- **Multilingual Civic NLU**: Understands **Tamil (`தமிழ்`)**, **English**, and **Tanglish** (`"Velachery la rain water stagnation"`) via Adaption Labs `stack/qwen3-5-397b-1`.
- **Zero-Hallucination Guardrails**: If no locality is mentioned, the AI explicitly returns `location: null`, flags `missing_information`, and triggers a **Human Review Recommended** banner instead of inventing addresses.
- **Verified Department Routing**: Every AI-extracted category is validated against a deterministic Chennai municipal department mapping (`DEPARTMENT_MAPPING`) with SLA targets.
- **Duplicate Report Detection**: Automatically alerts citizens when open complaints of the same category already exist in the same Chennai locality.
- **Human-in-the-Loop Verification**: Citizens see the AI confidence score, sentiment, and model rationale—and can edit any field before submitting.
- **Real-Time Spatial & Executive Analytics**: Interactive **Leaflet + OpenStreetMap** Chennai heatmap + **6 Recharts visualizations** + **CSV export** in a separated Administration Console.

---

## Hackathon Demo Video

Watch the end-to-end live walkthrough recorded directly on **https://chennai-civic-intelligence.vercel.app/**:

- **Standard Captioned Demo (`1280×720`, 61s):** [`docs/demo/chennai-civic-intelligence-demo.mp4`](docs/demo/chennai-civic-intelligence-demo.mp4)
- **Narrated Voiceover Demo (`1280×720`, 77s):** [`docs/demo/chennai-civic-intelligence-demo-with-audio.mp4`](docs/demo/chennai-civic-intelligence-demo-with-audio.mp4)

<video src="docs/demo/chennai-civic-intelligence-demo.mp4" controls width="100%"></video>

---

## How to Use the Product (Live Walkthrough)

All screenshots below were captured directly from the live Vercel deployment at **https://chennai-civic-intelligence.vercel.app/**.

### Step 1: Citywide Overview & Multilingual Entry (`/`)
Open the portal to view live citywide complaint KPIs, supported municipal categories, multilingual AI examples, and the sidebar status indicator confirming live **Adaption Labs AI (`stack/qwen3-5-397b-1`)** and **Supabase PostgreSQL** connectivity.

![Home Landing Page](docs/screenshots/01-home-landing.png)

---

### Step 2: Submit a Complaint in Tamil, English, or Tanglish (`/report`)
Click **Report a Complaint**. You can:
- Type freely or click any **Sample Civic Complaint** (e.g., *"Anna Nagar la road full ah potholes irukku."*).
- Use **Voice Input** (browser Web Speech API supporting `ta-IN` and `en-IN`).
- Optionally attach up to **3 photographs** (JPG/PNG/WEBP ≤ 2 MB), pick a Chennai locality/street/landmark, or share browser **GPS coordinates** with permission.
- Click **ANALYZE COMPLAINT WITH AI**.

![Report a Complaint Form](docs/screenshots/02-report-complaint.png)

---

### Step 3: Review AI-Extracted Metadata & Duplicate Alerts (`/report`)
The Vercel serverless endpoint (`/api/analyze`) calls Adaption Labs `stack/qwen3-5-397b-1` and returns structured civic intelligence:
- **Detected Issue Category** (`POTHOLE`) & **Verified Department** (`Roads Department`)
- **Extracted Location** (`Anna Nagar`) & **Urgency Badge** (`HIGH`)
- **Confidence Gauge** (`95%`), **Sentiment** (`FRUSTRATED`), **Recommended Action**, and **Model Rationale**
- **Duplicate Detection Alert** (e.g., flags existing open report `CCI-2026-000123` in Anna Nagar)
- Click **Edit Complaint** to adjust any field or **Confirm and Submit** to register on the portal and receive a unique `CCI-2026-XXXXXX` tracking ID.

![AI Analysis Result Screen](docs/screenshots/03-ai-analysis-result.png)

---

### Step 4: Track Resolution Progress (`/track/:refId`)
Enter any reference number (e.g., `CCI-2026-000123` or your newly submitted `CCI-2026-XXXXXX` ID) to inspect:
- A **6-stage visual Resolution Pipeline**: `SUBMITTED → AI ANALYZED → REVIEW PENDING → ASSIGNED → IN PROGRESS → RESOLVED`
- Full complaint metadata, recommended action, AI confidence, evidence photos, and chronological **Activity & Updates** log.

![Complaint Tracking Timeline](docs/screenshots/04-track-complaint.png)

---

### Step 5: Explore the Chennai Civic Map (`/dashboard`)
Switch to **Civic Dashboard** to filter complaints by date range, Chennai locality, category, urgency, department, status, or data source (`Citizen Submitted` vs `Demo Dataset`).
- Urgency-coded markers (**Red** = Critical, **Orange** = High, **Blue** = Medium, **Green** = Low) and area density halos visualize civic hotspots across Chennai on OpenStreetMap.
- Click any marker popup to inspect details or jump directly to its tracking timeline.

![Civic Intelligence Dashboard Map](docs/screenshots/05-civic-dashboard-map.png)

---

### Step 6: Inspect Real-Time Civic Analytics (`/dashboard`)
Scroll down on the Civic Dashboard to analyze patterns across **6 interactive Recharts visualizations**:
1. **Complaints by Category** (Donut Chart)
2. **Complaints by Urgency** (Color-coded Bar Chart)
3. **Complaints Over Time** (Line Chart)
4. **Area-Wise Complaints** (Horizontal Bar Chart)
5. **Department-Wise Distribution** (Bar Chart)
6. **Complaint Resolution Trends** (Reported vs Resolved Area Chart)

![Civic Intelligence Analytics Charts](docs/screenshots/06-civic-dashboard-charts.png)

---

### Step 7: Triage, Correct & Export in the Administration Panel (`/admin`)
Open **Administration Panel** (separated under *Administration · Prototype*) to:
- Filter high-priority (`HIGH` / `CRITICAL`) or pending complaints.
- Inspect AI predictions (`ai_source`, confidence, sentiment) alongside citizen text.
- Correct misclassified categories, localities, departments, or urgency levels, advance complaint statuses, and append administrative notes.
- **Export CSV** for downstream municipal reporting.

![Administration Panel](docs/screenshots/07-admin-panel.png)

---

## System Architecture

```mermaid
flowchart LR
  Citizen["Citizen Browser\n(React + TypeScript + Tailwind)"] -->|"Text / Voice / Photos / GPS"| AnalyzeAPI["Vercel Function\nPOST /api/analyze"]
  AnalyzeAPI -->|"Bearer ADAPTION_API_KEY"| Adaption["Adaption Labs API\nstack/qwen3-5-397b-1"]
  Adaption -->|"Raw JSON / Text"| Parser["Schema Validator & Dept Mapper\n(Zod + DEPARTMENT_MAPPING)"]
  Parser -->|"Structured Metadata"| Citizen
  Citizen -->|"Confirm & Submit"| ComplaintsAPI["Vercel Function\nPOST /api/complaints"]
  ComplaintsAPI -->|"Service Role Key"| Supabase["Supabase PostgreSQL\n(complaints, images, updates)"]
```

### Supported Categories & Verified Department Routing

| Category Code | Issue Label | Assigned Department | Target SLA |
| :--- | :--- | :--- | :--- |
| `ROAD_DAMAGE` | Road Damage | Roads Department | 72 hrs |
| `POTHOLE` | Potholes | Roads Department | 48 hrs |
| `WATERLOGGING` | Waterlogging | Storm Water Drain Department | 12 hrs |
| `DRAINAGE` | Storm Water Drainage | Storm Water Drain Department | 36 hrs |
| `GARBAGE_COLLECTION` | Garbage Collection | Solid Waste Management Department | 24 hrs |
| `SEWAGE` | Sewage Overflow | CMWSSB | 12 hrs |
| `WATER_SUPPLY` | Water Supply | CMWSSB | 24 hrs |
| `STREETLIGHT` | Streetlight Fault | Electrical & Street Lighting Department | 24 hrs |
| `PUBLIC_SANITATION` | Public Sanitation | Public Health & Sanitation Department | 24 hrs |
| `PUBLIC_INFRASTRUCTURE` | Public Infrastructure | Public Works & Civic Infrastructure Wing | 72 hrs |
| `OTHER` | Other Civic Issue | Central Grievance Triage Desk | 72 hrs |

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui-style primitives, Lucide React
- **Forms & Validation**: React Hook Form, Zod
- **Visualization & Mapping**: Recharts, Leaflet + OpenStreetMap
- **AI Inference**: Adaption Labs Responses API (`stack/qwen3-5-397b-1`)
- **Backend & Storage**: Vercel Serverless Functions (`/api/*.ts`), Supabase PostgreSQL (`@supabase/supabase-js`)
- **Testing**: Vitest (`tests/aiParser.test.ts`)

---

## Project Structure

```text
chennai-civic-intelligence/
├── api/
│   ├── _lib/
│   │   ├── aiParser.ts                 # Prompt builder & Adaption response parser (ESM .js imports)
│   │   ├── civic.ts                    # Shared Zod schemas, categories, department mapping, localities
│   │   └── supabase.ts                 # Server-side Supabase client + URL normalizer
│   ├── complaints/
│   │   └── [referenceNumber].ts        # GET & PATCH single complaint by reference ID
│   ├── analyze.ts                      # POST /api/analyze -> Adaption Labs Qwen 3.5 397B
│   ├── complaints.ts                   # GET & POST complaints collection
│   └── health.ts                       # GET /api/health -> AI & Supabase readiness
├── docs/
│   ├── banner.png                      # README header banner
│   ├── demo/                           # Narrated 720p MP4 hackathon demo & voiceover
│   ├── evaluation/                     # Reproducible multilingual benchmark & latest results
│   ├── metrics/                        # Adaption Labs training curves & AutoScientist Win Rate
│   └── screenshots/                    # Live deployment screenshots for documentation
├── shared/
│   ├── aiParser.ts                     # Re-exports api/_lib/aiParser for frontend & Vitest
│   └── civic.ts                        # Re-exports api/_lib/civic for frontend & Vitest
├── src/
│   ├── components/                     # UI primitives, Layout, ChennaiMap, CivicBadges, AnimatedCounter
│   ├── context/ComplaintsContext.tsx   # Hybrid Supabase + session storage + demo data layer
│   ├── data/demoComplaints.ts          # Clearly labeled Chennai demo dataset
│   └── pages/                          # Home, Report, Track, Dashboard, Admin, About
├── supabase/
│   └── schema.sql                      # PostgreSQL tables, indexes, triggers, RLS, and GRANTs
├── tests/
│   └── aiParser.test.ts                # Unit tests for AI extraction & department mapping
├── .env.example
├── vercel.json                         # Vercel Vite build, /api timeout, and SPA rewrites
└── vite.config.ts                      # Vite config + local /api/* dev middleware bridge
```

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` (or `.env`) and configure server-side credentials (**never** prefix secrets with `VITE_`):

```env
ADAPTION_API_KEY=your_adaption_labs_api_key
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 3. Initialize Supabase Database (Optional)
Run [supabase/schema.sql](supabase/schema.sql) in the **Supabase SQL Editor** to create `complaints`, `complaint_images`, `complaint_updates`, `admin_users`, RLS policies, and role grants. When Supabase variables are omitted, the app transparently runs in **Session Demo Storage** mode.

### 4. Run Locally & Verify
```bash
npm run dev         # Starts Vite + local /api/* middleware at http://localhost:5173
npm run typecheck   # TypeScript strict check
npm test            # Vitest unit tests
npm run build       # Production Vite bundle check
```

---

## Vercel Deployment

1. Push the repository to GitHub (confirm `.env` / `.env.local` are excluded by `.gitignore`).
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Add `ADAPTION_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in **Project Settings → Environment Variables**.
4. Deploy—[vercel.json](vercel.json) automatically configures `dist/` static output, `api/**/*.ts` serverless functions, and SPA routing fallbacks.
5. Verify `https://<your-domain>.vercel.app/api/health` returns `{"ok":true,"aiConfigured":true,"supabaseConfigured":true}`.

---

## API Reference

- **`GET /api/health`**: Reports `{ ok, service, aiConfigured, aiModel, supabaseConfigured, timestamp }` without exposing secrets.
- **`POST /api/analyze`**: Validates `{ complaintText, language?, locality?, streetName?, landmark? }`, invokes Adaption Labs `stack/qwen3-5-397b-1`, and returns `{ analysis, meta }` or structured error codes (`VALIDATION_ERROR`, `AI_NOT_CONFIGURED`, `AI_TIMEOUT`, `AI_UPSTREAM_ERROR`, `AI_INVALID_RESPONSE`).
- **`GET /api/complaints` & `POST /api/complaints`**: Lists or creates complaints with attached images and initial timeline entries in Supabase PostgreSQL.
- **`GET /api/complaints/:referenceNumber` & `PATCH /api/complaints/:referenceNumber`**: Looks up a complaint by `CCI-2026-XXXXXX` or persists administrative corrections and status updates.

---

## Model Card, Training Metrics & Reproducibility

Full model documentation, Adaption Labs instruction fine-tuning telemetry (`Train/Loss`, `Validation/Loss`, Learning Rate `1e-5 → 1e-6`, Gradient Norm over `1,400` steps, and **AutoScientist Win Rate**: `base 58` vs `adapted 42`), and end-to-end reproduction commands (`npm test`, `npm run eval:ai`) are documented in **[MODEL_CARD.md](MODEL_CARD.md)**.

| Loss (`Train/Loss` vs `Validation/Loss`) | AutoScientist Win Rate |
| :---: | :---: |
| ![Training and Validation Loss](docs/metrics/training-validation-loss.png) | ![AutoScientist Win Rate](docs/metrics/autoscientist-win-rate.png) |
