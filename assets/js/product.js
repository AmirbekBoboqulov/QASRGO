/* ==========================================================================
   QASRGO — Product Detail Page
   Connected to: GET /api/catalog/products/<slug>/, reviews/, cart/items/, favorites/
   ========================================================================== */

(function () {
  let product = null;
  let selectedVariant = null;
  let selectedColor = '';
  let selectedSize = null;
  let qty = 1;
  let isBackend = false;

  document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const key = params.get('id') || 'verde';

    if (window.QASRGO_API) {
      try {
        const raw = await QASRGO_API.getProduct(key);
        product = QASRGO_API.normalizeProduct(raw);
        isBackend = true;
      } catch {
        isBackend = false;
      }
    }

    if (!product) {
      product = QASRGO.getProductById(key);
    }
    if (!product) return;

    if (isBackend && product.variants && product.variants.length) {
      selectedVariant = product.variants.find((v) => v.is_active && v.stock_qty > 0) || product.variants[0];
    } else {
      selectedColor = (product.colors && product.colors[0]) || 'zumrad';
      selectedSize = (product.sizes && product.sizes[1]) || (product.sizes && product.sizes[0]) || { id: 'std', label: 'Standart', price: product.price, dims: '—' };
    }

    document.title = `${product.name} — QASRGO`;
    renderProduct();
    renderRelated();
    loadReviews();
    bindEvents();
  });

  function renderProduct() {
    const crumbCat = document.getElementById('p-crumb-cat');
    const crumbName = document.getElementById('p-crumb-name');
    if (crumbCat) {
      crumbCat.textContent = product.categoryLabel;
      crumbCat.href = `catalog.html?cat=${encodeURIComponent(product.category)}`;
    }
    if (crumbName) crumbName.textContent = product.name;

    const mainImg = document.getElementById('p-main-img');
    const thumbs = document.getElementById('p-thumbs');
    const gallery = product.gallery && product.gallery.length ? product.gallery : [product.image];
    if (mainImg) {
      mainImg.src = gallery[0];
      mainImg.alt = product.name;
    }
    if (thumbs) {
      thumbs.innerHTML = gallery.map((src, i) => `
        <button type="button" class="gallery__thumb ${i === 0 ? 'is-active' : ''}" data-thumb="${src}" aria-label="${i + 1}-rasm">
          <img src="${src}" alt="${product.name} ${i + 1}">
        </button>
      `).join('');
    }

    setText('p-kicker', `${(product.categoryLabel || 'MEBEL').toUpperCase()} · ART. ${product.sku}`);
    setText('p-title', product.name);
    setText('p-rating', product.rating ? `${product.rating} · ${product.reviews || 0} ta sharh` : 'Yangi mahsulot');
    setText('p-desc', product.description || 'Tabiiy yog\'och va sifatli matolardan tayyorlangan.');
    setText('p-dims', isBackend ? (product.dims || '—') : (selectedSize.dims || '—'));

    const badge = document.getElementById('p-gallery-badge');
    if (badge) badge.textContent = product.badge || 'IMZO KOLLEKSIYA';

    const wishBtn = document.getElementById('p-wish-btn');
    if (wishBtn) {
      wishBtn.setAttribute('data-wish-btn', isBackend ? product.id : product.id);
      wishBtn.setAttribute('data-wish-backend', isBackend ? '1' : '0');
    }

    const consultBtn = document.getElementById('p-designer-btn');
    if (consultBtn && isBackend) {
      consultBtn.setAttribute('data-product-id', product.id);
    }

    renderSwatches();
    renderSizes();
    updatePrice();
  }

  function renderSwatches() {
    const wrap = document.getElementById('p-swatches');
    if (!wrap) return;

    if (isBackend) {
      const seen = new Set();
      const colors = (product.variants || []).filter((v) => {
        const key = v.color_name || 'default';
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      if (!colors.length) {
        wrap.innerHTML = '<span style="font-size:13px;color:var(--text-muted);">Standart rang</span>';
        setText('p-color-name', 'Standart');
        return;
      }
      wrap.innerHTML = colors.map((v) => `
        <button type="button" class="swatch ${selectedVariant && selectedVariant.color_name === v.color_name ? 'is-active' : ''}" data-b-color="${v.color_name || ''}" title="${v.color_name || 'Standart'}">
          <span class="swatch__inner" style="background:${v.color_hex || '#1F4D3A'};"></span>
        </button>
      `).join('');
      setText('p-color-name', (selectedVariant && selectedVariant.color_name) || 'Standart');
      return;
    }

    wrap.innerHTML = (product.colors || ['zumrad']).map((cid) => `
      <button type="button" class="swatch ${cid === selectedColor ? 'is-active' : ''}" data-p-color="${cid}" title="${QASRGO.getSwatchName(cid)}">
        <span class="swatch__inner" style="background:${QASRGO.getSwatchHex(cid)};"></span>
      </button>
    `).join('');
    setText('p-color-name', QASRGO.getSwatchName(selectedColor));
  }

  function renderSizes() {
    const wrap = document.getElementById('p-sizes');
    if (!wrap) return;

    if (isBackend) {
      const variants = product.variants || [];
      const matching = selectedVariant && selectedVariant.color_name
        ? variants.filter((v) => v.color_name === selectedVariant.color_name)
        : variants;
      wrap.innerHTML = matching.map((v) => `
        <button type="button" class="size-chip ${selectedVariant && v.id === selectedVariant.id ? 'is-active' : ''}" data-b-variant="${v.id}">
          ${v.size_label}${v.stock_qty < 1 ? ' (tugagan)' : ''}
        </button>
      `).join('');
      return;
    }

    wrap.innerHTML = (product.sizes || []).map((s) => `
      <button type="button" class="size-chip ${s.id === selectedSize.id ? 'is-active' : ''}" data-p-size="${s.id}">
        ${s.label}
      </button>
    `).join('');
  }

  function updatePrice() {
    const price = isBackend
      ? (selectedVariant ? Number(selectedVariant.price) : product.price)
      : (selectedSize ? selectedSize.price : product.price);
    const old = product.oldPrice ? Math.round(price * (product.oldPrice / product.price)) : null;
    const monthly = Math.round(price / 12);
    setText('p-price', QASRGO.formatSum(price));
    const oldEl = document.getElementById('p-old-price');
    if (oldEl) {
      oldEl.textContent = old && old > price ? QASRGO.formatSum(old) : '';
      oldEl.style.display = old && old > price ? 'inline' : 'none';
    }
    setText('p-installment', product.installmentAllowed === false
      ? "Muddatli to'lov mavjud emas"
      : `yoki oyiga ${QASRGO.formatSum(monthly)}dan · 12 oy bo'lib to'lash`);
    setText('p-qty-val', qty);
  }

  async function renderRelated() {
    const grid = document.getElementById('related-grid');
    if (!grid) return;
    if (window.QASRGO_API && isBackend) {
      try {
        const res = await QASRGO_API.getProducts({ category: product.category });
        const list = (Array.isArray(res) ? res : (res.results || [])).map(QASRGO_API.normalizeProduct).filter((p) => p.id !== product.id).slice(0, 4);
        if (list.length) {
          grid.innerHTML = list.map((p) => QASRGO_UI.renderProductCard(p, { square: true })).join('');
          return;
        }
      } catch {
        /* fallback */
      }
    }
    const list = QASRGO.getProducts().filter((p) => p.id !== product.id).slice(0, 4);
    grid.innerHTML = list.map((p) => QASRGO_UI.renderProductCard(p, { square: true })).join('');
  }

  async function loadReviews() {
    const wrap = document.getElementById('reviews-list');
    if (!wrap) return;
    if (window.QASRGO_API && isBackend) {
      try {
        const list = await QASRGO_API.getReviews(product.slug);
        if (!Array.isArray(list) || list.length === 0) {
          wrap.innerHTML = '<p style="color:var(--text-muted);">Hozircha tasdiqlangan sharhlar yo\'q. Birinchi bo\'lib fikr qoldiring!</p>';
          return;
        }
        wrap.innerHTML = list.map((r) => `
          <div class="cart-card" style="margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong>${r.author_name || 'Xaridor'}</strong>
              <span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
            </div>
            <p style="font-size:14px;color:var(--text-secondary);">${r.text || ''}</p>
          </div>
        `).join('');
        setText('p-rating', `${list.length} ta sharh`);
        return;
      } catch {
        /* fallback */
      }
    }
    wrap.innerHTML = `
      <div class="cart-card" style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong>Dilnoza R.</strong>
          <span class="stars">★★★★★</span>
        </div>
        <p style="font-size:14px;color:var(--text-secondary);">Matosi juda yumshoq, rang xuddi rasmdagidek. Ustalar o'z vaqtida yig'ib o'rnatib berishdi.</p>
      </div>
    `;
  }

  function bindEvents() {
    document.getElementById('p-thumbs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-thumb]');
      if (!btn) return;
      document.getElementById('p-main-img').src = btn.getAttribute('data-thumb');
      document.querySelectorAll('.gallery__thumb').forEach((t) => t.classList.toggle('is-active', t === btn));
    });

    document.getElementById('p-swatches')?.addEventListener('click', (e) => {
      const bBtn = e.target.closest('[data-b-color]');
      if (bBtn) {
        const cname = bBtn.getAttribute('data-b-color');
        selectedVariant = (product.variants || []).find((v) => (v.color_name || '') === cname) || selectedVariant;
        renderSwatches();
        renderSizes();
        updatePrice();
        return;
      }
      const btn = e.target.closest('[data-p-color]');
      if (!btn) return;
      selectedColor = btn.getAttribute('data-p-color');
      renderSwatches();
    });

    document.getElementById('p-sizes')?.addEventListener('click', (e) => {
      const bBtn = e.target.closest('[data-b-variant]');
      if (bBtn) {
        const vid = Number(bBtn.getAttribute('data-b-variant'));
        selectedVariant = (product.variants || []).find((v) => v.id === vid) || selectedVariant;
        renderSizes();
        updatePrice();
        return;
      }
      const btn = e.target.closest('[data-p-size]');
      if (!btn) return;
      const sid = btn.getAttribute('data-p-size');
      selectedSize = (product.sizes || []).find((s) => s.id === sid) || selectedSize;
      renderSizes();
      updatePrice();
    });

    document.getElementById('p-qty-minus')?.addEventListener('click', () => {
      qty = Math.max(1, qty - 1);
      setText('p-qty-val', qty);
    });

    document.getElementById('p-qty-plus')?.addEventListener('click', () => {
      qty = Math.min(20, qty + 1);
      setText('p-qty-val', qty);
    });

    document.getElementById('p-add-cta')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      if (isBackend && window.QASRGO_API) {
        if (!selectedVariant) {
          QASRGO_UI.showToast('Mavjud variant tanlanmadi');
          return;
        }
        try {
          await QASRGO_API.addCartItem(selectedVariant.id, qty);
          window.dispatchEvent(new CustomEvent('qasrgo:cart-updated'));
        } catch (err) {
          QASRGO_UI.showToast(err.message);
          return;
        }
      } else {
        QASRGO.addToCart(product.id, { color: selectedColor, sizeId: selectedSize.id, qty });
      }

      QASRGO_UI.showToast(`${product.name} (${qty} dona) savatga qo'shildi`);
      const original = btn.textContent;
      btn.textContent = "Savatga qo'shildi ✓";
      btn.classList.add('btn--gold');
      btn.classList.remove('btn--dark');
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.add('btn--dark');
        btn.classList.remove('btn--gold');
      }, 1800);
    });

    document.getElementById('p-zoom-btn')?.addEventListener('click', () => {
      const modal = document.getElementById('zoom-modal');
      const img = document.getElementById('zoom-modal-img');
      const mainImg = document.getElementById('p-main-img');
      if (modal && img && mainImg) {
        img.src = mainImg.src;
        modal.classList.add('is-open');
      }
    });

    document.querySelectorAll('.accordion__trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        trigger.closest('.accordion__item')?.classList.toggle('is-open');
      });
    });

    document.getElementById('review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isBackend || !window.QASRGO_API) {
        QASRGO_UI.showToast('Demo rejim: sharh qabul qilindi (moderator tekshiruvidan so\'ng ko\'rinadi)');
        e.target.reset();
        return;
      }
      if (!QASRGO_API.isLoggedIn()) {
        QASRGO_UI.openAuthModal(() => QASRGO_UI.showToast('Endi sharh yuborishingiz mumkin'));
        return;
      }
      const rating = Number(document.getElementById('rev-rating').value);
      const text = document.getElementById('rev-text').value.trim();
      try {
        await QASRGO_API.createReview(product.slug, { rating, text });
        QASRGO_UI.showToast('Sharhingiz yuborildi! Tasdiqlangach sahifada chiqadi.');
        e.target.reset();
      } catch (err) {
        QASRGO_UI.showToast(err.message);
      }
    });
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
})();
