import { create } from 'zustand';
import type { Product, Category, ShowroomConfig, SiteContent, Settings } from '../data/types';
import type { DataSource } from '../data/source';
import { LocalDataSource } from '../data/local';
import { createSupabaseSource, supabaseConfigured } from '../data/supabase';

// The active backend. Supabase is used only when its URL and anon key are configured
// (see .env.example); otherwise the site runs in demo mode on LocalDataSource.
export const ds: DataSource = supabaseConfigured() ? createSupabaseSource() : new LocalDataSource();

interface DataState {
  ready: boolean; error: string | null;
  products: Product[]; categories: Category[]; showroom: ShowroomConfig | null; content: SiteContent | null; settings: Settings | null;
  load: () => Promise<void>;
  bySlug: (slug: string) => Product | undefined;
  byId: (id: string) => Product | undefined;
}
export const useData = create<DataState>((set, get) => ({
  ready: false, error: null, products: [], categories: [], showroom: null, content: null, settings: null,
  load: async () => {
    try {
      const [products, categories, showroom, content, settings] = await Promise.all([ds.listProducts(), ds.listCategories(), ds.getShowroom(), ds.getContent(), ds.getSettings()]);
      set({ products, categories, showroom, content, settings, ready: true, error: null });
    } catch (e) { set({ error: String((e as Error)?.message || e), ready: false }); }
  },
  bySlug: (slug) => get().products.find(p => p.slug === slug),
  byId: (id) => get().products.find(p => p.id === id),
}));
