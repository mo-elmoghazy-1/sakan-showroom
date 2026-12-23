// Supabase Edge Function: update-order — staff change status / payment status / notes, with history.
// Checks the caller's JWT and staff role on the server before touching the order.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
const cors = { 'Access-Control-Allow-Origin': Deno.env.get('SITE_ORIGIN') ?? '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' };
const STATUS = ['pending', 'confirmed', 'in_production', 'out_for_delivery', 'delivered', 'cancelled'];
const PAY = ['unpaid', 'awaiting_transfer', 'paid', 'refunded'];
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const { data: u } = await admin.auth.getUser(jwt);
  if (!u?.user) return new Response('{"error":"auth"}', { status: 401, headers: cors });
  const { data: prof } = await admin.from('profiles').select('role, email').eq('id', u.user.id).single();
  if (!prof || !['owner', 'staff'].includes(prof.role)) return new Response('{"error":"forbidden"}', { status: 403, headers: cors });
  const { id, patch = {}, note } = await req.json().catch(() => ({}));
  const { data: o } = await admin.from('orders').select('*').eq('id', id).single();
  if (!o) return new Response('{"error":"not_found"}', { status: 404, headers: cors });
  const now = new Date().toISOString(); const history = [...(o.history || [])]; const upd: Record<string, unknown> = {};
  if (patch.status && STATUS.includes(patch.status) && patch.status !== o.status) { upd.status = patch.status; history.push({ at: now, status: patch.status, by: prof.email }); }
  if (patch.paymentStatus && PAY.includes(patch.paymentStatus) && patch.paymentStatus !== o.payment_status) { upd.payment_status = patch.paymentStatus; history.push({ at: now, status: 'payment', text: patch.paymentStatus, by: prof.email }); }
  if (typeof patch.internalNotes === 'string') upd.internal_notes = patch.internalNotes.slice(0, 2000);
  if (note) history.push({ at: now, status: 'note', text: String(note).replace(/[<>]/g, '').slice(0, 600), by: prof.email });
  upd.history = history;
  const { data } = await admin.from('orders').update(upd).eq('id', id).select('*').single();
  return new Response(JSON.stringify({ ...data, createdAt: data.created_at, paymentStatus: data.payment_status, internalNotes: data.internal_notes }), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
