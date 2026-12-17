import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ADAPTION_MODEL_ID } from './_lib/aiParser.js';
import { isSupabaseConfigured } from './_lib/supabase.js';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  return res.status(200).json({
    ok: true,
    service: 'Chennai Civic Intelligence API',
    aiConfigured: Boolean(process.env.ADAPTION_API_KEY),
    aiModel: ADAPTION_MODEL_ID,
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
