import {
  AIAnalysisResult,
  AIAnalysisSchema,
  DEPARTMENT_MAPPING,
  ISSUE_CATEGORIES,
  IssueCategory,
  URGENCY_LEVELS,
  UrgencyLevel,
  resolveDepartmentForCategory,
} from './civic';

export const ADAPTION_MODEL_ID = 'stack/qwen3-5-397b-1';
export const ADAPTION_ENDPOINT = 'https://api.prod.adaptionlabs.ai/api/v1/responses';

export function buildCivicAnalysisPrompt(input: {
  complaintText: string;
  language?: string;
  locality?: string;
  streetName?: string;
  landmark?: string;
}): string {
  const contextParts: string[] = [];
  if (input.language && input.language !== 'Auto-detect') {
    contextParts.push(`Declared Language: ${input.language}`);
  }
  if (input.locality?.trim()) {
    contextParts.push(`User-Selected Locality: ${input.locality.trim()}`);
  }
  if (input.streetName?.trim()) {
    contextParts.push(`Street Name: ${input.streetName.trim()}`);
  }
  if (input.landmark?.trim()) {
    contextParts.push(`Landmark: ${input.landmark.trim()}`);
  }

  const departmentList = Object.values(DEPARTMENT_MAPPING)
    .map((d) => `- ${d.category} -> ${d.department}`)
    .join('\n');

  return `You are Chennai Civic Intelligence, an AI assistant specialized in understanding civic complaints in Chennai, Tamil Nadu.

Analyze the user's complaint. Understand Tamil, English, and Tanglish (Tamil written in Latin script).

Extract the following fields and return STRICT VALID JSON ONLY (no markdown, no explanation outside JSON):
{
  "issue_category": one of ${JSON.stringify(ISSUE_CATEGORIES)},
  "location": string or null,
  "responsible_department": string,
  "urgency": one of ${JSON.stringify(URGENCY_LEVELS)},
  "sentiment": short uppercase label such as "CONCERNED", "FRUSTRATED", "URGENT", "NEUTRAL", "DISTRESS",
  "recommended_action": concise recommended municipal inspection or resolution action,
  "confidence": number between 0.0 and 1.0,
  "missing_information": array of missing detail keys such as ["location", "street_or_landmark"],
  "reasoning": one brief factual sentence grounded ONLY in the complaint text explaining the category and urgency choice
}

Department mapping rules (use the matching department for the chosen issue_category):
${departmentList}

Strict accuracy rules:
1. Never invent missing locations, street names, ward numbers, or administrative details.
2. If no Chennai locality or area is mentioned in the complaint or provided in context, set "location": null and include "location" in "missing_information".
3. Do not claim that a complaint has been officially registered with a government department.
4. Return structured JSON only.

${contextParts.length > 0 ? `Additional Citizen Context:\n${contextParts.join('\n')}\n\n` : ''}Citizen Complaint:
"""
${input.complaintText.trim()}
"""`;
}

/**
 * Extracts text content from Adaption Labs / OpenAI Responses API payloads
 * without assuming a single hardcoded property path.
 */
export function extractTextFromAdaptionResponse(payload: unknown): string | null {
  if (!payload) return null;
  if (typeof payload === 'string') return payload;

  if (typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;

    // 1. Direct output_text field (standard Responses API convenience property)
    if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
      return obj.output_text;
    }

    // 2. Responses API output array: output: [{ type: "message", content: [{ type: "output_text", text: "..." }] }]
    if (Array.isArray(obj.output)) {
      const collected: string[] = [];
      for (const item of obj.output) {
        if (!item || typeof item !== 'object') continue;
        const itemObj = item as Record<string, unknown>;
        if (typeof itemObj.text === 'string') {
          collected.push(itemObj.text);
        }
        if (typeof itemObj.output_text === 'string') {
          collected.push(itemObj.output_text);
        }
        if (Array.isArray(itemObj.content)) {
          for (const part of itemObj.content) {
            if (typeof part === 'string') {
              collected.push(part);
            } else if (part && typeof part === 'object') {
              const partObj = part as Record<string, unknown>;
              if (typeof partObj.text === 'string') {
                collected.push(partObj.text);
              } else if (
                partObj.text &&
                typeof partObj.text === 'object' &&
                typeof (partObj.text as Record<string, unknown>).value === 'string'
              ) {
                collected.push((partObj.text as Record<string, unknown>).value as string);
              } else if (typeof partObj.value === 'string') {
                collected.push(partObj.value);
              }
            }
          }
        }
      }
      if (collected.length > 0) {
        return collected.join('\n').trim();
      }
    }

    // 3. Chat completions fallback shape: choices[0].message.content or choices[0].text
    if (Array.isArray(obj.choices) && obj.choices.length > 0) {
      const first = obj.choices[0] as Record<string, unknown>;
      if (typeof first.text === 'string' && first.text.trim()) {
        return first.text;
      }
      if (first.message && typeof first.message === 'object') {
        const msg = first.message as Record<string, unknown>;
        if (typeof msg.content === 'string' && msg.content.trim()) {
          return msg.content;
        }
      }
    }

    // 4. Generic response/result/content fields
    for (const key of ['response', 'result', 'content', 'text', 'data']) {
      const val = obj[key];
      if (typeof val === 'string' && val.trim()) {
        return val;
      }
      if (val && typeof val === 'object') {
        const nested = extractTextFromAdaptionResponse(val);
        if (nested) return nested;
      }
    }
  }

  return null;
}

function normalizeCategory(raw: unknown): IssueCategory {
  if (typeof raw !== 'string') return 'OTHER';
  const upper = raw.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if ((ISSUE_CATEGORIES as readonly string[]).includes(upper)) {
    return upper as IssueCategory;
  }
  return 'OTHER';
}

function normalizeUrgency(raw: unknown): UrgencyLevel {
  if (typeof raw !== 'string') return 'MEDIUM';
  const upper = raw.trim().toUpperCase();
  if ((URGENCY_LEVELS as readonly string[]).includes(upper)) {
    return upper as UrgencyLevel;
  }
  return 'MEDIUM';
}

/**
 * Extracts and validates the JSON object from raw model text, enforcing verified department mapping.
 */
export function parseAndValidateAIJson(rawText: string, fallbackLocality?: string): AIAnalysisResult {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Model response did not contain a valid JSON object.');
  }

  const jsonSlice = cleaned.slice(start, end + 1);
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonSlice) as Record<string, unknown>;
  } catch (err) {
    throw new Error(`Invalid JSON returned by model: ${(err as Error).message}`);
  }

  const category = normalizeCategory(parsed.issue_category);
  const urgency = normalizeUrgency(parsed.urgency);
  const verifiedDepartment = resolveDepartmentForCategory(category);

  let location: string | null = null;
  if (typeof parsed.location === 'string' && parsed.location.trim().length > 0) {
    const lowerLoc = parsed.location.trim().toLowerCase();
    if (!['null', 'none', 'unknown', 'n/a', 'not specified', 'unspecified'].includes(lowerLoc)) {
      location = parsed.location.trim();
    }
  }
  if (!location && fallbackLocality && fallbackLocality.trim().length > 0) {
    location = fallbackLocality.trim();
  }

  const missingInfo = Array.isArray(parsed.missing_information)
    ? parsed.missing_information.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];

  if (!location && !missingInfo.includes('location')) {
    missingInfo.unshift('location');
  }

  const rawConfidence = typeof parsed.confidence === 'number' ? parsed.confidence : Number(parsed.confidence);
  const confidence = Number.isFinite(rawConfidence)
    ? Math.max(0, Math.min(1, Number(rawConfidence.toFixed(2))))
    : 0.75;

  const recommendedAction =
    typeof parsed.recommended_action === 'string' && parsed.recommended_action.trim().length > 0
      ? parsed.recommended_action.trim()
      : DEPARTMENT_MAPPING[category].defaultAction;

  const sentiment =
    typeof parsed.sentiment === 'string' && parsed.sentiment.trim().length > 0
      ? parsed.sentiment.trim().toUpperCase()
      : 'CONCERNED';

  const reasoning =
    typeof parsed.reasoning === 'string' && parsed.reasoning.trim().length > 0
      ? parsed.reasoning.trim()
      : null;

  return AIAnalysisSchema.parse({
    issue_category: category,
    location,
    responsible_department: verifiedDepartment,
    urgency,
    sentiment,
    recommended_action: recommendedAction,
    confidence,
    missing_information: missingInfo,
    reasoning,
  });
}
