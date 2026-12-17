import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import {
  COMPLAINT_STATUSES,
  ComplaintRecord,
  ISSUE_CATEGORIES,
  URGENCY_LEVELS,
  resolveDepartmentForCategory,
} from './_lib/civic.js';
import { getSupabaseServerClient } from './_lib/supabase.js';

const CreateComplaintSchema = z.object({
  complaint_text: z.string().trim().min(5).max(2500),
  language: z.string().default('Tanglish'),
  issue_category: z.enum(ISSUE_CATEGORIES),
  location: z.string().nullable(),
  street_name: z.string().nullable().optional(),
  landmark: z.string().nullable().optional(),
  department: z.string().optional(),
  urgency: z.enum(URGENCY_LEVELS),
  sentiment: z.string().default('CONCERNED'),
  recommended_action: z.string().min(1),
  confidence: z.number().min(0).max(1),
  model_reasoning: z.string().nullable().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  contact_name: z.string().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
  ai_source: z.enum(['adaption-labs', 'manual-edited', 'offline-preview']).default('adaption-labs'),
  images: z
    .array(
      z.object({
        image_url: z.string().min(1),
        file_name: z.string().optional(),
      })
    )
    .max(3)
    .optional(),
});

function generateReferenceNumber(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(100000 + Math.random() * 900000);
  return `CCI-${year}-${suffix}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabase = getSupabaseServerClient();

  if (req.method === 'GET') {
    if (!supabase) {
      return res.status(200).json({
        storageMode: 'client-demo',
        complaints: [],
        message: 'Supabase not configured; client uses local session storage + demo dataset.',
      });
    }

    const { status, urgency, category, search } = req.query;

    let query = supabase
      .from('complaints')
      .select('*, complaint_images(*), complaint_updates(*)')
      .order('created_at', { ascending: false })
      .limit(200);

    if (typeof status === 'string' && (COMPLAINT_STATUSES as readonly string[]).includes(status)) {
      query = query.eq('status', status);
    }
    if (typeof urgency === 'string' && (URGENCY_LEVELS as readonly string[]).includes(urgency)) {
      query = query.eq('urgency', urgency);
    }
    if (typeof category === 'string' && (ISSUE_CATEGORIES as readonly string[]).includes(category)) {
      query = query.eq('issue_category', category);
    }
    if (typeof search === 'string' && search.trim()) {
      query = query.or(
        `reference_number.ilike.%${search.trim()}%,complaint_text.ilike.%${search.trim()}%,location.ilike.%${search.trim()}%`
      );
    }

    const { data, error } = await query;
    if (error) {
      return res.status(500).json({ error: error.message, code: 'DB_QUERY_ERROR' });
    }

    const mapped: ComplaintRecord[] = (data || []).map((row) => ({
      id: row.id,
      reference_number: row.reference_number,
      complaint_text: row.complaint_text,
      language: row.language,
      issue_category: row.issue_category,
      location: row.location,
      street_name: row.street_name,
      landmark: row.landmark,
      department: row.department,
      urgency: row.urgency,
      sentiment: row.sentiment,
      recommended_action: row.recommended_action,
      confidence: Number(row.confidence),
      model_reasoning: row.model_reasoning,
      status: row.status,
      latitude: row.latitude,
      longitude: row.longitude,
      coordinate_source: row.latitude && row.longitude ? 'gps' : 'none',
      contact_name: row.contact_name,
      contact_phone: row.contact_phone,
      is_demo: Boolean(row.is_demo),
      ai_source: row.ai_source || 'adaption-labs',
      images: row.complaint_images || [],
      updates: (row.complaint_updates || []).sort(
        (a: { created_at: string }, b: { created_at: string }) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    return res.status(200).json({
      storageMode: 'supabase',
      complaints: mapped,
    });
  }

  if (req.method === 'POST') {
    const parsed = CreateComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid complaint payload.',
        code: 'VALIDATION_ERROR',
      });
    }

    const payload = parsed.data;
    const referenceNumber = generateReferenceNumber();
    const department = payload.department || resolveDepartmentForCategory(payload.issue_category);
    const now = new Date().toISOString();

    if (!supabase) {
      // Return a cleanly constructed record so frontend can store in session/localStorage in demo mode
      const clientRecord: ComplaintRecord = {
        id: crypto.randomUUID(),
        reference_number: referenceNumber,
        complaint_text: payload.complaint_text,
        language: payload.language,
        issue_category: payload.issue_category,
        location: payload.location,
        street_name: payload.street_name ?? null,
        landmark: payload.landmark ?? null,
        department,
        urgency: payload.urgency,
        sentiment: payload.sentiment,
        recommended_action: payload.recommended_action,
        confidence: payload.confidence,
        model_reasoning: payload.model_reasoning ?? null,
        status: 'REVIEW_PENDING',
        latitude: payload.latitude ?? null,
        longitude: payload.longitude ?? null,
        coordinate_source: payload.latitude && payload.longitude ? 'gps' : 'none',
        contact_name: payload.contact_name ?? null,
        contact_phone: payload.contact_phone ?? null,
        is_demo: false,
        ai_source: payload.ai_source,
        images: (payload.images || []).map((img) => ({
          id: crypto.randomUUID(),
          image_url: img.image_url,
          file_name: img.file_name,
        })),
        updates: [
          {
            id: crypto.randomUUID(),
            status: 'SUBMITTED',
            notes: 'Complaint submitted on Chennai Civic Intelligence portal.',
            updated_by: 'Citizen Portal',
            created_at: now,
          },
          {
            id: crypto.randomUUID(),
            status: 'AI_ANALYZED',
            notes: `AI extracted category (${payload.issue_category}) and recommended ${department}.`,
            updated_by: 'Adaption Labs AI',
            created_at: now,
          },
          {
            id: crypto.randomUUID(),
            status: 'REVIEW_PENDING',
            notes: 'Citizen verified metadata. Pending administrative review (portal record only; not yet officially filed with GCC).',
            updated_by: 'Portal Triage Queue',
            created_at: now,
          },
        ],
        created_at: now,
        updated_at: now,
      };

      return res.status(201).json({
        storageMode: 'client-demo',
        complaint: clientRecord,
      });
    }

    const { data: inserted, error: insertError } = await supabase
      .from('complaints')
      .insert({
        reference_number: referenceNumber,
        complaint_text: payload.complaint_text,
        language: payload.language,
        issue_category: payload.issue_category,
        location: payload.location,
        street_name: payload.street_name ?? null,
        landmark: payload.landmark ?? null,
        department,
        urgency: payload.urgency,
        sentiment: payload.sentiment,
        recommended_action: payload.recommended_action,
        confidence: payload.confidence,
        model_reasoning: payload.model_reasoning ?? null,
        status: 'REVIEW_PENDING',
        latitude: payload.latitude ?? null,
        longitude: payload.longitude ?? null,
        contact_name: payload.contact_name ?? null,
        contact_phone: payload.contact_phone ?? null,
        is_demo: false,
        ai_source: payload.ai_source,
      })
      .select()
      .single();

    if (insertError || !inserted) {
      return res.status(500).json({
        error: insertError?.message || 'Failed to persist complaint.',
        code: 'DB_INSERT_ERROR',
      });
    }

    const imageRows = (payload.images || []).map((img) => ({
      complaint_id: inserted.id,
      image_url: img.image_url,
      file_name: img.file_name || 'evidence.jpg',
    }));

    if (imageRows.length > 0) {
      await supabase.from('complaint_images').insert(imageRows);
    }

    const updateRows = [
      {
        complaint_id: inserted.id,
        status: 'SUBMITTED',
        notes: 'Complaint submitted on Chennai Civic Intelligence portal.',
        updated_by: 'Citizen Portal',
      },
      {
        complaint_id: inserted.id,
        status: 'AI_ANALYZED',
        notes: `AI extracted category (${payload.issue_category}) and recommended ${department}.`,
        updated_by: 'Adaption Labs AI',
      },
      {
        complaint_id: inserted.id,
        status: 'REVIEW_PENDING',
        notes: 'Citizen verified metadata. Pending administrative review (portal record only).',
        updated_by: 'Portal Triage Queue',
      },
    ];

    await supabase.from('complaint_updates').insert(updateRows);

    const { data: fullRecord } = await supabase
      .from('complaints')
      .select('*, complaint_images(*), complaint_updates(*)')
      .eq('id', inserted.id)
      .single();

    return res.status(201).json({
      storageMode: 'supabase',
      complaint: {
        ...(fullRecord || inserted),
        confidence: Number(inserted.confidence),
        coordinate_source: inserted.latitude && inserted.longitude ? 'gps' : 'none',
        images: fullRecord?.complaint_images || [],
        updates: fullRecord?.complaint_updates || [],
      },
    });
  }

  return res.status(405).json({ error: 'Method not allowed.' });
}
