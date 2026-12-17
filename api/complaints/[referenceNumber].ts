import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { COMPLAINT_STATUSES, ISSUE_CATEGORIES, URGENCY_LEVELS, resolveDepartmentForCategory } from '../_lib/civic.js';
import { getSupabaseServerClient } from '../_lib/supabase.js';

const AdminPatchSchema = z.object({
  issue_category: z.enum(ISSUE_CATEGORIES).optional(),
  location: z.string().nullable().optional(),
  department: z.string().min(1).optional(),
  urgency: z.enum(URGENCY_LEVELS).optional(),
  status: z.enum(COMPLAINT_STATUSES).optional(),
  notes: z.string().trim().max(1000).optional(),
  updated_by: z.string().trim().max(100).optional(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const referenceNumber = req.query.referenceNumber;
  if (typeof referenceNumber !== 'string' || !referenceNumber.trim()) {
    return res.status(400).json({ error: 'Missing complaint reference number.' });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return res.status(200).json({
      storageMode: 'client-demo',
      complaint: null,
      message: 'Supabase not configured; lookup/updates handled in client session storage.',
    });
  }

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('complaints')
      .select('*, complaint_images(*), complaint_updates(*)')
      .ilike('reference_number', referenceNumber.trim())
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    if (!data) {
      return res.status(404).json({ error: 'Complaint not found.', storageMode: 'supabase' });
    }

    return res.status(200).json({
      storageMode: 'supabase',
      complaint: {
        ...data,
        confidence: Number(data.confidence),
        coordinate_source: data.latitude && data.longitude ? 'gps' : 'none',
        images: data.complaint_images || [],
        updates: data.complaint_updates || [],
      },
    });
  }

  if (req.method === 'PATCH') {
    const parsed = AdminPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    }

    const { data: existing, error: fetchError } = await supabase
      .from('complaints')
      .select('*')
      .ilike('reference_number', referenceNumber.trim())
      .maybeSingle();

    if (fetchError || !existing) {
      return res.status(404).json({ error: 'Complaint not found in database.' });
    }

    const patch = parsed.data;
    const nextCategory = patch.issue_category ?? existing.issue_category;
    const nextDepartment =
      patch.department ??
      (patch.issue_category ? resolveDepartmentForCategory(patch.issue_category) : existing.department);

    const { error: updateError } = await supabase
      .from('complaints')
      .update({
        issue_category: nextCategory,
        location: patch.location !== undefined ? patch.location : existing.location,
        department: nextDepartment,
        urgency: patch.urgency ?? existing.urgency,
        status: patch.status ?? existing.status,
      })
      .eq('id', existing.id);

    if (updateError) {
      return res.status(500).json({ error: updateError.message });
    }

    if (patch.notes || (patch.status && patch.status !== existing.status)) {
      await supabase.from('complaint_updates').insert({
        complaint_id: existing.id,
        status: patch.status ?? existing.status,
        notes: patch.notes || `Administrative status updated to ${patch.status}.`,
        updated_by: patch.updated_by || 'Prototype Admin',
      });
    }

    const { data: updated } = await supabase
      .from('complaints')
      .select('*, complaint_images(*), complaint_updates(*)')
      .eq('id', existing.id)
      .single();

    return res.status(200).json({
      storageMode: 'supabase',
      complaint: {
        ...(updated || existing),
        confidence: Number((updated || existing).confidence),
        coordinate_source: (updated || existing).latitude && (updated || existing).longitude ? 'gps' : 'none',
        images: updated?.complaint_images || [],
        updates: updated?.complaint_updates || [],
      },
    });
  }

  return res.status(405).json({ error: 'Method not allowed.' });
}
