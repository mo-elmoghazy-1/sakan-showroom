// Supabase Edge Function: create-order
// The ONLY way an order is written. Re-prices every line from the database, checks stock,
// validates input, rate-limits by IP, and never trusts totals sent by the browser.
// Deploy: supabase functions deploy create-order   (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const cors = { 'Access-Control-Allow-Origin': Deno.env.get('SITE_ORIGIN') ?? '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const clean = (s: unknown, max = 300) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, max);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await db.from('rate_hits').select('*', { count: 'exact', head: true }).eq('ip', ip).eq('bucket', 'order').gte('at', since);
  if ((count ?? 0) >= 8) return json({ error: 'rate_limited' }, 429);
  await db.from('rate_hits').insert({ ip, bucket: 'order' });

  let body: any; try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const c = body?.customer || {}; const fields: string[] = [];
  const phone = clean(c.phone, 20).replace(/[\s-]/g, '');
  if (clean(c.name).length < 3) fields.push('name');
  if (!/^(\+?20)?0?1[0125]\d{8}$/.test(phone)) fields.push('phone');
  if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) fields.push('email');
  if (clean(c.address).length < 8) fields.push('address');
  if (!clean(c.city)) fields.push('city');
  const lines = Array.isArray(body?.lines) ? body.lines.slice(0, 40) : [];
  if (!lines.length) fields.push('empty');

  const { data: settingsDoc } = await db.from('site_docs').select('value').eq('key', 'settings').single();
  const s = settingsDoc?.value;
  const payment = body?.payment;
  if (!['cod', 'bank'].includes(payment) || !s?.payments?.[payment]) fields.push('payment'); // online needs a gateway integration first

  const ids = [...new Set(lines.map((l: any) => String(l.productId)))];
  const { data: products } = await db.from('products').select('*').in('id', ids).eq('visible', true).eq('archived', false);
  const out: any[] = [];
  for (const l of lines) {
    const p = products?.find((x: any) => x.id === l.productId); const qty = Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1)));
    if (!p) { fields.push('product'); continue; }
    if (p.stock < qty && !p.leadTimeDays) { fields.push('stock'); continue; }
    const color = (p.colors || []).find((x: any) => x.id === l.colorId) || p.colors?.[0];
    const size = (p.sizes || []).find((x: any) => x.id === l.sizeId);
    const unit = p.price + (size?.priceDelta || 0);
    out.push({ productId: p.id, name: p.name, colorId: color?.id, colorName: color?.name?.en, sizeId: size?.id, sizeName: size?.name?.en, unitPrice: unit, qty, total: unit * qty });
  }
  if (fields.length) return json({ error: 'validation', fields: [...new Set(fields)] }, 422);

  const subtotal = out.reduce((a, l) => a + l.total, 0);
  const delivery = subtotal >= (s?.freeDeliveryOver ?? Infinity) ? 0 : (s?.deliveryFee ?? 0);
  const tax = s?.taxIncluded ? 0 : Math.round(subtotal * (s?.taxRate ?? 0));
  const customer = { name: clean(c.name, 80), phone, email: c.email ? clean(c.email, 120) : null, address: clean(c.address), city: clean(c.city, 60) };
  const { data: cust } = await db.from('customers').upsert({ phone, name: customer.name, email: customer.email, address: customer.address, city: customer.city }, { onConflict: 'phone' }).select('id').single();
  const now = new Date().toISOString();
  const { data: order, error } = await db.from('orders').insert({
    customer_id: cust?.id, customer, notes: body?.notes ? clean(body.notes, 600) : null, lines: out,
    subtotal, delivery, total: subtotal + delivery + tax, payment, payment_status: payment === 'bank' ? 'awaiting_transfer' : 'unpaid',
    history: [{ at: now, status: 'pending', text: 'Order placed' }],
  }).select('*').single();
  if (error) return json({ error: 'save_failed' }, 500);
  for (const l of out) await db.rpc('decrement_stock', { pid: l.productId, n: l.qty });
  return json({ id: order.id, number: order.number, createdAt: order.created_at, customer, notes: order.notes, lines: out, subtotal, delivery, total: order.total, payment, paymentStatus: order.payment_status, status: order.status, history: order.history, demo: false });
});
