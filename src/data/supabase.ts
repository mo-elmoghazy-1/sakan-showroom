import type { DataSource, NewOrderInput } from './source';
import type { Product, ShowroomConfig, Order, Customer, SiteContent, Settings, Category } from './types';
import { CATEGORIES } from './seed/catalog';

// SupabaseDataSource — production backend over Supabase's REST (PostgREST) and Auth APIs.
// No SDK, so it adds nothing to the bundle until configured.
//
// Security lives on the server, not here:
//  • public reads hit views that expose catalogue data only (RLS: anon can SELECT products/showroom/content)
//  • orders are created ONLY through the `create-order` Edge Function, which re-prices every line
//    from the database, checks stock and rate-limits; the browser never writes the orders table
//  • every admin write requires a signed-in user whose profile role is owner/staff (RLS + checks)
// Tables, policies and the function are in /supabase. Status: written to that contract, not yet run
// against a live project (no credentials were available) — test before go-live.

const env = (k: string) => (import.meta as any).env?.[k] as string | undefined;
export function supabaseConfigured() { return !!(env('VITE_SUPABASE_URL') && env('VITE_SUPABASE_ANON_KEY')); }

export function createSupabaseSource(): DataSource {
  const url = env('VITE_SUPABASE_URL')!.replace(/\/$/, '');
  const anon = env('VITE_SUPABASE_ANON_KEY')!;
  let token: string | null = (() => { try { return sessionStorage.getItem('sk-sb-token'); } catch { return null; } })();
  const headers = (auth = false): Record<string, string> => ({ apikey: anon, Authorization: `Bearer ${auth && token ? token : anon}`, 'Content-Type': 'application/json' });
  const rest = async <T,>(path: string, init: RequestInit = {}, auth = false): Promise<T> => {
    const r = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...headers(auth), Prefer: 'return=representation', ...(init.headers || {}) } });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    return r.status === 204 ? (undefined as T) : r.json();
  };
  const fn = async <T,>(name: string, body: unknown): Promise<T> => {
    const r = await fetch(`${url}/functions/v1/${name}`, { method: 'POST', headers: headers(true), body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'request failed'), { fields: j.fields });
    return j as T;
  };
  const doc = async <T,>(key: string): Promise<T> => (await rest<{ value: T }[]>(`site_docs?key=eq.${key}&select=value`))[0]?.value;
  const putDoc = (key: string, value: unknown) => rest(`site_docs?on_conflict=key`, { method: 'POST', body: JSON.stringify({ key, value }), headers: { Prefer: 'resolution=merge-duplicates' } }, true);

  return {
    kind: 'supabase',
    listProducts: (o = {}) => rest<Product[]>(`products_public?select=*${o.includeHidden ? '' : '&visible=eq.true'}&archived=is.false`),
    listCategories: async () => { try { return await rest<Category[]>('categories?select=*&order=order.asc'); } catch { return CATEGORIES; } },
    getShowroom: () => doc<ShowroomConfig>('showroom'),
    getContent: () => doc<SiteContent>('content'),
    getSettings: () => doc<Settings>('settings'),
    createOrder: (input: NewOrderInput) => fn<Order>('create-order', input),
    findOrders: (phone: string, number?: string) => fn<Order[]>('find-orders', { phone, number }),
    admin: {
      signIn: async (email, password) => {
        const r = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: headers(), body: JSON.stringify({ email, password }) });
        const j = await r.json(); if (!r.ok) return { ok: false, error: j.error_description || 'invalid' };
        token = j.access_token; try { sessionStorage.setItem('sk-sb-token', token!); } catch { /* */ }
        return { ok: true };
      },
      signOut: async () => { token = null; try { sessionStorage.removeItem('sk-sb-token'); } catch { /* */ } },
      session: async () => {
        if (!token) return null;
        try { const me = await rest<{ email: string; role: 'owner' | 'staff' }[]>('my_profile?select=email,role', {}, true); return me[0] || null; } catch { return null; }
      },
      saveProduct: async (p) => (await rest<Product[]>('products?on_conflict=id', { method: 'POST', body: JSON.stringify(p), headers: { Prefer: 'resolution=merge-duplicates,return=representation' } }, true))[0],
      deleteProduct: async (id) => { await rest(`products?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ archived: true }) }, true); },
      listOrders: () => rest<Order[]>('orders?select=*&order=created_at.desc', {}, true),
      updateOrder: (id, patch, note) => fn<Order>('update-order', { id, patch, note }),
      listCustomers: () => rest<Customer[]>('customers?select=*&order=created_at.desc', {}, true),
      saveCustomer: async (c) => { await rest(`customers?id=eq.${c.id}`, { method: 'PATCH', body: JSON.stringify({ notes: c.notes }) }, true); },
      saveShowroom: async (cfg: ShowroomConfig) => { await putDoc('showroom', cfg); },
      saveContent: async (c: SiteContent) => { await putDoc('content', c); },
      saveSettings: async (s: Settings) => { await putDoc('settings', s); },
      uploadImage: async (file: File) => {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 12 * 1024 * 1024) throw new Error('type');
        const path = `products/${Date.now()}-${file.name.replace(/[^\w.-]/g, '')}`;
        const r = await fetch(`${url}/storage/v1/object/product-images/${path}`, { method: 'POST', headers: { apikey: anon, Authorization: `Bearer ${token}`, 'Content-Type': file.type }, body: file });
        if (!r.ok) throw new Error('upload');
        return `${url}/storage/v1/object/public/product-images/${path}`;
      },
      resetDemo: async () => { throw new Error('not available in production'); },
    },
  };
}
