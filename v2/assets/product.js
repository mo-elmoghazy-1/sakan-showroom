/* WOOD DECOR — product page: variants, gallery, zoom, sticky buy bar. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  $$('[data-product-section]').forEach((sec) => {
    const dataEl = $('[data-product-json]', sec);
    const data = dataEl ? JSON.parse(dataEl.textContent) : { variants: [] };
    const form = $('[data-product-form]', sec);
    const idInput = $('[data-variant-input]', sec);
    const fieldsets = $$('[data-option-index]', sec);
    const track = $('[data-gallery-track]', sec);
    const T = window.theme || { strings: {} };

    const selected = () => fieldsets.map((fs) => { const c = fs.querySelector('input:checked'); return c ? c.value : null; });
    const findVariant = (opts) => data.variants.find((v) => v.options.every((o, i) => o === opts[i]));

    const markAvailability = () => {
      const cur = selected();
      fieldsets.forEach((fs, i) => {
        $$('input', fs).forEach((inp) => {
          const test = cur.slice(); test[i] = inp.value;
          const v = findVariant(test);
          const label = inp.nextElementSibling;
          if (label) label.classList.toggle('is-unavailable', !v || !v.available);
        });
      });
    };

    const scrollToMedia = (mediaId) => {
      if (!track || !mediaId) return;
      const slide = $(`[data-media-id="${mediaId}"]`, track);
      if (!slide) return;
      if (matchMedia('(min-width: 990px)').matches) {
        // desktop shows a grid: move the variant's photo to the front
        track.prepend(slide);
      } else {
        track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: 'smooth' });
      }
    };

    const ask = $('[data-wa-ask]', sec);
    const syncAsk = (opts) => {
      if (!ask || !ask.dataset.waNum) return;
      const chosen = (opts || selected()).filter(Boolean).filter((o) => o !== 'Default Title');
      const text = [ask.dataset.waTitle + (chosen.length ? ` (${chosen.join(' / ')})` : ''), ask.dataset.waUrl].filter(Boolean).join(' ');
      ask.href = `https://wa.me/${ask.dataset.waNum}?text=${encodeURIComponent(text)}`;
    };
    if (fieldsets.length) syncAsk();

    const update = () => {
      const opts = selected();
      fieldsets.forEach((fs, i) => { const out = $('[data-option-value]', fs); if (out) out.textContent = opts[i] || ''; });
      const v = findVariant(opts);
      const addBtns = $$('[data-add-btn]', sec);
      const stock = $('[data-stock]', sec);
      if (!v) {
        addBtns.forEach((b) => { b.disabled = true; });
        const lab = $('[data-add-label]', sec); if (lab) lab.textContent = T.strings.unavailable || 'Unavailable';
        return;
      }
      idInput.value = v.id;
      const priceEl = $('[data-pdp-price] [data-price]', sec);
      if (priceEl && !priceEl.hasAttribute('data-price-ask')) {
        priceEl.classList.toggle('price--sale', !!v.compare);
        priceEl.innerHTML = `<span class="price__now">${v.price}</span>${v.compare ? `<s class="price__was">${v.compare}</s>` : ''}`;
      }
      const bp = $('[data-buybar-price]', sec); if (bp) bp.textContent = v.price.replace(/<[^>]+>/g, '');
      addBtns.forEach((b) => { b.disabled = !v.available; });
      const lab = $('[data-add-label]', sec); if (lab) lab.textContent = v.available ? (T.strings.addToCart || 'Add to cart') : (T.strings.soldOut || 'Sold out');
      if (stock) stock.innerHTML = `<span class="dot${v.available ? ' dot--ok' : ''}" aria-hidden="true"></span>${v.available ? (stock.dataset.in || stock.textContent.trim()) : (T.strings.soldOut || '')}`;
      scrollToMedia(v.media);
      const url = new URL(location.href); url.searchParams.set('variant', v.id); history.replaceState(null, '', url);
      markAvailability();
      syncAsk(opts);
    };
    const stockEl = $('[data-stock]', sec); if (stockEl) stockEl.dataset.in = stockEl.textContent.trim();
    fieldsets.forEach((fs) => fs.addEventListener('change', update));
    markAvailability();

    /* gallery: dots on phones, thumbs */
    if (track) {
      const dots = $$('.gallery__dot', sec);
      track.addEventListener('scroll', () => {
        const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
        dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      }, { passive: true });
      $$('[data-thumb]', sec).forEach((t) => t.addEventListener('click', () => scrollToMedia(t.dataset.thumb)));
    }

    /* zoom */
    const zoom = $('[data-zoom-dialog]', sec);
    if (zoom) {
      const img = $('[data-zoom-img]', zoom); const stage = $('[data-zoom-stage]', zoom);
      sec.addEventListener('click', (e) => {
        const b = e.target.closest('[data-zoom]');
        if (!b) return;
        img.src = b.dataset.zoom; zoom.showModal(); zoom.classList.add('is-open');
        requestAnimationFrame(() => { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2; });
      });
      stage.addEventListener('click', () => { zoom.classList.remove('is-open'); zoom.close(); });
    }

    /* sticky buy bar: shows once the main button scrolls away */
    const bar = $('[data-buybar]', sec); const mainBtn = form && form.querySelector('[data-add-btn]');
    if (bar && mainBtn && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([en]) => {
        const on = !en.isIntersecting && en.boundingClientRect.top < 0;
        bar.classList.toggle('is-on', on); document.documentElement.classList.toggle('has-buybar', on); bar.setAttribute('aria-hidden', String(!on));
        $$('button', bar).forEach((b) => { b.tabIndex = on ? 0 : -1; });
      });
      io.observe(mainBtn);
    }
  });
})();
