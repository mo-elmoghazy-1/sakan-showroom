// Supabase Edge Function: find-orders — a customer looks up their orders by phone (+ optional number).
// Returns only non-sensitive order fields; rate-limited.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
const cors = { 'Access-Control-Allow-Origin': Deno.env.get('SITE_ORIGIN') ?? '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const { count } = await db.from('rate_hits').select('*', { count: 'exact', head: true }).eq('ip', ip).eq('bucket', 'find').gte('at', new Date(Date.now() - 600000).toISOString());
  if ((count ?? 0) >= 20) return new Response(JSON.stringify({ error: 'rate_limited' }), { status: 429, headers: cors });
  await db.from('rate_hits').insert({ ip, bucket: 'find' });
  const { phone, number } = await req.json().catch(() => ({}));
  const p = String(phone || '').replace(/[\s-]/g, '');
  if (!/^(\+?20)?0?1[0125]\d{8}$/.test(p)) return new Response('[]', { headers: { ...cors, 'Content-Type': 'application/json' } });
  let q = db.from('orders').select('id, number, created_at, status, total, lines').eq('customer->>phone', p).order('created_at', { ascending: false }).limit(20);
  if (number) q = q.eq('number', String(number).trim().toUpperCase());
  const { data } = await q;
  return new Response(JSON.stringify((data || []).map(o => ({ id: o.id, number: o.number, createdAt: o.created_at, status: o.status, total: o.total, lines: o.lines, customer: { phone: p } }))), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
