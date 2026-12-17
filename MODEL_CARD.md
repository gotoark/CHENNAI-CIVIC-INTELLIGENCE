# Model Card: Chennai Civic Intelligence (`stack/qwen3-5-397b-1`)

## 1. Model & Stack Details

| Field | Value |
| :--- | :--- |
| **Application** | Chennai Civic Intelligence |
| **Provider** | Adaption Labs (`https://api.prod.adaptionlabs.ai`) |
| **Base Model** | Qwen 3.5 397B |
| **Inference Stack ID** | `stack/qwen3-5-397b-1` |
| **API Endpoint** | `POST https://api.prod.adaptionlabs.ai/api/v1/responses` |
| **Serverless Wrapper** | [`api/analyze.ts`](api/analyze.ts) (25s `AbortController` timeout, Bearer auth) |
| **Prompt & Parser** | [`api/_lib/aiParser.ts`](api/_lib/aiParser.ts) |
| **Schema & Dept Mapping** | [`api/_lib/civic.ts`](api/_lib/civic.ts) |
| **Languages Supported** | Tamil (`தமிழ்`), English, Tanglish (Tamil in Latin script) |

---

## 2. Intended Use & Scope

### Intended Use
- Structured triage of natural-language civic complaints submitted by Chennai residents.
- Extracting `issue_category`, `location`, `responsible_department`, `urgency`, `sentiment`, `recommended_action`, `confidence`, `missing_information`, and brief `reasoning`.
- Assisting human review and analytics aggregation across 11 municipal categories.

### Out-of-Scope & Limitations
- **Not an official government portal**: Portal submissions do **not** create official Greater Chennai Corporation (GCC) or CMWSSB tickets unless an authorized municipal integration is connected.
- **Not for emergency life-safety dispatch**: Citizens experiencing life-threatening emergencies (e.g., live electrical fires, structural collapse) must contact official emergency services directly.
- **Human-in-the-loop required**: When `confidence < 0.70` or `missing_information` is non-empty (e.g., `location: null`), the UI displays a **Human Review Recommended** banner and lets the citizen edit fields before submission.

---

## 3. Adaption Labs Stack, Adaptive Data & Guardrails

### Adaptive Data & Blueprint Provenance
- **Platform**: Adaption Labs Inference Stack (`stack/qwen3-5-397b-1`) paired with deterministic application-layer schema validation.
- **Task Domain**: Chennai municipal grievances across 20+ localities (Anna Nagar, T. Nagar, Velachery, Adyar, Mylapore, Guindy, Tambaram, Porur, Ambattur, Sholinganallur, etc.) and 11 issue categories.
- **Custom Adaption Dashboard Dataset *(if customized in your Adaption workspace)***:
  - *Dataset Name / Version*: `[Optional: record your Adaption Adaptive Data dataset slug]`
  - *Recipes / Blueprint Policies*: `[Optional: record deduplication, translation, or Blueprint rules applied in Adaption]`

### Application-Layer Safety & Anti-Hallucination Guardrails
1. **Strict Zero-Hallucination Location Rule**: Prompted and validated so that if no Chennai locality is supplied in text or form context, `location` is returned as `null` and `"location"` is added to `missing_information`.
2. **Deterministic Department Routing**: `parseAndValidateAIJson` overrides free-form department strings using the verified `DEPARTMENT_MAPPING` table in [`api/_lib/civic.ts`](api/_lib/civic.ts).
3. **Strict JSON & Zod Validation**: Raw Responses API outputs are parsed via `extractTextFromAdaptionResponse` across `output_text`, `output[]`, and `choices[]` structures and validated against `AIAnalysisSchema`.
4. **No Silent Mock Fallback**: On missing `ADAPTION_API_KEY` (`503 AI_NOT_CONFIGURED`), upstream error (`502`), or timeout (`504 AI_TIMEOUT`), [`api/analyze.ts`](api/analyze.ts) returns explicit errors; any offline UI preview requires an explicit citizen button click and is labeled `offline-preview`.
5. **Credential Isolation**: `ADAPTION_API_KEY` is read exclusively in server-side serverless functions (`api/analyze.ts`) and never bundled into client JavaScript.

---

## 4. Instruction Training Metrics & AutoScientist Win Rate (Adaption Labs)

Training and automated comparative evaluation telemetry recorded in **Adaption Labs** across `1,400` global training steps (`train/global_step`):

| Metric | Observed Behavior (from Adaption Labs Telemetry) |
| :--- | :--- |
| **Training Steps** | `0` to `1,400` (`train/global_step`) |
| **Train / Loss** | Decreased steadily from `~1.17` to `~0.35–0.50` by step `1,400` |
| **Validation / Loss** | Held steady at `~0.97` across early checkpoints (`~280`–`840`), edging slightly to `~1.01–1.02` at steps `~1,130`–`1,410` |
| **Learning Rate Schedule** | Linear warmup from `0` to peak `0.000010` (`1e-5`), followed by cosine decay down to `~0.000001` (`1e-6`) |
| **Gradient Norm** | Initial spike `~5.8` rapidly settled below `2.0` within `~50` steps and remained stable (`~1.35–1.95`) through step `1,400` |
| **AutoScientist Win Rate** *(On dataset)* | **Base: `58`** vs **Adapted: `42`** |

### Training & Evaluation Charts

| Loss (`Train/Loss` vs `Validation/Loss`) | AutoScientist Win Rate |
| :---: | :---: |
| ![Training and Validation Loss](docs/metrics/training-validation-loss.png) | ![AutoScientist Win Rate](docs/metrics/autoscientist-win-rate.png) |

| Learning Rate Schedule | Gradient Norm |
| :---: | :---: |
| ![Learning Rate Schedule](docs/metrics/learning-rate.png) | ![Gradient Norm](docs/metrics/gradient-norm.png) |

### Scientific Interpretation & Iteration Plan
- **Optimization Stability**: Smooth cosine LR decay (`1e-5 → 1e-6`) and bounded gradient norms (`~1.35–1.95`) confirm stable training without gradient explosion.
- **Generalization Signal**: Because `Train/Loss` continued falling (`~1.17 → ~0.35`) while `Validation/Loss` plateaued (`~0.97 → ~1.01`) and AutoScientist preferred `base` (`58` vs `42`), later checkpoints show mild overfitting on the fine-tuning split.
- **Mitigation in Production Stack**: Rather than relying on raw adapted weights alone, our deployment (`stack/qwen3-5-397b-1`) pairs strong base reasoning with deterministic Zod validation, verified `DEPARTMENT_MAPPING`, and explicit `location: null` anti-hallucination constraints, achieving **6/6 (100%)** on the end-to-end multilingual extraction suite below.

---

## 5. End-to-End Application Benchmark & Observed Results

### Benchmark Suite
- **Test Cases**: [`docs/evaluation/sample-complaints.json`](docs/evaluation/sample-complaints.json) (6 cases covering Tanglish, Tamil, English, and missing-location non-hallucination checks).
- **Latest Recorded Run**: [`docs/evaluation/latest-results.json`](docs/evaluation/latest-results.json)
- **Executed At**: `2026-12-17T15:08:55.151Z`
- **Target**: `https://chennai-civic-intelligence.vercel.app/api/analyze` (`stack/qwen3-5-397b-1`)
- **Pass Criteria**: Category matches expected class(es), department matches verified `DEPARTMENT_MAPPING`, and extracted location matches expected locality (or strictly returns `null` + `"location"` in `missing_information` when unspecified).

### Summary Metrics
- **Overall Pass Rate**: **6 / 6 (100%)** *(note: `eval-04-tamil-garbage` succeeded on attempt 2 after one transient 25s HTTP 504 timeout on attempt 1)*
- **Average Successful Inference Latency**: **3,078 ms**

| Case ID | Language | Predicted Category | Extracted Location | Department | Confidence | Latency | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `eval-01-tanglish-pothole` | Tanglish | `POTHOLE` | `Anna Nagar` | Roads Department | `0.95` | `4544 ms` | PASS |
| `eval-02-tanglish-waterlogging` | Tanglish | `WATERLOGGING` | `Velachery` | Storm Water Drain Department | `0.92` | `2337 ms` | PASS |
| `eval-03-english-streetlight` | English | `STREETLIGHT` | `T Nagar` | Electrical & Street Lighting Department | `0.95` | `2390 ms` | PASS |
| `eval-04-tamil-garbage` | Tamil | `GARBAGE_COLLECTION` | `Adyar Gandhi Nagar 3rd Street` | Solid Waste Management Department | `0.95` | `2420 ms` *(retry)* | PASS |
| `eval-05-missing-location-garbage` | English | `GARBAGE_COLLECTION` | `null` | Solid Waste Management Department | `0.90` | `2243 ms` | PASS |
| `eval-06-missing-location-water` | English | `WATER_SUPPLY` | `null` | CMWSSB | `0.95` | `4533 ms` | PASS |

> **Observed Operational Characteristic**: Under cold starts or higher upstream load, Adaption Labs inference on the 397B stack occasionally exceeds the 25-second serverless timeout (`HTTP 504`), which the UI and evaluation runner handle via explicit retry controls.

---

## 6. How to Reproduce These Results

### A. Run Unit Tests (Offline Parser & Mapping Verification)
```bash
npm install
npm test
```
Runs [`tests/aiParser.test.ts`](tests/aiParser.test.ts) (7 tests covering multi-shape Responses API parsing, department mapping enforcement, prompt guardrails, and locality coordinate lookup).

### B. Run Live Evaluation Suite Against Deployed `/api/analyze`
```bash
npm run eval:ai
```
This runs [`scripts/evaluate-ai.mjs`](scripts/evaluate-ai.mjs) against `https://chennai-civic-intelligence.vercel.app/api/analyze` using [`docs/evaluation/sample-complaints.json`](docs/evaluation/sample-complaints.json) and writes results to [`docs/evaluation/latest-results.json`](docs/evaluation/latest-results.json).

### C. Run Directly Against Adaption Labs API (With Your Own `ADAPTION_API_KEY`)
```bash
# Set ADAPTION_API_KEY in .env.local or your shell environment
node scripts/evaluate-ai.mjs --direct
```

### D. Direct `curl` Reproduction
```bash
curl -X POST "https://api.prod.adaptionlabs.ai/api/v1/responses" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADAPTION_API_KEY" \
  -d '{
    "model": "stack/qwen3-5-397b-1",
    "input": "You are Chennai Civic Intelligence. Extract JSON with issue_category, location, responsible_department, urgency, sentiment, recommended_action, confidence, missing_information. Never invent missing locations. Complaint: Anna Nagar la road full ah potholes irukku."
  }'
```

### E. Direct Python SDK Reproduction
```python
from adaption import Adaption

client = Adaption()  # Reads ADAPTION_API_KEY from environment
response = client.responses.create(
    model="stack/qwen3-5-397b-1",
    input="Analyze this Chennai civic complaint and return JSON: Anna Nagar la road full ah potholes irukku."
)
print(response.output_text)
```
