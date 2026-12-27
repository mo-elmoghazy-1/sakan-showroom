/* Static preview shim for GitHub Pages.
   GitHub Pages cannot run Shopify, so this file imitates the few Shopify endpoints the theme calls
   (AJAX cart, section rendering for filters, predictive search) inside the browser, with a cart kept
   in localStorage and SAMPLE prices. It is not part of the Shopify theme. */
(() => {
  const D = window.__previewData; const L = window.__previewLang || 'ar'; const S = D.strings[L]; const B = D.base;
  const KEY = 'wd-preview-cart';
  const V = {}; const P = {};
  D.products.forEach((p) => { P[p.handle] = p; p.variants.forEach((v) => { V[v.id] = { ...v, p }; }); });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (c) => `LE ${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const plural = (o, n) => { if (typeof o === 'string') return o.replace('{{ count }}', n); const k = n === 0 && o.zero ? 'zero' : new Intl.PluralRules(L).select(n); return (o[k] || o.other).replace('{{ count }}', n); };
  const prefix = `${B}${L === 'en' ? '/en' : ''}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter((l) => V[l.id]); } catch (e) { return []; } };
  const save = (c) => localStorage.setItem(KEY, JSON.stringify(c));
  const cart = () => { const items = load().map((l, i) => ({ ...l, line: i + 1, v: V[l.id] })); const total = items.reduce((s, x) => s + x.v.price * x.qty, 0);
    return { items, item_count: items.reduce((s, x) => s + x.qty, 0), total_price: total, currency: { iso_code: 'EGP' } }; };
  const icon = (n) => ({ minus: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 12h14"/></svg>',
    plus: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m5 5 14 14M19 5 5 19"/></svg>' }[n]);

  /* ---------- cart markup (mirrors snippets/cart-lines + cart-summary) ---------- */
  const lines = (c, sfx) => `<ul class="lines" role="list" data-cart-lines>${c.items.map((it) => `
    <li class="line" data-line="${it.line}" data-key="${it.id}">
      <a class="line__media" href="${prefix}${it.v.p.path}?variant=${it.id}" tabindex="-1" aria-hidden="true"><img src="${it.v.image || it.v.p.image}" alt="" width="300" height="300" loading="lazy"></a>
      <div class="line__info">
        <a class="line__title" href="${prefix}${it.v.p.path}">${esc(it.v.p.title)}</a>
        <p class="line__variant">${esc(it.v.p.option)}: ${esc(it.v.title)}</p>
        <div class="line__row">
          <div class="qty qty--sm">
            <button type="button" class="qty__btn" data-line-change="${it.qty - 1}" aria-label="${esc(S.qty_minus)}">${icon('minus')}</button>
            <label class="visually-hidden" for="Line-${it.id}${sfx}">${esc(S.quantity)}</label>
            <input class="qty__input" id="Line-${it.id}${sfx}" type="number" min="0" value="${it.qty}" inputmode="numeric" data-line-input>
            <button type="button" class="qty__btn" data-line-change="${it.qty + 1}" aria-label="${esc(S.qty_plus)}">${icon('plus')}</button>
          </div>
          <div class="line__price"><span>${money(it.v.price * it.qty)}</span></div>
        </div>
        <button type="button" class="line__remove" data-line-change="0">${esc(S.remove)}</button>
      </div>
    </li>`).join('')}</ul>`;
  const summary = (c, form) => `<div class="summary">
    <p class="summary__row summary__row--total"><span>${esc(S.subtotal)}</span><span data-cart-subtotal>${money(c.total_price)} EGP</span></p>
    <p class="summary__note">${esc(S.taxes)}</p>
    <button type="submit" name="checkout" form="${form}" class="btn btn--dark btn--block"${c.item_count ? '' : ' disabled'}>${esc(S.checkout)}</button>${c.item_count && D.wa ? `<a class="summary__wa" href="https://wa.me/${D.wa}?text=${encodeURIComponent(S.wa_intro + c.items.map((it) => `\n- ${it.v.p.title}${it.v.title && it.v.title !== 'Default Title' ? ` (${it.v.title})` : ''} × ${it.qty}`).join(''))}" target="_blank" rel="noopener" data-cart-wa>${D.waIcon}<span>${esc(S.wa_ask)}</span></a>` : ''}</div>`;
  const drawerHTML = (c) => `<div data-cart-root>
    <div class="drawer__head"><span class="drawer__title" tabindex="-1" autofocus>${esc(S.title)} <span class="muted">(${c.item_count})</span></span>
      <button type="button" class="icon-btn" data-close aria-label="${esc(S.close)}">${icon('close')}</button></div>
    <form action="${prefix}/cart" method="post" id="CartDrawerForm" class="drawer__body" novalidate>
      ${c.item_count ? `${lines(c, '-d')}<p class="form-msg form-msg--error" data-cart-error role="alert" hidden></p>`
        : `<div class="cart-empty"><p class="h-section">${esc(S.empty)}</p><a class="btn btn--line" href="${prefix}/collections/all" data-close>${esc(S.continue)}</a></div>`}
    </form>
    ${c.item_count ? `<div class="drawer__foot">${summary(c, 'CartDrawerForm')}<a class="link-btn cart-drawer__page" href="${prefix}/cart">${esc(S.view)}</a></div>` : ''}</div>`;
  const pageHTML = (c) => `<section data-cart-page><header class="sec-head"><h1 class="h-display">${esc(S.title)}</h1></header>
    ${c.item_count ? `<div class="cart-page__grid" data-cart-root><form action="${prefix}/cart" method="post" id="CartForm" novalidate>${lines(c, '')}<p class="form-msg form-msg--error" data-cart-error role="alert" hidden></p></form>
      <aside class="cart-page__aside">${summary(c, 'CartForm')}<a class="link-btn" href="${prefix}/collections/all">${esc(S.continue)}</a></aside></div>`
      : `<div class="cart-empty"><p class="lede">${esc(S.empty)}</p><a class="btn btn--dark" href="${prefix}/collections/all">${esc(S.continue)}</a></div>`}</section>`;
  const paint = () => {
    const c = cart();
    const root = document.querySelector('#CartDrawer [data-cart-root]');
    if (root) { const d = new DOMParser().parseFromString(drawerHTML(c), 'text/html'); root.innerHTML = d.querySelector('[data-cart-root]').innerHTML; }
    const page = document.querySelector('[data-cart-page]');
    if (page) { const d = new DOMParser().parseFromString(pageHTML(c), 'text/html'); page.innerHTML = d.querySelector('[data-cart-page]').innerHTML; }
    document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = c.item_count; el.classList.toggle('is-empty', !c.item_count); });
  };
  const sectionsFor = (ids) => { const c = cart(); const o = {}; (ids || []).forEach((id) => { o[id] = id === 'cart-drawer' ? drawerHTML(c) : pageHTML(c); }); return o; };
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  const cartJSON = (extra = {}) => { const c = cart(); return { item_count: c.item_count, total_price: c.total_price, currency: 'EGP', items: c.items.map((x) => ({ id: x.id, quantity: x.qty })), ...extra }; };

  /* ---------- filters on the static collection pages ---------- */
  const cardHandle = (card) => { const a = card.querySelector('.card__title a'); const m = a && a.getAttribute('href').match(/\/products\/([^/?#]+)/); return m && decodeURIComponent(m[1]); };
  function applyFilters(doc, url) {
    const q = new URL(url, location.href).searchParams;
    const grid = doc.querySelector('[data-results-grid]'); if (!grid) return;
    const types = q.getAll('filter.p.product_type'); const colors = q.getAll('filter.v.option.اللون'); const avail = q.getAll('filter.v.availability');
    const gte = q.get('filter.v.price.gte') ? Number(q.get('filter.v.price.gte')) * 100 : 0; const lte = q.get('filter.v.price.lte') ? Number(q.get('filter.v.price.lte')) * 100 : Infinity;
    const sort = q.get('sort_by') || 'manual';
    const cards = Array.from(grid.querySelectorAll('[data-product-card]'));
    const keep = cards.filter((card) => { const p = P[cardHandle(card)]; if (!p) return true;
      return (!types.length || types.includes(p.type)) && (!colors.length || p.colors.some((c) => colors.includes(c))) && (!avail.length || avail.includes(p.available ? '1' : '0')) && ((gte === 0 && lte === Infinity) || (!p.ask && p.price >= gte && p.price <= lte)); });
    const val = (card) => { const x = P[cardHandle(card)] || { price: 0, title: '', created: 0 }; return x.ask ? { ...x, price: sort === 'price-ascending' ? Infinity : -1 } : x; };
    keep.sort((a, b) => sort === 'price-ascending' ? val(a).price - val(b).price : sort === 'price-descending' ? val(b).price - val(a).price : sort === 'title-ascending' ? val(a).title.localeCompare(val(b).title) : sort === 'created-descending' ? val(b).created - val(a).created : 0);
    cards.forEach((c) => c.remove()); grid.querySelectorAll('.empty').forEach((e) => e.remove());
    keep.forEach((c) => grid.appendChild(c));
    if (!keep.length) grid.insertAdjacentHTML('beforeend', `<div class="empty"><p>${esc(S.no_match)}</p><a class="btn btn--line" href="${url.split('?')[0]}" data-facet-link>${esc(S.clear)}</a></div>`);
    const cnt = doc.querySelector('[data-results-count]'); if (cnt) cnt.textContent = plural(S.count, keep.length);
    // set attributes, not only properties, so the state survives when the document is serialised
    doc.querySelectorAll('#FiltersDrawer input[type=checkbox]').forEach((i) => { const on = q.getAll(i.name).includes(i.value); i.checked = on; i.toggleAttribute('checked', on); });
    ['gte', 'lte'].forEach((k) => { const el = doc.querySelector(`#FiltersDrawer input[name="filter.v.price.${k}"]`); if (el) { const v = q.get(`filter.v.price.${k}`) || ''; el.value = v; el.setAttribute('value', v); } });
    const sel = doc.querySelector('#SortBy'); if (sel) { sel.value = sort; Array.from(sel.options).forEach((o) => o.toggleAttribute('selected', o.value === sort)); }
    const active = doc.querySelector('.facets__active');
    if (active) {
      const chips = []; const base = url.split('?')[0];
      const without = (name, value) => { const u = new URLSearchParams(q); const rest = u.getAll(name).filter((x) => x !== value); u.delete(name); rest.forEach((x) => u.append(name, x)); return `${base}?${u}`; };
      [['filter.p.product_type', types], ['filter.v.option.اللون', colors], ['filter.v.availability', avail]].forEach(([n, vals]) => vals.forEach((v) => {
        const label = n === 'filter.v.availability' ? (v === '1' ? S.in_stock : S.sold_out) : v;
        chips.push(`<a class="chip" href="${esc(without(n, v))}" data-facet-link>${esc(label)}${icon('close')}</a>`); }));
      if (gte || lte !== Infinity) { const u = new URLSearchParams(q); u.delete('filter.v.price.gte'); u.delete('filter.v.price.lte'); chips.push(`<a class="chip" href="${esc(`${base}?${u}`)}" data-facet-link>${money(gte)} – ${lte === Infinity ? '∞' : money(lte)}${icon('close')}</a>`); }
      active.innerHTML = chips.join('');
    }
    const badge = doc.querySelector('.facets__count'); const n = types.length + colors.length + avail.length + ((gte || lte !== Infinity) ? 1 : 0);
    const fbtn = doc.querySelector('[data-open="filters"]');
    if (badge) { if (n) badge.textContent = n; else badge.remove(); } else if (n && fbtn) fbtn.insertAdjacentHTML('beforeend', `<span class="facets__count">${n}</span>`);
  }

  /* ---------- predictive search ---------- */
  const match = (p, q) => { q = q.toLowerCase(); return p.title.toLowerCase().includes(q) || p.type.includes(q) || p.colors.some((c) => c.includes(q)) || (p.en || '').toLowerCase().includes(q); };
  const predictive = (q) => {
    const prods = D.products.filter((p) => match(p, q)).slice(0, 6);
    const cols = D.collections.filter((c) => c.title[L].toLowerCase().includes(q.toLowerCase()));
    if (!prods.length && !cols.length) return `<div class="pred" id="PredictiveSearchResults"><p class="pred__empty">${esc(S.no_results.replace('{{ terms }}', q))}</p></div>`;
    return `<div class="pred" id="PredictiveSearchResults"><div class="pred__grid">
      ${cols.length ? `<div class="pred__side"><p class="eyebrow">${esc(S.collections)}</p><ul role="list">${cols.map((c) => `<li><a href="${prefix}/collections/${c.handle}">${esc(c.title[L])}</a></li>`).join('')}</ul></div>` : ''}
      ${prods.length ? `<div class="pred__main"><p class="eyebrow">${esc(S.products)}</p><ul role="list" class="pred__products">${prods.map((p) => `<li><a class="pred__item" href="${prefix}${p.path}"><span class="pred__img"><img src="${p.image}" alt="" width="160" height="160" loading="lazy"></span><span class="pred__name">${esc(p.title)}</span><span class="pred__price">${p.ask ? esc(S.ask) : money(p.price)}</span></a></li>`).join('')}</ul></div>` : ''}
      </div><a class="link-btn pred__all" href="${prefix}/search?q=${encodeURIComponent(q)}">${esc(S.view_all.replace('{{ terms }}', q))}</a></div>`;
  };

  /* ---------- fetch interception ---------- */
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(input instanceof URL ? input.href : typeof input === 'string' ? input : input.url, location.href);
    const path = url.pathname;
    if (path.endsWith('/cart/add.js')) {
      const body = init.body instanceof FormData ? init.body : new FormData();
      const id = Number(body.get('id')); const qty = Number(body.get('quantity') || 1); const v = V[id];
      if (!v) return json({ status: 404, message: 'Cart Error', description: S.error }, 404);
      if (!v.available) return json({ status: 422, message: 'Cart Error', description: S.sold_out }, 422);
      const c = load(); const ex = c.find((l) => l.id === id); if (ex) ex.qty += qty; else c.push({ id, qty }); save(c);
      return json(cartJSON({ sections: sectionsFor(String(body.get('sections') || '').split(',').filter(Boolean)) }));
    }
    if (path.endsWith('/cart/change.js')) {
      const b = JSON.parse(init.body || '{}'); const c = load(); const i = Number(b.line) - 1;
      if (c[i]) { if (Number(b.quantity) <= 0) c.splice(i, 1); else c[i].qty = Number(b.quantity); } save(c);
      return json(cartJSON({ sections: sectionsFor(b.sections) }));
    }
    if (path.endsWith('/cart/update.js') || path.endsWith('/cart.js')) return json(cartJSON());
    if (path.endsWith('/search/suggest')) return new Response(predictive(url.searchParams.get('q') || ''), { headers: { 'Content-Type': 'text/html' } });
    if (url.searchParams.has('section_id') && /\/collections\//.test(path)) {
      const page = url.pathname.replace(/\/?$/, '/');
      const html = await (await realFetch(page)).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const clean = new URL(url); clean.searchParams.delete('section_id');
      applyFilters(doc, clean.pathname + clean.search);
      return new Response(doc.documentElement.outerHTML, { headers: { 'Content-Type': 'text/html' } });
    }
    return realFetch(input, init);
  };

  /* ---------- forms that need a real store ---------- */
  document.addEventListener('submit', (e) => {
    const f = e.target; const sub = e.submitter;
    if (sub && sub.name === 'checkout') { e.preventDefault(); e.stopImmediatePropagation(); window.theme && window.theme.toast(S.checkout_preview); return; }
    const type = f.querySelector('input[name="form_type"]'); const t = type && type.value;
    if (t === 'localization') { e.preventDefault(); e.stopImmediatePropagation();
      const lang = sub && sub.value; let rt = (f.querySelector('input[name="return_to"]') || {}).value || '/'; if (B && rt.startsWith(B)) rt = rt.slice(B.length) || '/'; rt = rt.replace(/^\/en(?=\/|$)/, '') || '/';
      location.href = `${B}${lang === 'en' ? '/en' : ''}${rt === '/' ? '/' : rt.replace(/\/?$/, '/')}`; return; }
    if (t === 'customer') { e.preventDefault(); e.stopImmediatePropagation(); window.theme && window.theme.toast(S.newsletter_preview); }
  }, true);

  /* ---------- first paint ---------- */
  document.addEventListener('DOMContentLoaded', async () => {
    paint();
    const qs = new URLSearchParams(location.search);
    if (document.querySelector('[data-results-grid]') && [...qs.keys()].some((k) => k.startsWith('filter.') || k === 'sort_by')) applyFilters(document, location.pathname + location.search);
    const sp = document.querySelector('.search-page');
    if (sp && qs.get('q')) {
      const q = qs.get('q');
      const html = await (await realFetch(`${prefix}/collections/all/`)).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const cards = Array.from(doc.querySelectorAll('[data-results-grid] [data-product-card]')).filter((c) => { const p = P[cardHandle(c)]; return p && match(p, q); });
      sp.querySelector('.h-display').textContent = S.results_for.replace('{{ terms }}', q);
      const input = sp.querySelector('input[type=search]'); if (input) input.value = q;
      sp.insertAdjacentHTML('beforeend', `<div class="product-grid product-grid--4" data-results-grid></div>`);
      const grid = sp.querySelector('[data-results-grid]');
      if (cards.length) cards.forEach((c) => { c.classList.add('is-in'); grid.appendChild(c); });
      else grid.innerHTML = `<div class="empty"><p>${esc(S.no_results.replace('{{ terms }}', q))}</p></div>`;
    }
  });
})();
