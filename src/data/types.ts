// Shared data model. Every screen, the photo showroom and the admin read these shapes,
// whatever data source is behind them (local demo store or Supabase).

export type Lang = 'ar' | 'en';
export type L10n = { ar: string; en: string };

export interface ColorOption {
  id: string;            // stable id, e.g. "sand"
  name: L10n;
  swatch: string;        // CSS colour for the swatch
  images?: string[];     // image ids/paths specific to this colour (first = hero)
}

export interface SizeOption { id: string; name: L10n; priceDelta?: number; dims?: string }

export interface Product {
  id: string;
  slug: string;
  name: string;                 // product names stay in Latin script (brand convention)
  category: string;             // category slug
  price: number;                // EGP, whole pounds
  compareAt?: number | null;    // only when the business sets a real discount
  currency: 'EGP';
  description: L10n;
  short: L10n;
  materials: L10n[];
  dimensions: { w: number; d: number; h: number; unit: 'cm' };
  colors: ColorOption[];
  sizes?: SizeOption[];
  stock: number;                // units available, 0 = made to order / out of stock
  leadTimeDays?: number;
  images: string[];             // gallery images (paths), first = hero
  tags?: string[];
  sample: boolean;              // true = demonstration product, not real inventory
  visible: boolean;
  archived?: boolean;
  createdAt: string;
}

export interface Category { slug: string; name: L10n; blurb: L10n; order: number }

// ---------- Showroom: real room photographs with product hotspots, all data ----------

export interface RoomDef {
  id: string;
  name: L10n;
  mood: L10n;                         // one line shown when the room opens
  order: number;
}

// Points are percentages of the photo (0–100), so they stay on the piece at any screen size.
export interface Hotspot { id: string; productId: string; x: number; y: number }
export interface SceneLink { id: string; to: string; x: number; y: number }   // to = scene id

export interface Scene {
  id: string;
  room: string;
  image: string;                      // photo path or idb: upload id
  credit?: string;                    // photo source / licence line (sample photos)
  focus?: { x: number; y: number };   // where narrow screens centre the photo (percent)
  hotspots: Hotspot[];
  links: SceneLink[];
}

export interface ShowroomConfig {
  kind: 'photo';
  version: number;
  startScene: string;
  rooms: RoomDef[];
  scenes: Scene[];
  publishedAt?: string;
}

// ---------- Commerce ----------

export interface CartLine {
  key: string;            // productId|colorId|sizeId
  productId: string;
  colorId?: string;
  sizeId?: string;
  qty: number;
}

export type PaymentMethod = 'cod' | 'bank' | 'online';
export type OrderStatus = 'pending' | 'confirmed' | 'in_production' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'awaiting_transfer' | 'paid' | 'refunded';

export interface OrderLine {
  productId: string; name: string; colorId?: string; colorName?: string;
  sizeId?: string; sizeName?: string; unitPrice: number; qty: number; total: number;
}

export interface Order {
  id: string;
  number: string;              // human order number, e.g. SK-24081
  createdAt: string;
  customer: { name: string; phone: string; email?: string; address: string; city: string };
  notes?: string;
  lines: OrderLine[];
  subtotal: number;
  delivery: number;
  total: number;
  payment: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  history: { at: string; status: OrderStatus | 'note' | 'payment'; text?: string; by?: string }[];
  internalNotes?: string;
  demo: boolean;               // true when saved by the local demo store
}

export interface Customer {
  id: string; name: string; phone: string; email?: string; city?: string; address?: string;
  notes?: string; createdAt: string; orders: string[];
}

export interface SiteContent {
  heroTitle: L10n;
  heroText: L10n;
  banner: { on: boolean; text: L10n };
  story: L10n;
  featured: string[];          // product ids
  testimonials: { name: string; text: L10n }[]; // empty until the business supplies real ones
}

export interface Settings {
  brandName: string;
  brandNameAr: string;
  logoText: string;
  logoImage?: string;          // data URL when uploaded in admin
  currency: 'EGP';
  phone: string; whatsapp: string; email: string; address: L10n;
  deliveryFee: number; freeDeliveryOver: number; deliveryNote: L10n;
  taxRate: number;             // 0.14 = 14%, applied only when taxIncluded is false
  taxIncluded: boolean;
  payments: { cod: boolean; bank: boolean; online: boolean; bankDetails: string; onlineProvider?: string };
  social: { instagram?: string; facebook?: string; tiktok?: string };
  seo: { title: string; description: string };
  warranty: L10n;
}
