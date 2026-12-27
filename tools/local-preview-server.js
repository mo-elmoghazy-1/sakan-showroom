// Local preview of the WOOD DECOR theme with LiquidJS and mock Shopify data.
// This is NOT Shopify: it imitates the Liquid objects, the AJAX Cart API, the Section Rendering API,
// predictive search and native filtering closely enough to test layout and JavaScript behaviour.
// Prices and stock below are SAMPLE values for the preview only.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Liquid, Tag } = require('liquidjs');

const THEME = process.env.THEME || '/home/user/wood-decor-theme';
const REAL = '/home/user/sakan/public/photos/real';
const PORT = Number(process.env.PORT || 4400);
const read = (p) => fs.readFileSync(p, 'utf8');
const json = (p) => JSON.parse(read(p));

/* ---------------- locales & settings ---------------- */
const LOCALES = { en: json(`${THEME}/locales/en.default.json`), ar: json(`${THEME}/locales/ar.json`) };
const schema = json(`${THEME}/config/settings_schema.json`);
const SETTINGS = {};
schema.forEach((g) => (g.settings || []).forEach((s) => { if ('default' in s) SETTINGS[s.id] = s.default; }));
Object.assign(SETTINGS, json(`${THEME}/config/settings_data.json`).presets.Default);
const colorObj = (hex) => { const h = hex.replace('#', ''); const o = new String(hex); o.red = parseInt(h.slice(0, 2), 16); o.green = parseInt(h.slice(2, 4), 16); o.blue = parseInt(h.slice(4, 6), 16); return o; };
Object.keys(SETTINGS).filter((k) => k.startsWith('color_')).forEach((k) => { SETTINGS[k] = colorObj(SETTINGS[k]); });

/* ---------------- products ---------------- */
const COLL_TITLE = { chairs: 'الكراسي', tables: 'ترابيزات', 'nesting-tables': 'طقم ترابيزات', 'office-chairs': 'كراسي مكتب', 'bar-stools': 'كراسي بار' };
const SRC = json('/mnt/project-files/furniture-shopify/catalog.json');
// Real WOOD DECOR catalogue: prices from the owner's price lists; price null = price on request.
const img = (file, alt) => ({ src: `/img/real/${file}.webp`, width: 800, height: 800, alt, aspect_ratio: 1 });
let mediaId = 1000; let variantId = 5000; let productId = 1;
const PRODUCTS = SRC.map((p, pi) => {
  const media = p.images.map((im) => { const m = { id: mediaId++, media_type: 'image', alt: p.title, color: im.color }; m.preview_image = img(im.file, p.title); m.src = m.preview_image.src; return m; });
  const ask = p.price == null;
  const base = (p.price || 0) * 100;
  const values = p.variants.length ? p.variants : ['Default Title'];
  const variants = values.map((v) => {
    const vp = (p.variant_prices && p.variant_prices[v] != null ? p.variant_prices[v] : p.price || 0) * 100;
    const fm = media.find((m) => m.color === v);
    return { id: variantId++, title: v, options: [v], option1: v, price: vp, compare_at_price: null, available: true, featured_media: fm || null };
  });
  const prices = variants.map((v) => v.price);
  const tags = (p.tags ? p.tags.split(',').map((t) => t.trim()) : []).concat(ask ? ['price-on-request'] : []);
  const prod = {
    id: productId++, handle: p.handle, title: p.title, url: `/products/${p.handle}`, type: COLL_TITLE[p.collection], vendor: 'WOOD DECOR',
    description: p.desc, content: p.desc, tags,
    media, images: media.map((m) => m.preview_image), featured_media: media[0] || null, featured_image: media[0] ? media[0].preview_image : null,
    variants, price: Math.min(...prices), price_min: Math.min(...prices), price_max: Math.max(...prices), price_varies: Math.min(...prices) !== Math.max(...prices),
    compare_at_price: null, available: true,
    options: p.variants.length ? [p.option] : ['Title'], options_with_values: p.variants.length ? [{ name: p.option, position: 1, values, selected_value: values[0] }] : [],
    has_only_default_variant: !p.variants.length, metafields: { custom: {} }, category: p.collection, created_at: pi, ask,
  };
  prod.selected_or_first_available_variant = variants[0];
  return prod;
});
PRODUCTS.sort((a, b) => (!a.featured_media - !b.featured_media) || (a.ask - b.ask) || (a.created_at - b.created_at));
const byHandle = Object.fromEntries(PRODUCTS.map((p) => [p.handle, p]));
const COLS = [
  { handle: 'chairs', title: { ar: 'الكراسي', en: 'Chairs' }, desc: { ar: 'كراسي سفرة وكراسي فرداني بموديلات وألوان مختلفة.', en: 'Dining and single chairs in different models and colours.' } },
  { handle: 'tables', title: { ar: 'الترابيزات', en: 'Tables' }, desc: { ar: 'ترابيزات سفرة وانتريه وبار بمقاساتها وأسعارها.', en: 'Dining, coffee and bar tables with their sizes and prices.' } },
  { handle: 'nesting-tables', title: { ar: 'أطقم الترابيزات', en: 'Nesting tables' }, desc: { ar: 'أطقم ترابيزات وترابيزات جانبية بخامات وألوان مختلفة.', en: 'Nesting sets and side tables in different finishes.' } },
  { handle: 'office-chairs', title: { ar: 'كراسي المكتب', en: 'Office chairs' }, desc: { ar: 'كراسي مكتب شبك ومنجدة بعجل.', en: 'Mesh and upholstered office chairs on castors.' } },
  { handle: 'bar-stools', title: { ar: 'كراسي البار', en: 'Bar stools' }, desc: { ar: 'كراسي عالية للمطبخ والبار.', en: 'High seats for the kitchen and the bar.' } },
];
const collectionFor = (handle, lang) => {
  const c = COLS.find((x) => x.handle === handle);
  const prods = handle === 'all' ? PRODUCTS : PRODUCTS.filter((p) => p.category === handle);
  return { id: handle, handle, url: `/collections/${handle}`, title: c ? c.title[lang] : (lang === 'ar' ? 'كل المنتجات' : 'All products'),
    description: c ? `<p>${c.desc[lang]}</p>` : '', image: null, featured_image: prods[0] && prods[0].featured_image,
    all_products: prods, products: prods, products_count: prods.length, all_products_count: prods.length };
};

/* ---------------- cart ---------------- */
let CART = [];
const cartObj = () => {
  const items = CART.map((l, i) => { const p = byHandle[l.handle]; const v = p.variants.find((x) => x.id === l.variant_id);
    return { key: `${v.id}:k${i}`, id: v.id, variant_id: v.id, quantity: l.quantity, product: p, variant: v, url: `${p.url}?variant=${v.id}`, title: `${p.title} - ${v.title}`,
      image: (v.featured_media || p.featured_media).preview_image, options_with_values: [{ name: 'اللون', value: v.title }], properties: {},
      price: v.price, final_price: v.price, original_line_price: v.price * l.quantity, final_line_price: v.price * l.quantity, line_level_discount_allocations: [] }; });
  const total = items.reduce((s, x) => s + x.final_line_price, 0);
  return { items, item_count: items.reduce((s, x) => s + x.quantity, 0), total_price: total, items_subtotal_price: total, currency: { iso_code: 'EGP' },
    taxes_included: false, note: '', cart_level_discount_applications: [] };
};

/* ---------------- liquid engine ---------------- */
const money = (c) => `LE ${(Number(c || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const plural = (lang, n) => new Intl.PluralRules(lang).select(n);
const lookup = (obj, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const kw = (args) => Object.fromEntries(args.filter(Array.isArray));
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== false && v !== null && v !== undefined).map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`).join(' ');

function makeEngine(state) {
  const engine = new Liquid({ root: [`${THEME}/snippets`], extname: '.liquid', strictFilters: false, strictVariables: false, jsTruthy: false, cache: true, dynamicPartials: true, relativeReference: false });
  const L = () => state.lang;
  engine.registerFilter('t', function (key, ...args) {
    const vars = kw(args); let v = lookup(LOCALES[L()], key) ?? lookup(LOCALES.en, key);
    if (v && typeof v === 'object') { const n = Number(vars.count || 0); v = v[n === 0 && v.zero ? 'zero' : plural(L(), n)] ?? v.other; }
    if (v == null) return `translation missing: ${L()}.${key}`;
    return String(v).replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] ?? ''));
  });
  engine.registerFilter('asset_url', (n) => `/assets/${n}`);
  engine.registerFilter('image_url', (i, ...a) => { const src = typeof i === 'string' ? i : (i && (i.src || (i.preview_image && i.preview_image.src))) || ''; const w = kw(a).width; return w ? `${src}?width=${w}` : src; });
  engine.registerFilter('image_tag', (url, ...a) => { const o = kw(a); const base = String(url).split('?')[0];
    const widths = String(o.widths || '').split(',').map((x) => x.trim()).filter(Boolean);
    const at = { src: url, alt: o.alt ?? '', width: o.width || 800, height: o.height || 800, loading: o.loading, fetchpriority: o.fetchpriority, class: o.class, sizes: widths.length ? o.sizes : undefined };
    if (widths.length) at.srcset = widths.map((w) => `${base}?width=${w} ${w}w`).join(', ');
    Object.keys(o).filter((k) => k.startsWith('data-') || k === 'draggable').forEach((k) => { at[k] = o[k]; });
    return `<img ${attrs(at)}>`; });
  engine.registerFilter('stylesheet_tag', (u) => `<link rel="stylesheet" href="${u}">`);
  engine.registerFilter('preload_tag', (u, ...a) => { const o = kw(a); return `<link rel="preload" href="${u}" as="${o.as}" type="${o.type}" crossorigin>`; });
  engine.registerFilter('json', (v) => JSON.stringify(v === undefined ? null : (v && v.toString && v instanceof String) ? String(v) : v));
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (c) => `${money(c)} EGP`);
  engine.registerFilter('money_without_currency', (c) => (Number(c || 0) / 100).toFixed(2));
  engine.registerFilter('money_without_trailing_zeros', (c) => money(c).replace(/\.00$/, ''));
  engine.registerFilter('placeholder_svg_tag', (n, cls) => `<svg class="${cls || ''}" viewBox="0 0 525 525" xmlns="http://www.w3.org/2000/svg"><rect width="525" height="525"/></svg>`);
  engine.registerFilter('payment_type_svg_tag', (t) => `<svg class="pay-icon" viewBox="0 0 38 24"><rect width="38" height="24" rx="3" fill="#ddd"/><text x="19" y="15" font-size="7" text-anchor="middle">${t}</text></svg>`);
  engine.registerFilter('link_to', (t, u) => `<a href="${u}">${t}</a>`);
  engine.registerFilter('color_darken', (c, p) => { const n = (x) => Math.max(0, Math.round(x * (1 - p / 100))); const o = colorObj(String(c)); return `rgb(${n(o.red)}, ${n(o.green)}, ${n(o.blue)})`; });
  engine.registerFilter('structured_data', (p) => JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p && p.title }));
  engine.registerFilter('metafield_tag', (v) => String(v));
  engine.registerFilter('time_tag', (d) => `<time>${d}</time>`);
  engine.registerFilter('handleize', (s) => String(s || '').toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''));
  engine.registerFilter('handle', (s) => String(s || '').toLowerCase());
  engine.registerFilter('url_encode', (s) => encodeURIComponent(s || ''));
  engine.registerFilter('video_tag', () => '<video></video>');
  engine.registerFilter('media_tag', () => '');
  engine.registerFilter('external_video_tag', () => '');
  engine.registerFilter('model_viewer_tag', () => '');
  engine.registerFilter('payment_button', () => `<div class="shopify-payment-button"><button type="button" class="shopify-payment-button__button btn btn--line btn--block" disabled>__BUYNOW__</button></div>`);

  // {% form 'type', obj, key: value %}
  class FormTag extends Tag {
    constructor(token, remain, liquid) { super(token, remain, liquid); this.raw = token.args; this.tpls = [];
      const s = liquid.parser.parseStream(remain).on('tag:endform', () => s.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('form not closed'); }); s.start(); }
    * render(ctx, emitter) {
      const parts = this.raw.match(/(?:[^,'"]+|'[^']*'|"[^"]*")+/g).map((x) => x.trim());
      const type = parts.shift().replace(/['"]/g, ''); const o = {};
      if (parts[0] && !parts[0].includes(':')) parts.shift();
      for (const p of parts) { const i = p.indexOf(':'); o[p.slice(0, i).trim()] = yield this.liquid.evalValue(p.slice(i + 1).trim(), ctx); }
      const action = { product: '/cart/add', localization: '/localization', customer: '/contact' }[type] || '/';
      emitter.write(`<form method="post" action="${action}" accept-charset="UTF-8" ${attrs(o)}><input type="hidden" name="form_type" value="${type}">`);
      ctx.push({ form: { errors: null, posted_successfully: false } });
      yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter); ctx.pop(); emitter.write('</form>');
    }
  }
  engine.registerTag('form', FormTag);
  // {% paginate collection.products by 24 %}
  class PaginateTag extends Tag {
    constructor(token, remain, liquid) { super(token, remain, liquid); const m = token.args.match(/([\w.]+)\s+by\s+([\w.]+)/); this.path = m[1]; this.by = m[2]; this.tpls = [];
      const s = liquid.parser.parseStream(remain).on('tag:endpaginate', () => s.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('paginate not closed'); }); s.start(); }
    * render(ctx, emitter) {
      const by = process.env.STATIC ? 1000 : Number(yield this.liquid.evalValue(this.by, ctx)); const keys = this.path.split('.'); const leaf = keys.pop();
      const owner = yield this.liquid.evalValue(keys.join('.'), ctx); const all = owner[leaf] || [];
      const page = Math.max(1, Number(state.query.get('page') || 1)); const pages = Math.max(1, Math.ceil(all.length / by));
      owner[leaf] = all.slice((page - 1) * by, page * by);
      const q = (n) => { const u = new URLSearchParams(state.query); u.set('page', n); u.delete('section_id'); return `${state.path}?${u}`; };
      ctx.push({ paginate: { current_page: page, pages, items: all.length, page_size: by, next: page < pages ? { url: q(page + 1) } : null, previous: page > 1 ? { url: q(page - 1) } : null,
        parts: Array.from({ length: pages }, (_, i) => ({ title: i + 1, url: q(i + 1), is_link: i + 1 !== page })) } });
      yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter); ctx.pop(); owner[leaf] = all;
    }
  }
  engine.registerTag('paginate', PaginateTag);
  // {% section 'name' %} and {% sections 'group' %}
  class SectionTag extends Tag { constructor(t, r, l) { super(t, r, l); this.name = t.args.trim().replace(/['"]/g, ''); }
    * render(ctx, emitter) { emitter.write(yield renderSection(state, this.name, this.name, {}, `shopify-section-${this.name}`)); } }
  class SectionsTag extends Tag { constructor(t, r, l) { super(t, r, l); this.name = t.args.trim().replace(/['"]/g, ''); }
    * render(ctx, emitter) { const g = json(`${THEME}/sections/${this.name}.json`);
      for (const key of g.order) emitter.write(yield renderSection(state, g.sections[key].type, `sections--1__${key}`, g.sections[key], `shopify-section-group-${this.name}`)); } }
  engine.registerTag('section', SectionTag); engine.registerTag('sections', SectionsTag);
  return engine;
}

/* ---------------- sections ---------------- */
const parseSection = (type) => { const src = read(`${THEME}/sections/${type}.liquid`); const m = src.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
  return { body: src.replace(m ? m[0] : '', ''), schema: m ? JSON.parse(m[1]) : {} }; };
const withDefaults = (defs, vals, lang = 'ar') => { const o = {}; (defs || []).forEach((s) => { if ('default' in s) o[s.id] = s.default; }); Object.assign(o, vals || {});
  (defs || []).forEach((s) => { if (s.type === 'product' && typeof o[s.id] === 'string') o[s.id] = byHandle[o[s.id]] || null;
    if (s.type === 'collection' && typeof o[s.id] === 'string') o[s.id] = o[s.id] ? collectionFor(o[s.id], lang) : null;
    if (s.type === 'collection_list' && Array.isArray(o[s.id])) o[s.id] = o[s.id].map((h) => collectionFor(h, lang)); }); return o; };
async function renderSection(state, type, id, data, extraClass = '') {
  const { body, schema } = parseSection(type);
  const blocks = (data.block_order || Object.keys(data.blocks || {})).map((k) => { const b = data.blocks[k]; const bs = (schema.blocks || []).find((x) => x.type === b.type) || {};
    return { id: k, type: b.type, settings: withDefaults(bs.settings, b.settings, state.lang), shopify_attributes: '' }; });
  const section = { id, settings: withDefaults(schema.settings, data.settings, state.lang), blocks };
  const html = await state.engine.parseAndRender(body, { ...state.scope, section }, { globals: state.globals });
  return `<div id="shopify-section-${id}" class="shopify-section ${extraClass} ${schema.class || ''}">${html}</div>`;
}

/* ---------------- filters (imitates Shopify Search & Discovery) ---------------- */
const cv = (p) => { const o = p.options_with_values.find((x) => x.name === 'اللون'); return o ? o.values : []; };
function applyFilters(state, prods) {
  const q = state.query; const ar = state.lang === 'ar';
  const typeVals = q.getAll('filter.p.product_type'); const colorVals = q.getAll('filter.v.option.اللون'); const avail = q.getAll('filter.v.availability');
  const gte = Number(q.get('filter.v.price.gte') || 0) * 100; const lteRaw = q.get('filter.v.price.lte'); const lte = lteRaw ? Number(lteRaw) * 100 : Infinity;
  const match = (p, skip) => (skip === 'type' || !typeVals.length || typeVals.includes(p.type)) && (skip === 'color' || !colorVals.length || cv(p).some((v) => colorVals.includes(v)))
    && (skip === 'avail' || !avail.length || avail.includes(p.available ? '1' : '0')) && (skip === 'price' || (p.price >= gte && p.price <= lte));
  const out = prods.filter((p) => match(p));
  const base = () => new URLSearchParams(q);
  const removeUrl = (name, val) => { const u = base(); const all = u.getAll(name).filter((x) => x !== val); u.delete(name); all.forEach((x) => u.append(name, x)); u.delete('page'); return `${state.path}?${u}`; };
  const list = (label, param, values, skip, sw) => ({ label, type: 'list', param_name: param, active_values: [], values: values.map((v) => {
    const active = q.getAll(param).includes(v); const o = { label: v, value: v, param_name: param, active, count: prods.filter((p) => match(p, skip)).filter((p) => skip === 'type' ? p.type === v : cv(p).includes(v)).length, url_to_remove: removeUrl(param, v) };
    if (sw) o.swatch = { color: sw(v) }; return o; }) });
  const types = [...new Set(prods.map((p) => p.type))]; const colors = [...new Set(prods.flatMap((p) => cv(p)))].slice(0, 14);
  const swLines = String(SETTINGS.swatch_colors).split('\n').map((l) => l.split(':').map((x) => x.trim()));
  const fType = list(ar ? 'نوع المنتج' : 'Product type', 'filter.p.product_type', types, 'type');
  const fColor = list(ar ? 'اللون' : 'Colour', 'filter.v.option.اللون', colors, 'color', (v) => (swLines.find((l) => l[0] === v) || [])[1] || null);
  const fAvail = { label: ar ? 'التوفر' : 'Availability', type: 'list', param_name: 'filter.v.availability', active_values: [], values: [['1', ar ? 'متوفر' : 'In stock'], ['0', ar ? 'نفدت الكمية' : 'Out of stock']].map(([v, l]) => ({ label: l, value: v, param_name: 'filter.v.availability', active: avail.includes(v), count: prods.filter((p) => match(p, 'avail') && (p.available ? '1' : '0') === v).length, url_to_remove: removeUrl('filter.v.availability', v) })) };
  [fType, fColor, fAvail].forEach((f) => { f.active_values = f.values.filter((v) => v.active); });
  const u = base(); u.delete('filter.v.price.gte'); u.delete('filter.v.price.lte');
  const fPrice = { label: ar ? 'السعر' : 'Price', type: 'price_range', range_max: Math.max(...prods.map((p) => p.price)), url_to_remove: `${state.path}?${u}`,
    min_value: { param_name: 'filter.v.price.gte', value: q.get('filter.v.price.gte') ? gte : null }, max_value: { param_name: 'filter.v.price.lte', value: lteRaw ? lte : null }, active_values: [] };
  const sort = q.get('sort_by') || 'manual';
  const sorted = out.slice().sort((a, b) => sort === 'price-ascending' ? a.price - b.price : sort === 'price-descending' ? b.price - a.price : sort === 'title-ascending' ? a.title.localeCompare(b.title) : sort === 'created-descending' ? b.created_at - a.created_at : 0);
  return { products: sorted, filters: [fAvail, fPrice, fType, fColor], sort_by: sort };
}
const SORTS = (ar) => [['manual', ar ? 'مميز' : 'Featured'], ['best-selling', ar ? 'الأكثر مبيعًا' : 'Best selling'], ['title-ascending', ar ? 'أبجديًا' : 'Alphabetically, A-Z'], ['price-ascending', ar ? 'السعر: من الأقل' : 'Price, low to high'], ['price-descending', ar ? 'السعر: من الأعلى' : 'Price, high to low'], ['created-descending', ar ? 'الأحدث' : 'Date, new to old']].map(([value, name]) => ({ value, name }));

/* ---------------- request handling ---------------- */
function baseState(req, url) {
  let p = decodeURIComponent(url.pathname); let lang = 'ar';
  if (p === '/en' || p.startsWith('/en/')) { lang = 'en'; p = p.slice(3) || '/'; }
  const pre = lang === 'en' ? '/en' : '';
  const state = { lang, path: url.pathname, query: url.searchParams };
  state.engine = makeEngine(state);
  const ar = lang === 'ar';
  const menu = { links: [
    { title: ar ? 'تسوّق' : 'Shop', url: `${pre}/collections/all`, links: COLS.map((c) => ({ title: c.title[lang], url: `${pre}/collections/${c.handle}`, type: 'collection_link', object: { ...collectionFor(c.handle, lang), url: `${pre}/collections/${c.handle}` }, links: [] })).concat([{ title: ar ? 'كل المنتجات' : 'All products', url: `${pre}/collections/all`, links: [] }]) },
    { title: ar ? 'المجموعات' : 'Collections', url: `${pre}/collections`, links: [] },
    { title: ar ? 'عن WOOD DECOR' : 'About', url: `${pre}/pages/about`, links: [] } ] };
  const footerMenu = { title: ar ? 'معلومات' : 'Information', links: [{ title: ar ? 'بحث' : 'Search', url: `${pre}/search` }, { title: ar ? 'كل القطع' : 'All pieces', url: `${pre}/collections/all` }] };
  const collections = COLS.map((c) => collectionFor(c.handle, lang)); collections.forEach((c) => { c.url = pre + c.url; });
  const all = collectionFor('all', lang); all.url = `${pre}/collections/all`; collections.all = all;
  state.globals = {
    shop: { name: 'WOOD DECOR', description: '', customer_accounts_enabled: false, policies: [], enabled_payment_types: ['visa', 'master'], shipping_policy: { body: '' }, refund_policy: { body: '' } },
    settings: SETTINGS, cart: cartObj(), localization: { language: { iso_code: lang }, available_languages: [{ iso_code: 'ar', endonym_name: 'العربية' }, { iso_code: 'en', endonym_name: 'English' }] },
    request: { locale: { iso_code: lang }, design_mode: url.searchParams.has('design'), page_type: 'index', path: p, origin: 'http://localhost' },
    routes: { root_url: pre || '/', cart_url: `${pre}/cart`, cart_add_url: `${pre}/cart/add`, cart_change_url: `${pre}/cart/change`, cart_update_url: `${pre}/cart/update`, search_url: `${pre}/search`, predictive_search_url: `${pre}/search/suggest`, product_recommendations_url: `${pre}/recommendations/products`, collections_url: `${pre}/collections`, all_products_collection_url: `${pre}/collections/all`, account_url: '/account', account_login_url: '/account/login' },
    linklists: { 'main-menu': menu, footer: footerMenu }, collections, all_products: byHandle, canonical_url: url.href, content_for_header: '', customer: null,
  };
  state.scope = {}; state.p = p;
  return state;
}

async function renderPage(state, tplName, scopeExtra, pageType, sectionId) {
  Object.assign(state.scope, scopeExtra); state.globals.request.page_type = pageType;
  Object.assign(state.globals, scopeExtra);
  const [name, suffix] = tplName.split('.');
  state.globals.template = { name, suffix: suffix || null };
  const tpl = json(`${THEME}/templates/${tplName}.json`);
  if (sectionId) {
    if (sectionId === 'cart-drawer') return renderSection(state, 'cart-drawer', 'cart-drawer', {});
    const key = sectionId.replace('template--1__', ''); const s = tpl.sections[key];
    if (s) return renderSection(state, s.type, sectionId, s);
    if (sectionId === 'predictive-search') return renderSection(state, 'predictive-search', 'predictive-search', {});
    return '';
  }
  let content = '';
  for (const key of tpl.order) content += await renderSection(state, tpl.sections[key].type, `template--1__${key}`, tpl.sections[key]);
  const layout = read(`${THEME}/layout/theme.liquid`);
  let html = await state.engine.parseAndRender(layout, { ...state.scope, content_for_layout: content, page_title: scopeExtra.page_title || 'WOOD DECOR' }, { globals: state.globals });
  if (process.env.STATIC) {
    const label = state.lang === 'ar' ? 'معاينة تصميم<span class="pp-long"> · الأسعار من قوايم المعرض · الطلب الحقيقي من متجر Shopify</span>' : 'Design preview<span class="pp-long"> · prices from the showroom price lists · real orders run on the Shopify store</span>';
    html = html.replace('</head>', `<meta name="robots" content="noindex,nofollow"><script>window.__previewLang=${JSON.stringify(state.lang)};</script><script src="/assets/preview-data.js"></script><script src="/assets/preview-shim.js"></script></head>`);
    html = html.replace('</body>', `<div class="preview-pill" role="note">${label}</div></body>`);
  } else html = html.replace('</body>', '<div style="position:fixed;z-index:999;bottom:8px;inset-inline-start:8px;background:#B8753D;color:#fff;font:600 10px/1 system-ui;padding:5px 8px;border-radius:3px;opacity:.85;pointer-events:none">Local preview</div></body>');
  html = html.split('__BUYNOW__').join(state.lang === 'ar' ? 'اشترِ الآن (من متجر Shopify)' : 'Buy it now (Shopify checkout)');
  return html;
}

const MIME = { '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const send = (res, code, body, type = 'text/html; charset=utf-8', extra = {}) => { res.writeHead(code, { 'Content-Type': type, ...extra }); res.end(body); };
const body = (req) => new Promise((r) => { let d = ''; req.on('data', (c) => { d += c; }); req.on('end', () => r(d)); });
const parseBody = (req, raw) => { const ct = req.headers['content-type'] || ''; if (ct.includes('application/json')) return JSON.parse(raw || '{}');
  if (ct.includes('multipart')) { const o = {}; const b = ct.split('boundary=')[1]; raw.split(`--${b}`).forEach((part) => { const m = part.match(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n$/); if (m) o[m[1]] = m[2]; }); return o; }
  return Object.fromEntries(new URLSearchParams(raw)); };

module.exports = { PRODUCTS, LOCALES, COLS, SETTINGS };
if (require.main === module) http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname.startsWith('/assets/')) { const f = path.join(THEME, 'assets', path.basename(url.pathname)); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f), MIME[path.extname(f)] || 'application/octet-stream', { 'Cache-Control': 'max-age=60' }) : send(res, 404, 'nf'); }
    if (url.pathname.startsWith('/img/real/')) { const f = path.join(REAL, path.basename(url.pathname)); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f), 'image/webp', { 'Cache-Control': 'max-age=600' }) : send(res, 404, 'nf'); }
    const state = baseState(req, url); const p = state.p; const sid = url.searchParams.get('section_id');
    const ar = state.lang === 'ar';

    // ---- AJAX Cart API ----
    if (/^\/cart(\.js|\/(add|change|update)\.js)$/.test(p)) {
      const data = req.method === 'POST' ? parseBody(req, await body(req)) : {};
      if (p === '/cart/add.js') {
        const vid = Number(data.id); const prod = PRODUCTS.find((x) => x.variants.some((v) => v.id === vid));
        if (!prod) return send(res, 404, JSON.stringify({ status: 404, message: 'Cart Error', description: 'Variant not found' }), 'application/json');
        const v = prod.variants.find((x) => x.id === vid);
        if (!v.available) return send(res, 422, JSON.stringify({ status: 422, message: 'Cart Error', description: ar ? 'هذا اللون غير متاح حاليًا.' : 'This variant is sold out.' }), 'application/json');
        const ex = CART.find((l) => l.variant_id === vid); if (ex) ex.quantity += Number(data.quantity || 1); else CART.push({ handle: prod.handle, variant_id: vid, quantity: Number(data.quantity || 1) });
      }
      if (p === '/cart/change.js') { const i = Number(data.line) - 1; if (CART[i]) { if (Number(data.quantity) <= 0) CART.splice(i, 1); else CART[i].quantity = Number(data.quantity); } }
      state.globals.cart = cartObj();
      const out = { ...state.globals.cart, items: state.globals.cart.items.map((x) => ({ id: x.id, quantity: x.quantity, key: x.key })) };
      const secs = data.sections ? (Array.isArray(data.sections) ? data.sections : String(data.sections).split(',')) : [];
      if (secs.length) { out.sections = {}; for (const s of secs) out.sections[s] = s === 'cart-drawer' ? await renderSection(state, 'cart-drawer', 'cart-drawer', {}) : await renderPage(state, 'cart', {}, 'cart', s); }
      return send(res, 200, JSON.stringify(out), 'application/json');
    }
    if (p === '/localization' && req.method === 'POST') { const d = parseBody(req, await body(req)); const to = (d.return_to || '/').replace(/^\/en(?=\/|$)/, '') || '/'; return send(res, 302, '', 'text/plain', { Location: d.language_code === 'en' ? `/en${to === '/' ? '' : to}` : to }); }

    // ---- pages ----
    let html;
    if (p === '/' ) html = await renderPage(state, 'index', { page_title: 'WOOD DECOR' }, 'index', sid);
    else if (p === '/pages/showroom') html = await renderPage(state, 'page.showroom', { page: { title: ar ? 'المعرض' : 'Showroom' }, page_title: ar ? 'المعرض الافتراضي' : 'Virtual Showroom' }, 'page', sid);
    else if (p.startsWith('/pages/')) html = await renderPage(state, 'page', { page: { title: ar ? 'عن WOOD DECOR' : 'About WOOD DECOR', content: ar ? '<p>صفحة تجريبية. اكتب قصة البراند هنا من Shopify › الصفحات.</p>' : '<p>Sample page. Write the brand story in Shopify › Pages.</p>' } }, 'page', sid);
    else if (p === '/collections') html = await renderPage(state, 'list-collections', {}, 'list-collections', sid);
    else if (p.startsWith('/collections/')) { const c = collectionFor(p.split('/')[2], state.lang); c.url = (state.lang === 'en' ? '/en' : '') + c.url; const f = applyFilters(state, c.all_products);
      Object.assign(c, { products: f.products, products_count: f.products.length, filters: f.filters, sort_by: f.sort_by, default_sort_by: 'manual', sort_options: SORTS(ar) });
      html = await renderPage(state, 'collection', { collection: c, page_title: c.title }, 'collection', sid); }
    else if (p.startsWith('/products/')) { const prod = byHandle[p.split('/')[2]]; if (!prod) return send(res, 404, 'Not found');
      const vq = Number(url.searchParams.get('variant')); if (vq) prod.selected_or_first_available_variant = prod.variants.find((v) => v.id === vq) || prod.selected_or_first_available_variant;
      const extra = {}; if (process.env.STATIC) { const rec = PRODUCTS.filter((x) => x.category === prod.category && x !== prod).slice(0, 4); extra.recommendations = { performed: true, products: rec, products_count: rec.length }; }
      html = await renderPage(state, 'product', { product: prod, page_title: prod.title, ...extra }, 'product', sid); }
    else if (p === '/recommendations/products') { const prod = PRODUCTS.find((x) => String(x.id) === url.searchParams.get('product_id'));
      const rec = PRODUCTS.filter((x) => x.category === prod.category && x !== prod).slice(0, Number(url.searchParams.get('limit') || 4));
      html = await renderPage(state, 'product', { product: prod, recommendations: { performed: true, products: rec, products_count: rec.length } }, 'product', sid); }
    else if (p === '/cart') html = await renderPage(state, 'cart', { page_title: ar ? 'السلة' : 'Cart' }, 'cart', sid);
    else if (p === '/search/suggest') { const q = (url.searchParams.get('q') || '').toLowerCase();
      const prods = PRODUCTS.filter((x) => x.title.toLowerCase().includes(q) || x.type.includes(q) || cv(x).some((v) => v.includes(q))).slice(0, 6);
      const cols = COLS.filter((c) => c.title[state.lang].toLowerCase().includes(q)).map((c) => collectionFor(c.handle, state.lang));
      html = await renderPage(state, 'search', { predictive_search: { performed: true, terms: q, resources: { products: prods, collections: cols, queries: [] } } }, 'search', 'predictive-search'); }
    else if (p === '/search') { const q = (url.searchParams.get('q') || '').toLowerCase(); const base = q ? PRODUCTS.filter((x) => x.title.toLowerCase().includes(q) || x.type.includes(q)) : [];
      const f = applyFilters(state, base); f.products.forEach((x) => { x.object_type = 'product'; });
      html = await renderPage(state, 'search', { search: { performed: !!q, terms: q, results: f.products, results_count: f.products.length, filters: f.filters, sort_by: f.sort_by, default_sort_by: 'relevance', sort_options: SORTS(ar) } }, 'search', sid); }
    else html = await renderPage(state, '404', {}, '404', sid);
    send(res, 200, html);
  } catch (e) { console.error(e); send(res, 500, `<pre>${String(e.stack || e).replace(/</g, '&lt;')}</pre>`); }
}).listen(PORT, () => console.log(`preview on http://localhost:${PORT}`));
