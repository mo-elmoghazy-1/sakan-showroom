import type { Product, ShowroomConfig, Order, Customer, SiteContent, Settings, Category } from './types';

// One interface for every backend. The site ships with LocalDataSource (browser storage,
// demo mode). SupabaseDataSource implements the same contract for production — see
// supabase/README.md for the tables, RLS policies and the create-order function.

export interface NewOrderInput {
  customer: Order['customer'];
  notes?: string;
  lines: { productId: string; colorId?: string; sizeId?: string; qty: number }[];
  payment: Order['payment'];
}

export interface DataSource {
  readonly kind: 'local' | 'supabase';
  // public catalogue
  listProducts(opts?: { includeHidden?: boolean }): Promise<Product[]>;
  listCategories(): Promise<Category[]>;
  getShowroom(): Promise<ShowroomConfig>;
  getContent(): Promise<SiteContent>;
  getSettings(): Promise<Settings>;
  // orders (server validates prices and stock in production)
  createOrder(input: NewOrderInput): Promise<Order>;
  findOrders(phone: string, number?: string): Promise<Order[]>;
  // admin
  admin: {
    signIn(email: string, password: string): Promise<{ ok: boolean; error?: string }>;
    signOut(): Promise<void>;
    session(): Promise<{ email: string; role: 'owner' | 'staff' } | null>;
    saveProduct(p: Product): Promise<Product>;
    deleteProduct(id: string): Promise<void>;
    listOrders(): Promise<Order[]>;
    updateOrder(id: string, patch: Partial<Pick<Order, 'status' | 'paymentStatus' | 'internalNotes'>>, note?: string): Promise<Order>;
    listCustomers(): Promise<Customer[]>;
    saveCustomer(c: Customer): Promise<void>;
    saveShowroom(cfg: ShowroomConfig): Promise<void>;
    saveContent(c: SiteContent): Promise<void>;
    saveSettings(s: Settings): Promise<void>;
    uploadImage(file: File): Promise<string>;
    resetDemo(): Promise<void>;
  };
}
