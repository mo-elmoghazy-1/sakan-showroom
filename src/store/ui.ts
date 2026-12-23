import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Lang, CartLine } from '../data/types';

const safeStorage = createJSONStorage(() => {
  try { localStorage.setItem('sk-t', '1'); localStorage.removeItem('sk-t'); return localStorage; }
  catch { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; }
});

interface UIState {
  lang: Lang; setLang: (l: Lang) => void;
  introSeen: boolean; setIntroSeen: () => void;
  toast: { id: number; text: string; img?: string } | null; showToast: (text: string, img?: string) => void;
  cartOpen: boolean; setCartOpen: (v: boolean) => void;
  menuOpen: boolean; setMenuOpen: (v: boolean) => void;
}
export const useUI = create<UIState>()(persist((set) => ({
  lang: 'ar', setLang: (lang) => { set({ lang }); },
  introSeen: false, setIntroSeen: () => set({ introSeen: true }),
  toast: null, showToast: (text, img) => set({ toast: { id: Date.now(), text, img } }),
  cartOpen: false, setCartOpen: (cartOpen) => set({ cartOpen }),
  menuOpen: false, setMenuOpen: (menuOpen) => set({ menuOpen }),
}), { name: 'sk-ui', storage: safeStorage, partialize: (s) => ({ lang: s.lang }) }));

interface CartState {
  lines: CartLine[];
  add: (l: Omit<CartLine, 'key' | 'qty'>, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}
export const useCart = create<CartState>()(persist((set) => ({
  lines: [],
  add: (l, qty = 1) => set(s => {
    const key = `${l.productId}|${l.colorId || ''}|${l.sizeId || ''}`;
    const ex = s.lines.find(x => x.key === key);
    if (ex) return { lines: s.lines.map(x => x.key === key ? { ...x, qty: Math.min(20, x.qty + qty) } : x) };
    return { lines: [...s.lines, { ...l, key, qty }] };
  }),
  setQty: (key, qty) => set(s => ({ lines: s.lines.map(x => x.key === key ? { ...x, qty: Math.max(1, Math.min(20, qty)) } : x) })),
  remove: (key) => set(s => ({ lines: s.lines.filter(x => x.key !== key) })),
  clear: () => set({ lines: [] }),
}), { name: 'sk-cart-v2', storage: safeStorage }));

interface ListState { ids: string[]; toggle: (id: string) => void; has: (id: string) => boolean; clear: () => void }
const listStore = (name: string, max = 999) => create<ListState>()(persist((set, get) => ({
  ids: [],
  toggle: (id) => set(s => ({ ids: s.ids.includes(id) ? s.ids.filter(x => x !== id) : [...s.ids, id].slice(-max) })),
  has: (id) => get().ids.includes(id),
  clear: () => set({ ids: [] }),
}), { name, storage: safeStorage }));
export const useFavs = listStore('sk-favs-v2');
export const useCompare = listStore('sk-compare-v2', 3);

// Exploration session survives page changes (camera spot + room)
interface ExploreState { snap: { scene?: string } | null; setSnap: (s: ExploreState['snap']) => void }
export const useExplore = create<ExploreState>()(persist((set) => ({ snap: null, setSnap: (snap) => set({ snap }) }), { name: 'sk-explore-v2', storage: createJSONStorage(() => sessionStorage) }));
