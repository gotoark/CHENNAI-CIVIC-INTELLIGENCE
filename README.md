# Chennai Civic Intelligence

**Your Voice. Our City. Smarter Governance.**

An AI-powered smart civic complaint management platform for Chennai residents supporting **Tamil**, **English**, and **Tanglish** complaint reporting, powered by **Adaption Labs** (`stack/qwen3-5-397b-1`), React, TypeScript, Tailwind CSS, Recharts, Leaflet + OpenStreetMap, and Vercel Serverless Functions.

> **Disclaimer**: Chennai Civic Intelligence is an experimental civic-tech prototype and is not an officially affiliated Greater Chennai Corporation (GCC) or Tamil Nadu Government portal. Portal registrations are stored for demonstration and analytics unless connected to an authorized municipal integration.

---

## 1. Project Structure

```text
chennai-civic-intelligence/
├── api/
│   ├── _lib/
│   │   └── supabase.ts                 # Server-side Supabase client helper
│   ├── complaints/
│   │   └── [referenceNumber].ts        # GET & PATCH single complaint by reference ID
│   ├── analyze.ts                      # POST /api/analyze -> Adaption Labs inference
│   ├── complaints.ts                   # GET & POST complaints collection
│   └── health.ts                       # GET /api/health -> AI & DB config status
├── shared/
│   ├── civic.ts                        # Shared schemas, categories, department mapping, localities
│   └── aiParser.ts                     # Prompt builder & multi-shape Adaption response parser
├── src/
│   ├── components/
│   │   ├── ui/                         # Reusable shadcn/ui-style primitives
│   │   ├── AnimatedCounter.tsx
│   │   ├── ChennaiMap.tsx              # Leaflet + OpenStreetMap spatial view
│   │   ├── CivicBadges.tsx
│   │   └── Layout.tsx                  # Responsive sidebar + mobile drawer + shell
│   ├── context/
│   │   └── ComplaintsContext.tsx       # Hybrid Supabase / session storage + demo data layer
│   ├── data/
│   │   └── demoComplaints.ts           # Clearly labeled Chennai demo dataset
│   ├── lib/
│   │   └── utils.ts
│   ├── pages/
│   │   ├── HomePage.tsx                # Landing page with hero, live KPIs, categories
│   │   ├── ReportPage.tsx              # Voice/Text/Image/GPS input + AI Analysis + Receipt
│   │   ├── TrackPage.tsx               # Reference ID lookup + 6-stage timeline
│   │   ├── DashboardPage.tsx           # 6 Recharts charts + filters + map + table
│   │   ├── AdminPage.tsx               # Simulated prototype admin console + CSV export
│   │   └── AboutPage.tsx               # Architecture, Adaption Labs & disclaimer
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── supabase/
│   └── schema.sql                      # PostgreSQL tables, triggers, indexes, RLS
├── tests/
│   └── aiParser.test.ts                # Vitest unit tests for AI parser & mapping
├── .env.example
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vercel.json                         # Vercel SPA rewrite + serverless config
└── vite.config.ts                      # Vite config + local /api/* dev middleware bridge
```

---

## 2. Installation

```bash
npm install
```

---

## 3. Environment Variable Setup

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Configure server-side environment variables:

```env
# Required for live AI complaint analysis
ADAPTION_API_KEY=your_adaption_labs_api_key

# Optional: Enable persistent PostgreSQL storage on Supabase
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

> **Security Note**: Do **not** prefix `ADAPTION_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` with `VITE_`. They are accessed exclusively inside Vercel Serverless Functions under `/api/*`.

### Optional Supabase Database Setup

1. Create a Supabase project.
2. Open the **SQL Editor** in Supabase and run the contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` and Vercel Project Settings.
4. When Supabase variables are omitted, the application transparently operates in **Session Demo Storage** mode while clearly distinguishing demo records from citizen-submitted records.

---

## 4. Local Development

Run with Vite (includes built-in `/api/*` dev middleware bridge):

```bash
npm run dev
```

Or run with Vercel CLI to emulate production serverless functions locally:

```bash
npx vercel dev
```

Run typechecking, unit tests, and production build validation:

```bash
npm run typecheck
npm test
npm run build
```

---

## 5. Vercel Deployment Instructions

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository into [Vercel](https://vercel.com/new).
3. Framework Preset: **Vite** (already configured in `vercel.json`).
4. In **Project Settings → Environment Variables**, add:
   - `ADAPTION_API_KEY`
   - `SUPABASE_URL` *(optional)*
   - `SUPABASE_ANON_KEY` *(optional)*
   - `SUPABASE_SERVICE_ROLE_KEY` *(optional)*
5. Click **Deploy**. `vercel.json` automatically configures `/api/*.ts` serverless functions (30s timeout) and SPA fallback rewrites for React Router routes.

---

## 6. API Integration Documentation

### `POST /api/analyze`

Forwards validated citizen complaint text to Adaption Labs (`https://api.prod.adaptionlabs.ai/api/v1/responses`) using model `stack/qwen3-5-397b-1`.

**Request Body:**
```json
{
  "complaintText": "Anna Nagar la road full ah potholes irukku.",
  "language": "Tanglish",
  "locality": "Anna Nagar",
  "streetName": "2nd Avenue",
  "landmark": "Near Roundtana"
}
```

**Success Response (`200 OK`):**
```json
{
  "analysis": {
    "issue_category": "POTHOLE",
    "location": "Anna Nagar",
    "responsible_department": "Roads Department",
    "urgency": "HIGH",
    "sentiment": "CONCERNED",
    "recommended_action": "Dispatch rapid pothole repair team with cold-mix / hot-mix asphalt",
    "confidence": 0.94,
    "missing_information": [],
    "reasoning": "Complaint reports widespread potholes along a road in Anna Nagar."
  },
  "meta": {
    "model": "stack/qwen3-5-397b-1",
    "latencyMs": 1420,
    "source": "adaption-labs"
  }
}
```

**Error Codes:**
- `400 VALIDATION_ERROR`: Empty or invalid complaint input.
- `503 AI_NOT_CONFIGURED`: `ADAPTION_API_KEY` missing on server.
- `504 AI_TIMEOUT`: Upstream inference exceeded 25 seconds.
- `502 AI_UPSTREAM_ERROR` / `AI_INVALID_RESPONSE`: Upstream HTTP failure or unparseable JSON.

### `GET /api/complaints` & `POST /api/complaints`
Reads or creates persisted complaint records (including `complaint_images` and `complaint_updates`) in Supabase PostgreSQL when configured, or returns clean session-demo descriptors when unconfigured.

### `GET /api/complaints/:referenceNumber` & `PATCH /api/complaints/:referenceNumber`
Looks up a single complaint by reference ID (`CCI-2026-XXXXXX`) or applies administrative metadata/status/note updates.

### `GET /api/health`
Returns server configuration readiness (`aiConfigured`, `aiModel`, `supabaseConfigured`) without exposing secrets.
