import fs from 'node:fs';
import path from 'node:path';

/**
 * Reproducible evaluation runner for Chennai Civic Intelligence.
 *
 * Modes:
 *  1) Default: Calls deployed /api/analyze (or EVAL_API_URL) so no local key is needed.
 *  2) Direct Adaption API: Pass --direct (requires ADAPTION_API_KEY in env or .env/.env.local).
 *
 * Usage:
 *   node scripts/evaluate-ai.mjs
 *   node scripts/evaluate-ai.mjs --url http://localhost:5173/api/analyze
 *   node scripts/evaluate-ai.mjs --direct
 */

const args = process.argv.slice(2);
const useDirect = args.includes('--direct');
const urlFlagIdx = args.indexOf('--url');
const analyzeUrl =
  (urlFlagIdx !== -1 && args[urlFlagIdx + 1]) ||
  process.env.EVAL_API_URL ||
  'https://chennai-civic-intelligence.vercel.app/api/analyze';

function loadLocalEnv() {
  for (const envFile of ['.env.local', '.env']) {
    const full = path.resolve(process.cwd(), envFile);
    if (!fs.existsSync(full)) continue;
    const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k] && v) process.env[k] = v;
    }
  }
}

function normalizeLoc(loc) {
  return (loc || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function runCaseViaEndpoint(testCase) {
  const started = Date.now();
  const res = await fetch(analyzeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      complaintText: testCase.complaintText,
      language: testCase.language,
    }),
  });
  const elapsedMs = Date.now() - started;
  const payload = await res.json();
  if (!res.ok || !payload.analysis) {
    throw new Error(`HTTP ${res.status}: ${payload.error || 'Unknown error'}`);
  }
  return { analysis: payload.analysis, latencyMs: payload.meta?.latencyMs ?? elapsedMs, model: payload.meta?.model };
}

async function runCaseDirectAdaption(testCase, apiKey) {
  const { buildCivicAnalysisPrompt, extractTextFromAdaptionResponse, parseAndValidateAIJson, ADAPTION_ENDPOINT, ADAPTION_MODEL_ID } =
    await import('../api/_lib/aiParser.ts');

  const prompt = buildCivicAnalysisPrompt({
    complaintText: testCase.complaintText,
    language: testCase.language,
  });

  const started = Date.now();
  const res = await fetch(ADAPTION_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model: ADAPTION_MODEL_ID, input: prompt }),
  });
  const elapsedMs = Date.now() - started;
  if (!res.ok) {
    throw new Error(`Adaption API HTTP ${res.status}`);
  }
  const raw = await res.json();
  const text = extractTextFromAdaptionResponse(raw);
  if (!text) throw new Error('Empty Adaption API response');
  const analysis = parseAndValidateAIJson(text);
  return { analysis, latencyMs: elapsedMs, model: ADAPTION_MODEL_ID };
}

async function runWithRetry(fn, maxRetries = 1) {
  let lastErr;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      const res = await fn();
      return { ...res, attempts: attempt };
    } catch (err) {
      lastErr = err;
      const isTransient = /502|504|timed out|timeout|network/i.test(err.message);
      if (!isTransient || attempt > maxRetries) {
        throw err;
      }
      console.log(`  Transient error (${err.message}), retrying (attempt ${attempt + 1})...`);
    }
  }
  throw lastErr;
}

async function main() {
  loadLocalEnv();
  const suitePath = path.resolve(process.cwd(), 'docs/evaluation/sample-complaints.json');
  const cases = JSON.parse(fs.readFileSync(suitePath, 'utf8'));

  const apiKey = process.env.ADAPTION_API_KEY?.trim();
  if (useDirect && !apiKey) {
    console.error('Error: --direct requires ADAPTION_API_KEY in environment or .env/.env.local');
    process.exit(1);
  }

  console.log(
    useDirect
      ? 'Running evaluation directly against Adaption Labs API (stack/qwen3-5-397b-1)...'
      : `Running evaluation against ${analyzeUrl}...`
  );

  const results = [];
  for (const tc of cases) {
    try {
      const { analysis, latencyMs, model, attempts } = await runWithRetry(() =>
        useDirect ? runCaseDirectAdaption(tc, apiKey) : runCaseViaEndpoint(tc)
      );

      const categoryPass = tc.expectedCategories.includes(analysis.issue_category);
      const deptPass = analysis.responsible_department === tc.expectedDepartment;
      const locationPass = tc.expectNullLocation
        ? analysis.location === null && analysis.missing_information.includes('location')
        : Boolean(
            analysis.location &&
              (normalizeLoc(analysis.location).includes(normalizeLoc(tc.expectedLocation)) ||
                normalizeLoc(tc.expectedLocation).includes(normalizeLoc(analysis.location)))
          );

      const passed = categoryPass && deptPass && locationPass;

      results.push({
        id: tc.id,
        language: tc.language,
        passed,
        attempts,
        categoryPass,
        deptPass,
        locationPass,
        latencyMs,
        model,
        predicted: {
          issue_category: analysis.issue_category,
          location: analysis.location,
          responsible_department: analysis.responsible_department,
          urgency: analysis.urgency,
          confidence: analysis.confidence,
          missing_information: analysis.missing_information,
        },
      });

      console.log(
        `[${passed ? 'PASS' : 'FAIL'}] ${tc.id} (${tc.language}) -> ${analysis.issue_category} | loc=${analysis.location} | conf=${analysis.confidence} | ${latencyMs}ms (attempts=${attempts})`
      );
    } catch (err) {
      results.push({ id: tc.id, language: tc.language, passed: false, error: err.message });
      console.error(`[ERROR] ${tc.id}: ${err.message}`);
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  const latencies = results.filter((r) => typeof r.latencyMs === 'number').map((r) => r.latencyMs);
  const avgLatencyMs = latencies.length
    ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
    : null;

  const summary = {
    executedAt: new Date().toISOString(),
    target: useDirect ? 'https://api.prod.adaptionlabs.ai/api/v1/responses' : analyzeUrl,
    model: 'stack/qwen3-5-397b-1',
    totalCases: results.length,
    passedCases: passedCount,
    passRate: `${Math.round((passedCount / results.length) * 100)}%`,
    avgLatencyMs,
    results,
  };

  const outPath = path.resolve(process.cwd(), 'docs/evaluation/latest-results.json');
  fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
  console.log(`\nSummary: ${passedCount}/${results.length} passed (${summary.passRate}), avg latency: ${avgLatencyMs}ms`);
  console.log(`Saved report to ${outPath}`);

  if (passedCount !== results.length) {
    process.exitCode = 1;
  }
}

main();
