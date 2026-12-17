import type { VercelRequest, VercelResponse } from '@vercel/node';
import { AnalyzeRequestSchema } from './_lib/civic.js';
import {
  ADAPTION_ENDPOINT,
  ADAPTION_MODEL_ID,
  buildCivicAnalysisPrompt,
  extractTextFromAdaptionResponse,
  parseAndValidateAIJson,
} from './_lib/aiParser.js';

const API_TIMEOUT_MS = 25000;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.', code: 'METHOD_NOT_ALLOWED' });
  }

  const parsedInput = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsedInput.success) {
    return res.status(400).json({
      error: parsedInput.error.issues[0]?.message || 'Invalid complaint input.',
      code: 'VALIDATION_ERROR',
      details: parsedInput.error.issues,
    });
  }

  const apiKey = process.env.ADAPTION_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error:
        'Adaption Labs API key (ADAPTION_API_KEY) is not configured in server environment variables. Please configure ADAPTION_API_KEY on Vercel or in .env.local.',
      code: 'AI_NOT_CONFIGURED',
    });
  }

  const { complaintText, language, locality, streetName, landmark } = parsedInput.data;
  const prompt = buildCivicAnalysisPrompt({
    complaintText,
    language,
    locality,
    streetName,
    landmark,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    const upstreamResponse = await fetch(ADAPTION_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: ADAPTION_MODEL_ID,
        input: prompt,
      }),
      signal: controller.signal,
    });

    const latencyMs = Date.now() - startedAt;

    if (!upstreamResponse.ok) {
      const errorText = await upstreamResponse.text().catch(() => '');
      return res.status(502).json({
        error: `Adaption Labs API returned HTTP ${upstreamResponse.status}.`,
        code: 'AI_UPSTREAM_ERROR',
        details: errorText.slice(0, 400),
      });
    }

    const rawPayload = (await upstreamResponse.json()) as unknown;
    const extractedText = extractTextFromAdaptionResponse(rawPayload);

    if (!extractedText) {
      return res.status(502).json({
        error: 'Adaption Labs API returned an unrecognized or empty response payload.',
        code: 'AI_INVALID_RESPONSE',
      });
    }

    try {
      const analysis = parseAndValidateAIJson(extractedText, locality);
      return res.status(200).json({
        analysis,
        meta: {
          model: ADAPTION_MODEL_ID,
          latencyMs,
          source: 'adaption-labs',
        },
      });
    } catch (parseErr) {
      return res.status(502).json({
        error: `Failed to parse structured JSON from AI response: ${(parseErr as Error).message}`,
        code: 'AI_INVALID_RESPONSE',
        rawPreview: extractedText.slice(0, 300),
      });
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      return res.status(504).json({
        error: 'Adaption Labs AI inference request timed out after 25 seconds. Please retry.',
        code: 'AI_TIMEOUT',
      });
    }
    return res.status(502).json({
      error: `Failed to connect to Adaption Labs inference endpoint: ${(err as Error).message}`,
      code: 'AI_NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timer);
  }
}
