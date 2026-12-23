import type { Product, ColorOption, SizeOption } from '../data/types';

// Shopify product export (Products > Export > CSV) → Product[].
// One product spans several rows (one per variant / extra image), grouped by "Handle".

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}

const CAT_WORDS: [string, RegExp][] = [
  ['sectionals', /sectional|corner|ركن/i], ['sofas', /sofa|couch|كنب|انتريه|أنتريه/i], ['armchairs', /armchair|lounge chair|فوتي/i],
  ['coffee-tables', /coffee|side table|ترابيز.*وسط|طرابيزة وسط/i], ['dining-tables', /dining table|سفرة/i], ['dining-chairs', /dining chair|كرسي سفرة/i],
  ['beds', /\bbed\b|سرير|سراير/i], ['wardrobes', /wardrobe|closet|دولاب/i], ['bedroom', /nightstand|dresser|bench|كومودين|تسريحة|نوم/i],
  ['office', /desk|office|مكتب/i], ['storage', /sideboard|buffet|console|shelf|bookcase|tv unit|بوفيه|مكتبة|كونسول/i], ['accessories', /lamp|rug|mirror|decor|light|سجاد|مراي|أباجور|نجف/i],
];
const guessCat = (...s: string[]) => { const t = s.join(' '); return CAT_WORDS.find(([, re]) => re.test(t))?.[0] || 'accessories'; };
const strip = (html: string) => html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-|-$/g, '');

export function parseShopifyCsv(text: string): Product[] {
  const rows = parseCsv(text.replace(/^\uFEFF/, ''));
  const head = rows[0]?.map(h => h.trim()); if (!head || !head.includes('Handle')) throw new Error('not a shopify export');
  const col = (r: string[], name: string) => { const i = head.indexOf(name); return i >= 0 ? (r[i] || '').trim() : ''; };
  const groups = new Map<string, string[][]>();
  for (const r of rows.slice(1)) { const h = col(r, 'Handle'); if (!h) continue; if (!groups.has(h)) groups.set(h, []); groups.get(h)!.push(r); }
  const out: Product[] = [];
  let n = 0;
  for (const [handle, rs] of groups) {
    const first = rs.find(r => col(r, 'Title')) || rs[0];
    const title = col(first, 'Title'); if (!title) continue;
    // which option is colour / size
    const optNames = [1, 2, 3].map(k => col(first, `Option${k} Name`).toLowerCase());
    const colorIdx = optNames.findIndex(o => /colou?r|لون|finish|fabric/.test(o)) + 1;
    const sizeIdx = optNames.findIndex(o => /size|مقاس|dimension/.test(o)) + 1;
    const colors = new Map<string, ColorOption>(); const sizes = new Map<string, SizeOption>();
    let base = Infinity, stock = 0;
    const variantRows = rs.filter(r => col(r, 'Variant Price'));
    for (const r of variantRows) {
      const price = parseFloat(col(r, 'Variant Price')) || 0; base = Math.min(base, price);
      stock += parseInt(col(r, 'Variant Inventory Qty')) || 0;
    }
    for (const r of variantRows) {
      const price = parseFloat(col(r, 'Variant Price')) || 0;
      if (colorIdx) { const v = col(r, `Option${colorIdx} Value`); if (v && !colors.has(v)) colors.set(v, { id: slugify(v) || `c${colors.size + 1}`, name: { ar: v, en: v }, swatch: guessSwatch(v), images: col(r, 'Variant Image') ? [col(r, 'Variant Image')] : undefined }); }
      if (sizeIdx) { const v = col(r, `Option${sizeIdx} Value`); if (v && !sizes.has(v)) sizes.set(v, { id: slugify(v) || `s${sizes.size + 1}`, name: { ar: v, en: v }, priceDelta: Math.round(price - base) || undefined }); }
    }
    const images = rs.map(r => [col(r, 'Image Src'), parseInt(col(r, 'Image Position')) || 99] as const).filter(([s]) => s).sort((x, y) => x[1] - y[1]).map(([s]) => s);
    const body = strip(col(first, 'Body (HTML)'));
    const published = (col(first, 'Published') || 'true').toLowerCase() !== 'false' && (col(first, 'Status') || 'active').toLowerCase() !== 'draft';
    const cmp = parseFloat(col(variantRows[0] || first, 'Variant Compare At Price'));
    const colorList = [...colors.values()];
    if (!colorList.length) colorList.push({ id: 'default', name: { ar: 'أساسي', en: 'Default' }, swatch: '#88837c' });
    if (images.length && !colorList[0].images) colorList[0].images = images.slice(0, 1);
    out.push({
      id: `s${Date.now().toString(36)}${n++}`, slug: slugify(handle), name: title,
      category: guessCat(col(first, 'Type'), col(first, 'Product Category'), col(first, 'Tags'), title),
      price: Math.round(isFinite(base) ? base : 0), compareAt: cmp > base ? Math.round(cmp) : null, currency: 'EGP',
      description: { ar: body, en: body }, short: { ar: body.split('\n')[0].slice(0, 90), en: body.split('\n')[0].slice(0, 90) },
      materials: [], dimensions: { w: 0, d: 0, h: 0, unit: 'cm' },
      colors: colorList, sizes: sizes.size ? [...sizes.values()] : undefined,
      stock, images, tags: col(first, 'Tags').split(',').map(s => s.trim()).filter(Boolean),
      sample: false, visible: published, createdAt: new Date().toISOString(),
    });
  }
  return out;
}

const NAMED: [RegExp, string][] = [[/black|اسود|أسود|noir/i, '#262422'], [/white|ابيض|أبيض|ivory|cream|بيج|beige|off/i, '#d9d1c3'], [/grey|gray|رمادي|رصاصي/i, '#88837c'], [/brown|بني|walnut|جوز|wood|خشب/i, '#5a3a26'], [/blue|ازرق|أزرق|navy|كحلي/i, '#2f3b4c'], [/green|اخضر|أخضر|olive|زيتي/i, '#4b5038'], [/red|احمر|أحمر|burgundy|نبيتي/i, '#6e2a26'], [/gold|ذهبي|brass|bronze|نحاسي/i, '#a88b63'], [/sand|camel|كاملي|رملي/i, '#b89c7d']];
function guessSwatch(name: string) { return NAMED.find(([re]) => re.test(name))?.[1] || '#88837c'; }
