import { describe, expect, it } from 'vitest';
import {
  buildCivicAnalysisPrompt,
  extractTextFromAdaptionResponse,
  parseAndValidateAIJson,
} from '../shared/aiParser';
import { findLocalityCoordinates, resolveDepartmentForCategory } from '../shared/civic';

describe('Adaption Labs response extraction & validation', () => {
  it('extracts text from Responses API output_text property', () => {
    const payload = { output_text: '{"issue_category":"POTHOLE"}' };
    expect(extractTextFromAdaptionResponse(payload)).toBe('{"issue_category":"POTHOLE"}');
  });

  it('extracts text from Responses API output[].content[].text array', () => {
    const payload = {
      output: [
        {
          type: 'message',
          content: [{ type: 'output_text', text: '{"issue_category":"WATERLOGGING"}' }],
        },
      ],
    };
    expect(extractTextFromAdaptionResponse(payload)).toBe('{"issue_category":"WATERLOGGING"}');
  });

  it('extracts text from chat-completions fallback shape', () => {
    const payload = {
      choices: [{ message: { content: '{"issue_category":"STREETLIGHT"}' } }],
    };
    expect(extractTextFromAdaptionResponse(payload)).toBe('{"issue_category":"STREETLIGHT"}');
  });

  it('parses fenced JSON, enforces verified department mapping, and preserves null location', () => {
    const raw = `\`\`\`json
    {
      "issue_category": "GARBAGE_COLLECTION",
      "location": null,
      "responsible_department": "Some Hallucinated Dept",
      "urgency": "MEDIUM",
      "sentiment": "FRUSTRATED",
      "recommended_action": "Clear bins",
      "confidence": 0.89,
      "missing_information": []
    }
    \`\`\``;

    const result = parseAndValidateAIJson(raw);
    expect(result.issue_category).toBe('GARBAGE_COLLECTION');
    expect(result.location).toBeNull();
    expect(result.responsible_department).toBe(resolveDepartmentForCategory('GARBAGE_COLLECTION'));
    expect(result.missing_information).toContain('location');
  });

  it('throws on non-JSON responses', () => {
    expect(() => parseAndValidateAIJson('Sorry, I cannot help with that.')).toThrow();
  });

  it('builds prompt with Tamil/English/Tanglish and no-hallucination instructions', () => {
    const prompt = buildCivicAnalysisPrompt({
      complaintText: 'Anna Nagar la road full ah potholes irukku.',
      language: 'Tanglish',
    });
    expect(prompt).toContain('Chennai Civic Intelligence');
    expect(prompt).toContain('Never invent missing locations');
    expect(prompt).toContain('Anna Nagar la road full ah potholes irukku.');
  });

  it('resolves illustrative Chennai locality coordinates accurately', () => {
    const loc = findLocalityCoordinates('Near T Nagar Pondy Bazaar');
    expect(loc?.name).toBe('T. Nagar');
    expect(loc?.lat).toBeCloseTo(13.0418, 3);
  });
});
