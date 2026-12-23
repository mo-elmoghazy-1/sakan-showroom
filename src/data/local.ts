import type { DataSource, NewOrderInput } from './source';
import type { Product, ShowroomConfig, Order, Customer, SiteContent, Settings, OrderLine } from './types';
import { PRODUCTS, CATEGORIES } from './seed/catalog';
import { SHOWROOM } from './seed/showroom';
import { CONTENT, SETTINGS } from './seed/site';
import { idbPut } from '../lib/idb';

// LocalDataSource — DEMO MODE.
// Everything is kept in this browser (localStorage + IndexedDB for images). It behaves like the
// real backend (validation, price recalculation, stock, order numbers) so the whole flow can be
// shown and tested, but nothing leaves the device and the admin login is a demo gate, not security.
// Switch to SupabaseDataSource for production (supabase/README.md).

const KEY = 'sk-db-v3';
interface DB { products: Product[]; orders: Order[]; customers: Customer[]; showroom: ShowroomConfig; content: SiteContent; settings: Settings; seq: number; }

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function fresh(): DB { return { products: clone(PRODUCTS), orders: [], customers: [], showroom: clone(SHOWROOM), content: clone(CONTENT), settings: clone(SETTINGS), seq: 24080 }; }

let mem: DB | null = null;
function load(): DB {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const db = JSON.parse(raw) as DB;
      // upgrade path: new seed fields appear without wiping saved edits
      db.showroom = (db.showroom as ShowroomConfig | undefined)?.kind === 'photo' ? db.showroom : clone(SHOWROOM);
      db.settings = { ...clone(SETTINGS), ...db.settings };
      db.content = { ...clone(CONTENT), ...db.content };
      mem = db; return db;
    }
  } catch { /* storage unavailable: keep in memory */ }
  mem = fresh(); return mem;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* quota or private mode */ } }

export const DEMO_ADMIN = { email: 'demo@showroom.local', password: 'showroom' };
const SESSION_KEY = 'sk-admin-session';

const wait = (ms = 120) => new Promise(r => setTimeout(r, ms));

function sanitize(s: string, max = 300) { return String(s ?? '').replace(/[<>]/g, '').trim().slice(0, max); }

export class LocalDataSource implements DataSource {
  readonly kind = 'local' as const;

  async listProducts(opts: { includeHidden?: boolean } = {}) {
    const db = load();
    return clone(db.products.filter(p => !p.archived && (opts.includeHidden || p.visible)));
  }
  async listCategories() { return clone(CATEGORIES); }
  async getShowroom() { return clone(load().showroom); }
  async getContent() { return clone(load().content); }
  async getSettings() { return clone(load().settings); }

  // Mirrors the server function: prices, stock and totals are recalculated from the catalogue,
  // never taken from the browser's cart.
  async createOrder(input: NewOrderInput): Promise<Order> {
    await wait(500);
    const db = load(); const s = db.settings;
    const c = input.customer;
    const errors: string[] = [];
    if (sanitize(c.name).length < 3) errors.push('name');
    if (!/^(\+?20)?0?1[0125]\d{8}$/.test(c.phone.replace(/[\s-]/g, ''))) errors.push('phone');
    if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) errors.push('email');
    if (sanitize(c.address).length < 8) errors.push('address');
    if (!sanitize(c.city)) errors.push('city');
    if (!input.lines.length) errors.push('empty');
    if (!s.payments[input.payment]) errors.push('payment');
    if (input.payment === 'online') errors.push('payment'); // no gateway configured in demo
    const lines: OrderLine[] = [];
    for (const l of input.lines) {
      const p = db.products.find(x => x.id === l.productId && x.visible && !x.archived);
      const qty = Math.max(1, Math.min(20, Math.floor(l.qty)));
      if (!p) { errors.push('product'); continue; }
      if (p.stock < qty && !p.leadTimeDays) { errors.push('stock'); continue; }
      const col = p.colors.find(x => x.id === l.colorId) || p.colors[0];
      const size = p.sizes?.find(x => x.id === l.sizeId);
      const unit = p.price + (size?.priceDelta || 0);
      lines.push({ productId: p.id, name: p.name, colorId: col?.id, colorName: col?.name.en, sizeId: size?.id, sizeName: size?.name.en, unitPrice: unit, qty, total: unit * qty });
    }
    if (errors.length) throw Object.assign(new Error('validation'), { fields: [...new Set(errors)] });
    const subtotal = lines.reduce((a, l) => a + l.total, 0);
    const delivery = subtotal >= s.freeDeliveryOver ? 0 : s.deliveryFee;
    const tax = s.taxIncluded ? 0 : Math.round(subtotal * s.taxRate);
    db.seq += 1 + Math.floor(Math.random() * 7);
    const now = new Date().toISOString();
    const order: Order = {
      id: crypto.randomUUID?.() || String(Date.now()), number: `SK-${db.seq}`, createdAt: now,
      customer: { name: sanitize(c.name, 80), phone: sanitize(c.phone, 20), email: c.email ? sanitize(c.email, 120) : undefined, address: sanitize(c.address), city: sanitize(c.city, 60) },
      notes: input.notes ? sanitize(input.notes, 600) : undefined,
      lines, subtotal, delivery, total: subtotal + delivery + tax,
      payment: input.payment, paymentStatus: input.payment === 'bank' ? 'awaiting_transfer' : 'unpaid',
      status: 'pending', history: [{ at: now, status: 'pending', text: 'Order placed' }], demo: true,
    };
    for (const l of lines) { const p = db.products.find(x => x.id === l.productId)!; p.stock = Math.max(0, p.stock - l.qty); }
    db.orders.unshift(order);
    let cust = db.customers.find(x => x.phone === order.customer.phone);
    if (!cust) { cust = { id: crypto.randomUUID?.() || String(Date.now()), ...order.customer, createdAt: now, orders: [] }; db.customers.unshift(cust); }
    cust.orders.unshift(order.id); Object.assign(cust, { name: order.customer.name, address: order.customer.address, city: order.customer.city, email: order.customer.email || cust.email });
    save();
    return clone(order);
  }
  async findOrders(phone: string, number?: string) {
    await wait(250);
    const p = phone.replace(/[\s-]/g, '');
    return clone(load().orders.filter(o => o.customer.phone.replace(/[\s-]/g, '') === p && (!number || o.number.toLowerCase() === number.trim().toLowerCase())));
  }

  admin = {
    signIn: async (email: string, password: string) => {
      await wait(400);
      if (email.trim().toLowerCase() === DEMO_ADMIN.email && password === DEMO_ADMIN.password) {
        try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: DEMO_ADMIN.email, role: 'owner' })); } catch { /* */ }
        return { ok: true };
      }
      return { ok: false, error: 'invalid' };
    },
    signOut: async () => { try { sessionStorage.removeItem(SESSION_KEY); } catch { /* */ } },
    session: async () => { try { const s = sessionStorage.getItem(SESSION_KEY); return s ? JSON.parse(s) : null; } catch { return null; } },
    saveProduct: async (p: Product) => {
      const db = load(); const i = db.products.findIndex(x => x.id === p.id);
      const clean = { ...p, name: sanitize(p.name, 120), slug: sanitize(p.slug, 120).toLowerCase().replace(/[^a-z0-9-]+/g, '-'), price: Math.max(0, Math.round(p.price)), stock: Math.max(0, Math.round(p.stock)) };
      if (i >= 0) db.products[i] = clean; else db.products.unshift(clean);
      save(); return clone(clean);
    },
    deleteProduct: async (id: string) => { const db = load(); const p = db.products.find(x => x.id === id); if (p) p.archived = true; save(); },
    listOrders: async () => clone(load().orders),
    updateOrder: async (id: string, patch: Partial<Pick<Order, 'status' | 'paymentStatus' | 'internalNotes'>>, note?: string) => {
      const db = load(); const o = db.orders.find(x => x.id === id); if (!o) throw new Error('not found');
      const now = new Date().toISOString();
      if (patch.status && patch.status !== o.status) o.history.push({ at: now, status: patch.status, by: 'admin' });
      if (patch.paymentStatus && patch.paymentStatus !== o.paymentStatus) o.history.push({ at: now, status: 'payment', text: patch.paymentStatus, by: 'admin' });
      if (note) o.history.push({ at: now, status: 'note', text: sanitize(note, 600), by: 'admin' });
      Object.assign(o, patch); save(); return clone(o);
    },
    listCustomers: async () => clone(load().customers),
    saveCustomer: async (c: Customer) => { const db = load(); const i = db.customers.findIndex(x => x.id === c.id); if (i >= 0) db.customers[i] = c; save(); },
    saveShowroom: async (cfg: ShowroomConfig) => { const db = load(); db.showroom = { ...clone(cfg), version: (db.showroom.version || 1) + 1, publishedAt: new Date().toISOString() }; save(); },
    saveContent: async (c: SiteContent) => { load().content = clone(c); save(); },
    saveSettings: async (s: Settings) => { load().settings = clone(s); save(); },
    uploadImage: async (file: File) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('type');
      if (file.size > 12 * 1024 * 1024) throw new Error('size');
      const url = await resizeImage(file, 1600);
      const key = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await idbPut(key, url);
      return `idb:${key}`;
    },
    resetDemo: async () => { mem = fresh(); save(); },
  };
}

async function resizeImage(file: File, max: number): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', 0.86);
}
