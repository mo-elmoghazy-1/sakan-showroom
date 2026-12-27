/* WOOD DECOR — shared behaviour. No dependencies. */
(() => {
  const T = window.theme || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const sectionIdOf = (el) => { const s = el && el.closest('.shopify-section'); return s ? s.id.replace('shopify-section-', '') : null; };
  T.utils = { $, $$, debounce, reduce, sectionIdOf };

  /* ---------- toast ---------- */
  const toastEl = $('[data-toast]');
  let toastT;
  T.toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 3200);
  };

  /* ---------- dialogs (drawers, search, filters, zoom) ---------- */
  const openDialog = (d, opener) => {
    if (!d || d.open) return;
    d._opener = opener || document.activeElement;
    d.showModal();
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
    document.documentElement.style.overflow = 'hidden';
    if (opener) opener.setAttribute('aria-expanded', 'true');
    const focusable = d.querySelector('[data-predictive-input], input[type="search"], [autofocus]');
    if (focusable) setTimeout(() => focusable.focus(), 60);
  };
  const closeDialog = (d) => {
    if (!d || !d.open) return;
    d.classList.remove('is-open');
    const done = () => { d.close(); document.documentElement.style.overflow = ''; if (d._opener) { d._opener.setAttribute('aria-expanded', 'false'); d._opener.focus?.(); } };
    if (reduce()) done(); else setTimeout(done, 420);
  };
  T.openDrawer = (name, opener) => openDialog($(`[data-drawer="${name}"]`), opener);
  T.closeDialog = closeDialog;

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open]');
    if (opener) {
      const name = opener.dataset.open;
      if (name === 'cart-drawer' && document.querySelector('[data-cart-page]')) return; // on the cart page, go to the page
      e.preventDefault(); T.openDrawer(name, opener); return;
    }
    const closer = e.target.closest('[data-close]');
    if (closer && closer.closest('dialog')) {
      if (closer.tagName === 'A' && closer.getAttribute('href')) return;
      e.preventDefault(); closeDialog(closer.closest('dialog')); return;
    }
    if (e.target.tagName === 'DIALOG' && e.target.open) closeDialog(e.target); // click on backdrop
  });
  $$('dialog').forEach((d) => d.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(d); }));

  /* ---------- header ---------- */
  const header = $('[data-header]');
  if (header) {
    const transparent = document.body.classList.contains('has-transparent-header');
    let lastY = scrollY;
    const onScroll = () => {
      const y = scrollY;
      const anyMega = header.querySelector('.nav-item.is-open');
      header.classList.toggle('is-clear', transparent && y < 40 && !anyMega);
      if (header.hasAttribute('data-sticky')) {
        header.classList.toggle('is-hidden', y > 420 && y > lastY + 4 && !anyMega);
        if (y < lastY - 4) header.classList.remove('is-hidden');
      }
      lastY = y;
    };
    onScroll(); addEventListener('scroll', onScroll, { passive: true });

    const items = $$('.nav-item.has-mega', header);
    const setOpen = (item, open) => {
      item.classList.toggle('is-open', open);
      const btn = item.querySelector('[data-mega-toggle]'); if (btn) btn.setAttribute('aria-expanded', String(open));
      onScroll();
    };
    items.forEach((item) => {
      const btn = item.querySelector('[data-mega-toggle]');
      let t;
      btn.addEventListener('click', () => { const o = !item.classList.contains('is-open'); items.forEach((i) => setOpen(i, false)); setOpen(item, o); });
      item.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) { clearTimeout(t); items.forEach((i) => i !== item && setOpen(i, false)); setOpen(item, true); } });
      item.addEventListener('mouseleave', () => { if (matchMedia('(hover: hover)').matches) t = setTimeout(() => setOpen(item, false), 160); });
      item.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setOpen(item, false); btn.focus(); } });
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.nav-item.has-mega')) items.forEach((i) => setOpen(i, false)); });
  }

  /* ---------- reveal on scroll ---------- */
  if ('IntersectionObserver' in window && document.body.classList.contains('anim') && !reduce()) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target; const sibs = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
        const i = Math.max(0, sibs.indexOf(el));
        el.style.setProperty('--rd', `${Math.min(i, 6) * 0.08}s`);
        el.classList.add('is-in'); io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    T.observeReveal = (root = document) => $$('.reveal:not(.is-in)', root).forEach((el) => io.observe(el));
  } else {
    T.observeReveal = (root = document) => $$('.reveal', root).forEach((el) => el.classList.add('is-in'));
  }
  T.observeReveal();

  /* ---------- cart ---------- */
  const cartSections = () => {
    const ids = ['cart-drawer'];
    const page = $('[data-cart-page]'); const pid = sectionIdOf(page); if (pid) ids.push(pid);
    return ids;
  };
  const applyCartSections = (sections) => {
    if (!sections) return;
    Object.entries(sections).forEach(([id, html]) => {
      if (!html) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      if (id === 'cart-drawer') {
        const fresh = doc.querySelector('[data-cart-root]'); const cur = $('#CartDrawer [data-cart-root]');
        if (fresh && cur) cur.innerHTML = fresh.innerHTML;
      } else {
        const fresh = doc.querySelector('[data-cart-page]'); const cur = $('[data-cart-page]');
        if (fresh && cur) cur.innerHTML = fresh.innerHTML;
      }
    });
  };
  const setCount = (n) => {
    $$('[data-cart-count-label]').forEach((el) => { const f = T.strings.cartCount; if (!f) return; const s = n === 0 ? f[0] : n === 1 ? f[1] : n === 2 ? f[2] : (n % 100 >= 3 && n % 100 <= 10) ? f[3] : f[4]; el.textContent = s.replace(/\d+/, n); });
    $$('[data-cart-count]').forEach((el) => { el.textContent = n; el.classList.toggle('is-empty', !n); el.classList.remove('bump'); void el.offsetWidth; if (n) el.classList.add('bump'); });
  };
  const refreshCount = () => fetch(`${T.routes.cart}.js`, { headers: { Accept: 'application/json' } }).then((r) => r.json()).then((c) => setCount(c.item_count)).catch(() => {});

  // Add to cart: any form with data-ajax-add (cards and product page)
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('form[data-ajax-add]');
    if (!form) return;
    e.preventDefault();
    const btns = $$('[data-add-btn]', document).filter((b) => b.form === form || form.contains(b));
    const errEl = form.querySelector('[data-form-error]') || form.parentElement.querySelector('[data-form-error]');
    btns.forEach((b) => { b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true'); });
    if (errEl) errEl.hidden = true;
    try {
      const fd = new FormData(form);
      fd.append('sections', cartSections().join(','));
      fd.append('sections_url', location.pathname);
      const res = await fetch(`${T.routes.cartAdd}.js`, { method: 'POST', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, body: fd });
      const data = await res.json();
      if (!res.ok || data.status) throw new Error(data.description || data.message || T.strings.error);
      applyCartSections(data.sections);
      await refreshCount();
      document.dispatchEvent(new CustomEvent('cart:added', { detail: data }));
      T.openDrawer('cart-drawer');
    } catch (err) {
      if (errEl) { errEl.textContent = err.message; errEl.hidden = false; } else T.toast(err.message || T.strings.error);
    } finally {
      btns.forEach((b) => { b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); });
    }
  });

  // Quantity changes and removals in the drawer and on the cart page
  const changeLine = async (lineEl, qty) => {
    const root = lineEl.closest('[data-cart-root], [data-cart-page]');
    const errEl = root && root.querySelector('[data-cart-error]');
    lineEl.classList.add('is-busy');
    try {
      const res = await fetch(`${T.routes.cartChange}.js`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ line: Number(lineEl.dataset.line), quantity: Math.max(0, qty), sections: cartSections(), sections_url: location.pathname })
      });
      const data = await res.json();
      if (!res.ok || data.status) throw new Error(data.description || data.message || T.strings.error);
      applyCartSections(data.sections);
      setCount(data.item_count);
      if (data.errors) T.toast(typeof data.errors === 'string' ? data.errors : T.strings.error);
    } catch (err) {
      lineEl.classList.remove('is-busy');
      if (errEl) { errEl.textContent = err.message; errEl.hidden = false; } else T.toast(err.message);
    }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-line-change]');
    if (!b) return;
    e.preventDefault(); changeLine(b.closest('[data-line]'), Number(b.dataset.lineChange));
  });
  document.addEventListener('change', (e) => {
    const input = e.target.closest('[data-line-input]');
    if (input) changeLine(input.closest('[data-line]'), Number(input.value));
    const note = e.target.closest('[data-cart-note]');
    if (note) fetch(`${T.routes.cartUpdate}.js`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: note.value }) });
  });

  /* ---------- product cards: colour swatches ---------- */
  document.addEventListener('click', (e) => {
    const sw = e.target.closest('[data-swatch]');
    if (!sw) return;
    e.preventDefault();
    const card = sw.closest('[data-product-card]');
    $$('[data-swatch]', card).forEach((s) => { s.classList.toggle('is-on', s === sw); s.setAttribute('aria-pressed', String(s === sw)); });
    const img = card.querySelector('[data-card-img]');
    if (img && sw.dataset.img) { img.removeAttribute('srcset'); img.src = sw.dataset.img; }
    const vin = card.querySelector('[data-card-variant]');
    if (vin && sw.dataset.variantId) vin.value = sw.dataset.variantId;
    const add = card.querySelector('.card__add [data-add-btn]');
    if (add) add.disabled = sw.dataset.available === 'false';
  });

  /* ---------- rails ---------- */
  $$('[data-rail]').forEach((rail) => {
    const track = rail.querySelector('[data-rail-track]');
    const prev = rail.querySelector('[data-rail-prev]'); const next = rail.querySelector('[data-rail-next]');
    if (!track || !prev || !next) return;
    const rtl = document.documentElement.dir === 'rtl';
    const step = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 24 : 300);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2; const x = Math.abs(track.scrollLeft);
      prev.disabled = x <= 2; next.disabled = x >= max;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: (rtl ? 1 : -1) * step(), behavior: 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: (rtl ? -1 : 1) * step(), behavior: 'smooth' }));
    track.addEventListener('scroll', debounce(update, 60), { passive: true }); update();
  });

  /* ---------- predictive search ---------- */
  const pForm = $('[data-predictive-form]');
  if (pForm) {
    const input = pForm.querySelector('[data-predictive-input]');
    const out = $('[data-predictive-results]');
    let ctrl;
    const run = debounce(async () => {
      const q = input.value.trim();
      if (!q) { out.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); return; }
      ctrl?.abort(); ctrl = new AbortController();
      try {
        const url = `${T.routes.predictiveSearch}?q=${encodeURIComponent(q)}&resources[type]=product,collection,query&resources[limit]=6&resources[options][fields]=title,product_type,variants.title,tag&section_id=predictive-search`;
        const res = await fetch(url, { signal: ctrl.signal });
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const r = doc.querySelector('#PredictiveSearchResults');
        out.innerHTML = r ? r.outerHTML : '';
        input.setAttribute('aria-expanded', r ? 'true' : 'false');
      } catch (err) { if (err.name !== 'AbortError') out.innerHTML = ''; }
    }, 220);
    input.addEventListener('input', run);
  }

  /* ---------- collection & search filters (native Shopify filtering) ---------- */
  const resultsSection = $('[data-results-section]');
  if (resultsSection) {
    const sid = sectionIdOf(resultsSection);
    const render = async (url, push = true) => {
      const u = new URL(url, location.origin);
      resultsSection.classList.add('is-loading');
      const fetchUrl = new URL(u); fetchUrl.searchParams.set('section_id', sid);
      try {
        const html = await (await fetch(fetchUrl)).text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const fresh = doc.querySelector('[data-results-section]');
        const openDrawer = $('#FiltersDrawer[open]');
        if (fresh) {
          // keep the filters drawer open while the visitor is still choosing
          const keepOpen = !!openDrawer; const openKeys = $$('#FiltersDrawer details[open] summary').map((s) => s.textContent.trim());
          if (keepOpen) { openDrawer.classList.remove('is-open'); openDrawer.close(); document.documentElement.style.overflow = ''; }
          resultsSection.innerHTML = fresh.innerHTML;
          bindFacets();
          if (keepOpen) {
            const d = $('#FiltersDrawer'); d.showModal(); d.classList.add('is-open'); document.documentElement.style.overflow = 'hidden';
            $$('#FiltersDrawer details', resultsSection).forEach((det) => { det.open = openKeys.includes(det.querySelector('summary').textContent.trim()); });
          }
          T.observeReveal(resultsSection);
        }
        u.searchParams.delete('section_id');
        if (push) history.pushState({ facets: true }, '', u.pathname + u.search);
      } catch (e) { location.href = u.toString(); }
      finally { resultsSection.classList.remove('is-loading'); }
    };
    const urlFromForm = (form) => {
      const fd = new FormData(form); const p = new URLSearchParams();
      for (const [k, v] of fd.entries()) if (v !== '') p.append(k, v);
      return `${form.getAttribute('action')}?${p.toString()}`;
    };
    function bindFacets() {
      const form = $('[data-facets-form]', resultsSection);
      if (!form) return;
      const go = () => render(urlFromForm(form));
      const goSoon = debounce(go, 600);
      $$('[data-facet-input]', form).forEach((inp) => {
        inp.addEventListener(inp.type === 'number' ? 'input' : 'change', inp.type === 'number' ? goSoon : go);
      });
      form.addEventListener('submit', (e) => { e.preventDefault(); go(); });
    }
    resultsSection.addEventListener('click', (e) => {
      const a = e.target.closest('[data-facet-link]');
      if (a) { e.preventDefault(); render(a.href); return; }
      const more = e.target.closest('[data-load-more]');
      if (more) {
        e.preventDefault(); more.classList.add('is-loading');
        const u = new URL(more.href); u.searchParams.set('section_id', sid);
        fetch(u).then((r) => r.text()).then((html) => {
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const grid = $('[data-results-grid]', resultsSection); const fresh = doc.querySelector('[data-results-grid]');
          if (fresh && grid) { Array.from(fresh.children).forEach((c) => grid.appendChild(c)); }
          const pager = $('[data-pager]', resultsSection); const fp = doc.querySelector('[data-pager]');
          if (pager) { if (fp) pager.replaceWith(fp); else pager.remove(); }
          T.observeReveal(resultsSection);
        }).catch(() => { location.href = more.href; });
      }
    });
    addEventListener('popstate', () => render(location.href, false));
    bindFacets();
  }

  /* ---------- brand statement: the words light up while you scroll ---------- */
  $$('[data-manifesto]').forEach((sec) => {
    const el = $('[data-words]', sec);
    if (!el || reduce() || !document.body.classList.contains('anim')) return;
    const text = el.textContent.trim();
    const sr = document.createElement('span'); sr.className = 'visually-hidden'; sr.textContent = text;
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    text.split(/\s+/).forEach((w) => { const s = document.createElement('span'); s.className = 'mw'; s.textContent = w; vis.append(s, ' '); });
    el.textContent = ''; el.append(sr, vis); el.classList.add('is-split');
    const words = $$('.mw', vis);
    let lit = -1; let ticking = false;
    const upd = () => {
      ticking = false;
      const r = el.getBoundingClientRect(); const vh = innerHeight;
      const start = vh * 0.85; const end = vh * 0.4;
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height)));
      const n = Math.round(p * words.length);
      if (n !== lit) { words.forEach((w, i) => w.classList.toggle('is-lit', i < n)); lit = n; }
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); upd();
  });

  /* ---------- product spotlight: colours change slowly on their own ---------- */
  $$('[data-spotlight]').forEach((sec) => {
    const figs = $$('[data-spot-fig]', sec); const picks = $$('[data-spot-pick]', sec); const stage = $('[data-spot-stage]', sec);
    const DUR = 3800; sec.style.setProperty('--spot-dur', `${DUR}ms`);
    let i = 0; let timer = null; let visible = false; let hold = false; let chosen = false;
    const running = () => visible && !hold && !chosen && figs.length > 1 && !reduce();
    const show = (k) => {
      i = k;
      figs.forEach((f, j) => f.classList.toggle('is-on', j === k));
      picks.forEach((b, j) => { b.classList.toggle('is-on', j === k); b.setAttribute('aria-pressed', String(j === k)); b.classList.toggle('is-timing', false); });
      if (picks[k] && running()) { void picks[k].offsetWidth; picks[k].classList.add('is-timing'); }
    };
    const loop = () => {
      clearTimeout(timer);
      if (!running()) { picks.forEach((b) => b.classList.toggle('is-timing', false)); return; }
      timer = setTimeout(() => { show((i + 1) % figs.length); loop(); }, DUR);
    };
    const restart = () => { show(i); loop(); };
    picks.forEach((b) => b.addEventListener('click', () => { chosen = true; show(Number(b.dataset.spotPick)); loop(); }));
    sec.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hold = true; loop(); } });
    sec.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hold = false; restart(); } });
    sec.addEventListener('focusin', () => { hold = true; loop(); });
    sec.addEventListener('focusout', () => { hold = false; restart(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { visible = en[0].isIntersecting; restart(); }, { threshold: 0.35 }).observe(sec);
    }
    if (stage && !reduce()) {
      let ticking = false;
      const upd = () => { ticking = false; const r = stage.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))); stage.style.setProperty('--p', p.toFixed(3)); };
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
    }
  });

  /* ---------- craftsmanship list ---------- */
  $$('[data-craft]').forEach((sec) => {
    const items = $$('[data-craft-item]', sec); const figs = $$('[data-craft-fig]', sec);
    const set = (i) => { items.forEach((it, k) => it.classList.toggle('is-on', k === i)); figs.forEach((f, k) => f.classList.toggle('is-on', k === i)); };
    items.forEach((it, i) => {
      it.addEventListener('mouseenter', () => matchMedia('(hover: hover)').matches && set(i));
      it.addEventListener('focus', () => set(i));
      it.addEventListener('click', () => set(i));
    });
  });

  /* ---------- quantity steppers (product page) ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qty-minus], [data-qty-plus]');
    if (!b) return;
    const input = b.closest('[data-qty]').querySelector('input');
    const v = Math.max(1, (Number(input.value) || 1) + (b.hasAttribute('data-qty-plus') ? 1 : -1));
    input.value = v; input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  /* ---------- related products (Shopify recommendations) ---------- */
  $$('[data-recs]').forEach((el) => {
    if (el.children.length) return;
    const io = new IntersectionObserver((en) => {
      if (!en[0].isIntersecting) return; io.disconnect();
      fetch(el.dataset.url).then((r) => r.text()).then((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html'); const fresh = doc.querySelector('[data-recs]');
        if (fresh && fresh.innerHTML.trim()) { el.innerHTML = fresh.innerHTML; T.observeReveal(el); }
      }).catch(() => {});
    }, { rootMargin: '400px' });
    io.observe(el);
  });

  /* ---------- an image that fails to load gets one more try, then hides its broken icon ---------- */
  const retryImg = (img) => {
    if (img.dataset.retried) { if (/[?&]r=\d/.test(img.src)) img.classList.add('is-failed'); return; }
    img.dataset.retried = '1';
    const url = img.currentSrc || img.src; if (!url) return;
    setTimeout(() => { img.removeAttribute('srcset'); img.src = url + (url.includes('?') ? '&' : '?') + 'r=' + Date.now(); }, 800);
  };
  $$('img').forEach((img) => {
    img.addEventListener('error', () => retryImg(img));
    img.addEventListener('load', () => img.classList.remove('is-failed'));
    if (img.complete && img.naturalWidth === 0 && (img.currentSrc || img.src)) retryImg(img);
  });

  /* ---------- quiet WhatsApp button: after scroll, never over the footer or the product's own ask ---------- */
  const wa = document.querySelector('[data-wa-float]');
  if (wa) {
    const ask = document.querySelector('[data-wa-ask]');
    const foot = document.querySelector('.site-footer');
    let past = false, footIn = false, askIn = false;
    const sync = () => { wa.classList.toggle('is-on', past && !footIn && !askIn); };
    const onScroll = () => { const p = window.scrollY > window.innerHeight * 0.6; if (p !== past) { past = p; sync(); } };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    if ('IntersectionObserver' in window) {
      if (foot) new IntersectionObserver((en) => { footIn = en[0].isIntersecting; sync(); }).observe(foot);
      if (ask) new IntersectionObserver((en) => { askIn = en[0].isIntersecting; sync(); }, { rootMargin: '0px 0px 200px 0px' }).observe(ask);
    }
  }


  /* ---------- tree rings around section numbers ---------- */
  const RINGS = 'M6.3 0.0 6.1 0.9 5.7 1.7 5.3 2.5 4.8 3.2 4.2 3.9 3.4 4.4 2.6 4.7 1.7 5.0 0.9 5.1 0.0 5.3 -0.9 5.5 -1.9 5.5 -2.9 5.3 -3.8 4.9 -4.5 4.2 -5.0 3.4 -5.3 2.5 -5.5 1.7 -5.7 0.8 -5.9 0.0 -5.9 -0.9 -5.7 -1.7 -5.4 -2.5 -4.8 -3.3 -4.2 -3.9 -3.5 -4.5 -2.8 -5.0 -1.9 -5.4 -1.0 -5.7 -0.0 -5.7 0.9 -5.4 1.8 -5.1 2.5 -4.6 3.3 -4.2 4.1 -3.8 4.9 -3.3 5.6 -2.7 6.1 -1.8 6.3 -0.9Z|M11.5 0.0 11.1 1.6 10.4 3.2 9.7 4.6 8.8 5.9 7.6 7.1 6.3 8.0 4.7 8.7 3.2 9.1 1.6 9.5 0.0 9.8 -1.7 10.1 -3.6 10.2 -5.4 9.8 -7.0 9.0 -8.3 7.7 -9.2 6.2 -9.7 4.6 -10.1 3.1 -10.4 1.5 -10.7 0.0 -10.7 -1.6 -10.4 -3.2 -9.8 -4.6 -8.8 -5.9 -7.7 -7.1 -6.4 -8.2 -5.0 -9.2 -3.5 -10.0 -1.8 -10.5 -0.0 -10.5 1.7 -10.0 3.3 -9.3 4.7 -8.6 6.1 -7.8 7.5 -7.0 9.0 -6.1 10.3 -4.9 11.2 -3.4 11.6 -1.7Z|M17.2 0.0 16.5 2.4 15.6 4.7 14.4 6.8 13.1 8.8 11.4 10.6 9.4 12.0 7.1 13.0 4.8 13.7 2.4 14.3 0.0 14.8 -2.6 15.2 -5.4 15.3 -8.1 14.8 -10.6 13.5 -12.5 11.6 -13.7 9.3 -14.5 6.9 -15.1 4.6 -15.6 2.3 -16.0 0.0 -16.0 -2.4 -15.6 -4.7 -14.6 -6.9 -13.2 -8.9 -11.5 -10.7 -9.6 -12.3 -7.6 -13.8 -5.3 -15.1 -2.7 -15.8 -0.0 -15.8 2.6 -15.1 4.9 -14.1 7.1 -12.9 9.2 -11.7 11.3 -10.5 13.5 -9.1 15.4 -7.3 16.8 -5.1 17.3 -2.6Z|M22.8 0.0 21.9 3.2 20.7 6.2 19.2 9.1 17.4 11.8 15.2 14.1 12.5 16.0 9.5 17.4 6.4 18.4 3.3 19.1 0.0 19.8 -3.5 20.4 -7.2 20.5 -10.9 19.8 -14.1 18.1 -16.6 15.5 -18.3 12.4 -19.3 9.2 -20.0 6.1 -20.7 3.0 -21.2 0.0 -21.2 -3.1 -20.6 -6.2 -19.3 -9.2 -17.5 -11.8 -15.3 -14.2 -12.9 -16.5 -10.1 -18.5 -7.0 -20.2 -3.6 -21.1 -0.0 -21.2 3.5 -20.3 6.6 -18.9 9.5 -17.3 12.2 -15.7 15.1 -14.1 18.0 -12.1 20.5 -9.7 22.2 -6.7 23.0 -3.4Z|M28.8 0.0 27.7 4.1 26.2 7.9 24.4 11.5 22.1 15.0 19.4 18.0 16.0 20.5 12.2 22.3 8.2 23.5 4.2 24.5 0.0 25.4 -4.4 26.1 -9.2 26.2 -13.8 25.3 -18.0 23.0 -21.1 19.7 -23.2 15.7 -24.5 11.6 -25.4 7.7 -26.2 3.9 -26.8 0.0 -26.9 -4.0 -26.2 -7.9 -24.6 -11.6 -22.3 -15.0 -19.5 -18.1 -16.4 -21.0 -13.0 -23.7 -9.0 -25.8 -4.6 -27.0 -0.0 -27.1 4.4 -26.0 8.4 -24.1 12.1 -22.0 15.6 -20.0 19.2 -17.9 22.8 -15.4 26.0 -12.3 28.2 -8.5 29.1 -4.3Z|M35.3 0.0 34.0 5.0 32.2 9.7 30.0 14.2 27.3 18.5 23.9 22.3 19.8 25.3 15.1 27.6 10.2 29.1 5.2 30.3 0.0 31.5 -5.5 32.3 -11.3 32.4 -17.1 31.2 -22.1 28.3 -26.0 24.1 -28.5 19.2 -30.0 14.2 -31.1 9.4 -32.0 4.7 -32.8 0.0 -33.0 -4.9 -32.2 -9.7 -30.3 -14.3 -27.5 -18.6 -24.1 -22.4 -20.3 -26.0 -16.1 -29.3 -11.2 -32.0 -5.7 -33.5 -0.0 -33.5 5.5 -32.1 10.4 -29.8 14.9 -27.2 19.2 -24.6 23.6 -21.9 28.0 -18.9 31.8 -15.1 34.5 -10.4 35.6 -5.2Z|M41.8 0.0 40.3 5.9 38.2 11.6 35.7 16.9 32.6 22.0 28.6 26.6 23.7 30.3 18.1 33.0 12.2 34.8 6.2 36.3 0.0 37.5 -6.6 38.5 -13.5 38.5 -20.3 37.0 -26.2 33.6 -30.7 28.6 -33.6 22.7 -35.4 16.8 -36.7 11.1 -37.8 5.6 -38.8 0.0 -39.1 -5.8 -38.2 -11.5 -36.0 -17.1 -32.7 -22.1 -28.8 -26.7 -24.3 -31.1 -19.2 -35.0 -13.3 -38.2 -6.8 -40.0 -0.0 -40.0 6.5 -38.3 12.4 -35.4 17.7 -32.2 22.7 -29.1 27.9 -25.9 33.1 -22.3 37.6 -17.8 40.8 -12.3 42.1 -6.2Z|M47.8 0.0 46.2 6.8 43.9 13.3 41.0 19.4 37.5 25.3 32.9 30.6 27.3 34.9 20.8 38.0 14.0 40.1 7.1 41.7 0.0 43.1 -7.5 44.2 -15.4 44.1 -23.2 42.3 -29.9 38.3 -35.0 32.6 -38.3 25.9 -40.3 19.1 -41.8 12.6 -43.2 6.4 -44.4 0.0 -44.8 -6.6 -43.8 -13.2 -41.4 -19.6 -37.7 -25.5 -33.1 -30.8 -28.0 -35.8 -22.1 -40.4 -15.4 -44.0 -7.8 -46.0 -0.0 -46.0 7.5 -43.9 14.2 -40.6 20.2 -36.8 25.9 -33.2 31.8 -29.6 37.7 -25.4 42.8 -20.3 46.5 -14.1 48.1 -7.1Z';
  const nums = $$('.eyebrow .num');
  if (nums.length) {
    const sp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sp.setAttribute('aria-hidden', 'true'); sp.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    sp.innerHTML = `<symbol id="wd-rings" viewBox="-50 -50 100 100">${RINGS.split('|').slice(2).map((d, i) => `<path d="${d}" vector-effect="non-scaling-stroke" opacity="${(1 - i * 0.08).toFixed(2)}"/>`).join('')}</symbol>`;
    document.body.prepend(sp);
    nums.forEach((n) => { if (n.querySelector('.rings')) return; const t = n.textContent.trim(); if (!t) return; n.innerHTML = `<span class="num__t"><svg class="rings" aria-hidden="true" focusable="false"><use href="#wd-rings"/></svg>${t}</span>`; });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-grown'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
      nums.forEach((n) => io.observe(n));
    } else nums.forEach((n) => n.classList.add('is-grown'));
  }

  /* ---------- leaf shade: fade in once, pause off screen ---------- */
  const shades = $$('[data-leafshade]');
  if (shades.length) {
    if ('IntersectionObserver' in window) {
      const io2 = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) e.target.classList.add('is-lit'); e.target.classList.toggle('is-paused', !e.isIntersecting); }), { rootMargin: '80px 0px' });
      shades.forEach((s) => io2.observe(s));
    } else shades.forEach((s) => s.classList.add('is-lit'));
    document.addEventListener('visibilitychange', () => shades.forEach((s) => s.classList.toggle('is-paused', document.hidden)));
  }


  /* ---------- cards: a soft press on touch, then the product opens ---------- */
  const unpress = () => $$('.card.is-pressed').forEach((c) => setTimeout(() => c.classList.toggle('is-pressed', false), 160));
  document.addEventListener('pointerdown', (e) => { const c = e.target.closest('[data-product-card]'); if (c && !e.target.closest('button, form, .card__swatches')) c.classList.add('is-pressed'); }, { passive: true });
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, unpress, { passive: true }));
  window.addEventListener('pageshow', unpress);

  window.theme = T;
})();
