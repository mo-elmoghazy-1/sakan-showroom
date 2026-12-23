/* WOOD DECOR — virtual showroom.
   Real room photographs moved like a camera: a slow drift while you look, a push through the doorway when
   you walk to the next room, a glide onto the piece you open and an exact return to where you stood.
   No WebGL and no libraries, so it opens fast on any phone. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
  const EASE_CAM = 'cubic-bezier(.65,.05,.25,1)';
  const AR_DEFAULT = 1417 / 850;

  const parseTransform = (el) => {
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform);
    return `translate(${m.m41}px, ${m.m42}px) scale(${m.a})`;
  };
  const move = (el, to, ms, easing = EASE_CAM) => new Promise((res) => {
    const from = parseTransform(el);
    el.getAnimations().forEach((a) => a.cancel());
    el.style.transform = to;
    if (reduce() || !el.animate) return res();
    const a = el.animate([{ transform: from }, { transform: to }], { duration: ms, easing });
    a.onfinish = a.oncancel = () => res();
  });

  class Showroom {
    constructor(root) {
      this.root = root;
      this.stage = $('[data-stage]', root);
      this.panel = $('[data-panel]', root);
      this.panelBody = $('[data-panel-body]', root);
      this.tpl = $('[data-panel-template]', root);
      this.overview = $('[data-overview]', root);
      this.hint = $('[data-hint]', root);
      this.products = JSON.parse(($('[data-showroom-products]', root) || {}).textContent || '{}');
      this.str = JSON.parse(($('[data-showroom-strings]', root) || {}).textContent || '{}');
      this.rooms = $$('.vs-room', root).map((el) => ({
        id: el.dataset.room, el, frame: $('[data-frame]', el), cam: $('[data-cam]', el), photo: $('[data-photo]', el),
        fx: Number(el.dataset.fx || 50), fy: Number(el.dataset.fy || 60), ar: AR_DEFAULT, pan: 0
      }));
      if (!this.rooms.length) return;
      this.current = this.rooms.find((r) => r.el.classList.contains('is-current')) || this.rooms[0];
      this.current.el.classList.add('is-current');
      this.focused = null; this.busy = false;
      this.rooms.forEach((r) => this.watchPhoto(r));
      this.loadPhoto(this.current, true);
      this.bind();
      this.layoutAll();
      new ResizeObserver(() => { this.layoutAll(); if (this.focused) this.refocus(); }).observe(root);
      this.syncHud();
      this.deepLink();
      this.intro();
      // warm the neighbouring rooms once the first one is on screen
      setTimeout(() => this.rooms.forEach((r) => this.loadPhoto(r)), 1800);
    }

    /* ---------- photos & framing ---------- */
    watchPhoto(r) {
      const img = r.photo && r.photo.tagName === 'IMG' ? r.photo : null;
      if (!img) return;
      const set = () => { if (img.naturalWidth) { r.ar = img.naturalWidth / img.naturalHeight; this.layout(r); } };
      if (img.complete) set(); else img.addEventListener('load', set, { once: true });
    }
    loadPhoto(r, eager = false) {
      const img = r.photo && r.photo.tagName === 'IMG' ? r.photo : null;
      if (!img) return Promise.resolve();
      img.loading = 'eager'; if (eager) img.fetchPriority = 'high';
      return (img.decode ? img.decode() : Promise.resolve()).catch(() => {});
    }
    frameOf(r) {
      const w = this.root.clientWidth || 1; const h = this.root.clientHeight || 1;
      let fw = w; let fh = w / r.ar; if (fh < h) { fh = h; fw = h * r.ar; }
      const left = clamp(w / 2 - fw * (r.fx / 100) + r.pan, w - fw, 0);
      const top = clamp(h / 2 - fh * (r.fy / 100), h - fh, 0);
      return { left, top, width: fw, height: fh, w, h };
    }
    layout(r) {
      const f = this.frameOf(r);
      Object.assign(r.frame.style, { left: `${f.left}px`, top: `${f.top}px`, width: `${f.width}px`, height: `${f.height}px` });
      if (r === this.current) this.stage.classList.toggle('can-pan', f.width > f.w + 4 && !this.focused);
    }
    layoutAll() { this.rooms.forEach((r) => this.layout(r)); }

    /* ---------- walking between rooms ---------- */
    async goTo(id, from) {
      const next = this.rooms.find((r) => r.id === id);
      if (!next || next === this.current || this.busy) return;
      this.busy = true; this.hideHint();
      if (this.focused) await this.unfocus(true);
      this.closeOverview();
      this.root.classList.add('is-walking');
      await this.loadPhoto(next, true);
      const prev = this.current;
      this.layout(next);
      prev.el.classList.add('is-leaving'); prev.el.classList.remove('is-current');
      next.el.classList.add('is-current');
      this.current = next; this.syncHud();
      const d = reduce() ? 1 : 1250;
      const ox = from ? `${from.x}%` : '50%'; const oy = from ? `${from.y}%` : '50%';
      prev.frame.style.transformOrigin = `${ox} ${oy}`;
      const a1 = prev.frame.animate ? prev.frame.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: d, easing: 'cubic-bezier(.55,0,.75,.2)', fill: 'forwards' }) : null;
      const a2 = next.el.animate ? next.el.animate([{ opacity: 0, transform: 'scale(1.08)', filter: 'blur(6px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], { duration: d * 1.1, delay: d * 0.3, easing: 'cubic-bezier(.22,.61,.2,1)', fill: 'backwards' }) : null;
      await Promise.all([a1 && a1.finished, a2 && a2.finished].filter(Boolean)).catch(() => {});
      a1 && a1.cancel(); prev.frame.style.transformOrigin = '';
      prev.el.classList.remove('is-leaving');
      this.root.classList.remove('is-walking');
      this.layout(next);
      this.busy = false;
      const url = new URL(location.href); url.searchParams.set('room', id); url.searchParams.delete('product'); history.replaceState(null, '', url);
    }

    syncHud() {
      const id = this.current.id;
      $$('[data-room-text]', this.root).forEach((el) => { el.hidden = el.dataset.roomText !== id; });
      $$('.vs-tab', this.root).forEach((t) => { const on = t.dataset.go === id; t.classList.toggle('is-on', on); if (on) { t.setAttribute('aria-current', 'true'); const bar = t.parentElement; if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' }); } else t.removeAttribute('aria-current'); });
      const no = $('[data-room-no]', this.root); const i = this.rooms.indexOf(this.current) + 1;
      if (no) no.textContent = String(i).padStart(2, '0');
      // only the current room's buttons are reachable by keyboard
      this.rooms.forEach((r) => $$('button', r.el).forEach((b) => { b.tabIndex = r === this.current ? 0 : -1; }));
    }

    /* ---------- camera onto a piece ---------- */
    async focus(dot) {
      if (this.busy) return;
      const r = this.current; const handle = dot.dataset.hotspot; const p = this.products[handle];
      if (!p) { location.href = `/products/${handle}`; return; }
      this.hideHint();
      const f = this.frameOf(r); const { w, h } = f;
      const mobile = w < 750;
      const panelW = Math.min(420, w * 0.38) + 24;
      const rtl = document.documentElement.dir === 'rtl';
      const tx0 = mobile ? w / 2 : rtl ? panelW + (w - panelW) / 2 : (w - panelW) / 2;
      const ty0 = mobile ? h * 0.22 : h * 0.52;
      const s = mobile ? 1.6 : 1.75;
      const px = f.width * Number(dot.dataset.x) / 100; const py = f.height * Number(dot.dataset.y) / 100;
      let x = tx0 - f.left - s * px; let y = ty0 - f.top - s * py;
      // keep the photo filling the part of the screen the panel leaves free
      const visL = mobile ? 0 : rtl ? panelW : 0; const visR = mobile ? w : rtl ? w : w - panelW;
      const visB = mobile ? h * 0.36 : h;
      x = clamp(x, visL - f.left, visR - f.left - s * f.width); y = clamp(y, -f.top, visB - f.top - s * f.height);
      this.focused = dot; this.lastFocus = dot;
      this.root.classList.add('is-focused'); this.stage.classList.remove('can-pan');
      this.renderPanel(handle, p);
      this.panel.classList.add('is-open'); this.panel.setAttribute('aria-hidden', 'false');
      const url = new URL(location.href); url.searchParams.set('room', r.id); url.searchParams.set('product', handle); history.replaceState(null, '', url);
      await move(r.cam, `translate(${x}px, ${y}px) scale(${s})`, 1150);
      if (this.focused === dot) this.panel.focus({ preventScroll: true });
    }
    refocus() { const d = this.focused; if (!d) return; this.current.cam.style.transform = ''; this.focused = null; this.focus(d); }
    async unfocus(quick = false) {
      if (!this.focused) return;
      this.focused = null;
      this.panel.classList.remove('is-open'); this.panel.setAttribute('aria-hidden', 'true');
      this.root.classList.remove('is-focused');
      const url = new URL(location.href); url.searchParams.delete('product'); history.replaceState(null, '', url);
      await move(this.current.cam, 'translate(0px, 0px) scale(1)', quick ? 500 : 1000);
      this.current.cam.style.transform = '';
      this.layout(this.current);
      if (!quick && this.lastFocus) this.lastFocus.focus({ preventScroll: true });
    }

    /* ---------- product panel ---------- */
    renderPanel(handle, p) {
      const frag = this.tpl.content.cloneNode(true);
      const q = (s) => frag.querySelector(s);
      const colorNames = (this.str.colorNames || []).map((n) => n.toLowerCase());
      q('[data-vp-type]').textContent = p.type || '';
      q('[data-vp-title]').textContent = p.title;
      q('[data-vp-desc]').textContent = p.desc || '';
      q('[data-vp-link]').href = p.url;
      const specs = q('[data-vp-specs]');
      [[this.str.materials, p.materials], [this.str.dimensions, p.dimensions]].forEach(([k, v]) => {
        if (!v) return; const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd></dd>';
        d.firstChild.textContent = k; d.lastChild.textContent = v; specs.appendChild(d);
      });
      const firstAvail = p.variants.find((v) => v.available) || p.variants[0];
      let sel = firstAvail ? firstAvail.options.slice() : [];
      const gallery = q('[data-vp-gallery]');
      const optsWrap = q('[data-vp-options]');
      const hasOptions = !(p.options.length === 1 && p.options[0].values.length === 1);
      if (hasOptions) {
        p.options.forEach((o, i) => {
          const isColor = colorNames.includes(o.name.toLowerCase().trim());
          const box = document.createElement('div');
          box.innerHTML = `<p class="vp__opt-name"></p><div class="vp__vals" role="group"></div>`;
          box.querySelector('.vp__opt-name').append(document.createTextNode(`${o.name}: `), Object.assign(document.createElement('b'), { textContent: sel[i] || '' }));
          const vals = box.querySelector('.vp__vals'); vals.setAttribute('aria-label', o.name);
          o.values.forEach((val) => {
            const b = document.createElement('button'); b.type = 'button';
            b.className = isColor ? 'opt__swatch' : 'opt__pill';
            if (isColor) { b.title = val; b.setAttribute('aria-label', val); b.style.setProperty('--sw', this.swatch(handle, val)); } else b.textContent = val;
            b.setAttribute('aria-pressed', String(sel[i] === val));
            b.addEventListener('click', () => { sel[i] = val; this.applyVariant(p, sel); });
            vals.appendChild(b);
          });
          optsWrap.appendChild(box);
        });
      }
      this.panelBody.innerHTML = '';
      this.panelBody.appendChild(frag);
      this.panelBody.scrollTop = 0;
      this.applyVariant(p, sel, true);
    }
    swatch(handle, value) {
      const p = this.products[handle];
      return (p && p.swatches && p.swatches[value]) || 'var(--c-wood)';
    }
    applyVariant(p, sel, first = false) {
      const body = this.panelBody;
      const v = p.variants.find((x) => x.options.every((o, i) => o === sel[i])) || null;
      $$('.vp__vals', body).forEach((vals, i) => {
        $$('button', vals).forEach((b) => b.setAttribute('aria-pressed', String((b.title || b.textContent) === sel[i])));
        const b = vals.parentElement.querySelector('.vp__opt-name b'); if (b) b.textContent = sel[i] || '';
      });
      const price = $('[data-vp-price]', body);
      price.innerHTML = v ? `${v.price}${v.compare ? `<s>${v.compare}</s>` : ''}` : '';
      const stock = $('[data-vp-stock]', body);
      stock.innerHTML = v ? `<span class="dot${v.available ? ' dot--ok' : ''}" aria-hidden="true"></span>${v.available ? this.str.available : this.str.soldOut}` : '';
      $('[data-vp-variant]', body).value = v ? v.id : '';
      const add = $('[data-vp-add]', body);
      add.disabled = !v || !v.available;
      add.textContent = v && v.available ? this.str.addToCart : this.str.soldOut;
      // gallery: the chosen colour first
      const gal = $('[data-vp-gallery]', body);
      const imgs = p.images.slice();
      if (v && v.image) { const k = imgs.indexOf(v.image); if (k > 0) imgs.splice(k, 1); if (k !== 0) imgs.unshift(v.image); }
      gal.innerHTML = '';
      imgs.slice(0, 6).forEach((src, i) => { const im = new Image(); im.src = src; im.alt = i === 0 ? p.title : ''; im.loading = i ? 'lazy' : 'eager'; im.decoding = 'async'; gal.appendChild(im); });
      if (!first) gal.scrollLeft = 0;
    }

    /* ---------- overview ---------- */
    openOverview() {
      if (this.focused) this.unfocus(true);
      this.overview.hidden = false;
      $('[data-overview-open]', this.root)?.setAttribute('aria-expanded', 'true');
      $('[data-overview-close]', this.overview)?.focus();
    }
    closeOverview() {
      if (!this.overview || this.overview.hidden) return;
      this.overview.hidden = true;
      const b = $('[data-overview-open]', this.root); b?.setAttribute('aria-expanded', 'false');
    }

    hideHint() { if (this.hint) this.hint.classList.add('is-gone'); }

    intro() {
      const r = this.current;
      if (reduce() || !r.el.animate) return;
      r.el.animate([{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 2600, easing: 'cubic-bezier(.22,.61,.2,1)' });
    }

    deepLink() {
      const params = new URLSearchParams(location.search);
      const handle = params.get('product'); let room = params.get('room');
      let dot = null;
      if (handle) {
        for (const r of this.rooms) { const d = $(`[data-hotspot="${CSS.escape(handle)}"]`, r.el); if (d) { dot = d; room = r.id; break; } }
      }
      const target = room && this.rooms.find((r) => r.id === room);
      if (target && target !== this.current) {
        this.current.el.classList.remove('is-current'); target.el.classList.add('is-current'); this.current = target;
        this.loadPhoto(target, true); this.layout(target); this.syncHud();
      }
      if (dot) setTimeout(() => this.focus(dot), reduce() ? 0 : 900);
    }

    /* ---------- events ---------- */
    bind() {
      const root = this.root;
      root.addEventListener('click', (e) => {
        if (this.dragMoved) { this.dragMoved = false; return; }
        const dot = e.target.closest('[data-hotspot]');
        if (dot) { e.stopPropagation(); this.focus(dot); return; }
        const go = e.target.closest('[data-go]');
        if (go) {
          const door = go.classList.contains('vs-door') ? { x: Number(go.dataset.x), y: Number(go.dataset.y) } : null;
          this.goTo(go.dataset.go, door); return;
        }
        if (e.target.closest('[data-overview-open]')) { this.openOverview(); return; }
        if (e.target.closest('[data-overview-close]')) { this.closeOverview(); $('[data-overview-open]', root)?.focus(); return; }
        if (e.target.closest('[data-panel-close]')) { this.unfocus(); return; }
        if (this.focused && !e.target.closest('[data-panel]')) { this.unfocus(); return; }
        if (window.theme && window.theme.designMode && e.target.closest('[data-stage]')) this.showCoords(e);
      });
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (this.overview && !this.overview.hidden) { this.closeOverview(); $('[data-overview-open]', root)?.focus(); }
        else if (this.focused) this.unfocus();
      });

      // drag to look around when the photo is wider than the screen (phones)
      let drag = null;
      this.stage.addEventListener('pointerdown', (e) => {
        if (this.focused || this.busy || e.button !== 0) return;
        const f = this.frameOf(this.current); if (f.width <= f.w + 4) return;
        drag = { x: e.clientX, start: this.current.pan, moved: false, base: f.w / 2 - f.width * (this.current.fx / 100), f };
      });
      this.stage.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) < 6) return;
        if (!drag.moved) { drag.moved = true; this.stage.classList.add('is-dragging'); this.hideHint(); }
        const want = clamp(drag.base + drag.start + dx, drag.f.w - drag.f.width, 0) - drag.base;
        this.current.pan = want; this.layout(this.current);
      });
      const end = () => { if (drag && drag.moved) this.dragMoved = true; drag = null; this.stage.classList.remove('is-dragging'); setTimeout(() => { this.dragMoved = false; }, 60); };
      this.stage.addEventListener('pointerup', end); this.stage.addEventListener('pointercancel', end);

      // swipe the bottom sheet down to close it on phones
      let sy = null;
      this.panel.addEventListener('touchstart', (e) => { if (this.panelBody.scrollTop <= 0) sy = e.touches[0].clientY; }, { passive: true });
      this.panel.addEventListener('touchmove', (e) => { if (sy !== null && e.touches[0].clientY - sy > 70) { sy = null; this.unfocus(); } }, { passive: true });
      this.panel.addEventListener('touchend', () => { sy = null; });

      // Theme Editor: follow the block being edited
      document.addEventListener('shopify:block:select', (e) => {
        if (!root.contains(e.target)) return;
        const roomEl = e.target.closest('.vs-room');
        const id = roomEl ? roomEl.dataset.room : null;
        if (id && id !== this.current.id) this.goTo(id);
      });
    }

    showCoords(e) {
      const r = this.current; const rect = r.frame.getBoundingClientRect();
      const x = Math.round(((e.clientX - rect.left) / rect.width) * 100); const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
      let tag = $('.vs-coords', this.root);
      if (!tag) { tag = document.createElement('div'); tag.className = 'vs-coords'; this.root.appendChild(tag); }
      const rr = this.root.getBoundingClientRect();
      tag.style.left = `${e.clientX - rr.left}px`; tag.style.top = `${e.clientY - rr.top}px`;
      tag.textContent = `${this.str.position || ''} X ${x} · Y ${y}`.trim();
    }
  }

  const init = (scope = document) => $$('[data-showroom]', scope).forEach((el) => { if (!el._showroom) el._showroom = new Showroom(el); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init()); else init();
  document.addEventListener('shopify:section:load', (e) => init(e.target));
})();
