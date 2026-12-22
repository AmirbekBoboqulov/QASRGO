/* ==========================================================================
   QASRGO — Shared Storefront UI Helpers
   Icons, Cards, Global Search, Wishlist Drawer, OTP Auth Modal,
   Consultation Modal, Cart Counter Sync, Toast
   ========================================================================== */

(function () {
  const ICONS = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>'
  };

  let authOnSuccess = null;
  let cachedBackendFavIds = null;

  function showToast(message) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    wrap.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3000);
  }

  function renderBadge(product) {
    if (!product.badge) return '';
    const cls = product.badgeType === 'hit' ? 'badge--hit' : product.badgeType === 'sale' ? 'badge--sale' : 'badge--new';
    return `<span class="badge ${cls} product-card__badge">${product.badge}</span>`;
  }

  function productHref(product) {
    const key = product.slug || product.id;
    return `product.html?id=${encodeURIComponent(key)}`;
  }

  function isFav(product) {
    if (Array.isArray(cachedBackendFavIds)) {
      return cachedBackendFavIds.includes(product.id);
    }
    return QASRGO.getWishlist().includes(product.slug || product.id) || QASRGO.getWishlist().includes(String(product.id));
  }

  function renderProductCard(product, opts = {}) {
    const wish = isFav(product);
    const mediaClass = opts.square ? 'product-card__media product-card__media--sq' : 'product-card__media';
    const oldHtml = product.oldPrice ? `<span class="product-card__old-price">${QASRGO.formatSum(product.oldPrice).replace(" so'm", '')}</span>` : '';
    const key = product.slug || product.id;
    const wishAttr = product._isBackend ? product.id : key;
    const href = productHref(product);
    return `
      <article class="product-card" data-product-id="${product.id}" data-product-slug="${key}">
        <div class="${mediaClass}">
          ${renderBadge(product)}
          <button class="product-card__wish ${wish ? 'is-active' : ''}" type="button" data-wish-btn="${wishAttr}" data-wish-backend="${product._isBackend ? '1' : '0'}" aria-label="Saralanganlarga qo'shish">
            ${ICONS.heart}
          </button>
          <a href="${href}" aria-label="${product.name}">
            <img src="${product.image}" alt="${product.name}" loading="lazy">
          </a>
          <button class="product-card__quick" type="button" data-add-btn="${key}" data-add-backend="${product._isBackend ? '1' : '0'}">+ Savatga qo'shish</button>
        </div>
        <div class="product-card__info">
          <a href="${href}" class="product-card__title">${product.name}</a>
          <div class="product-card__meta">${product.spec || product.material || ''}</div>
          <div class="product-card__price-row">
            <div>
              <span class="product-card__price">${QASRGO.formatSum(product.price)}</span>
              ${oldHtml}
            </div>
            ${opts.inlineAdd ? `<button type="button" class="product-card__add-inline" data-add-btn="${key}" data-add-backend="${product._isBackend ? '1' : '0'}">+ Savatga</button>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  async function updateCounters() {
    let cartCount = QASRGO.getCartCount();
    let wishCount = QASRGO.getWishlist().length;

    if (window.QASRGO_API) {
      try {
        const cart = await QASRGO_API.getCart();
        if (cart && typeof cart.item_count === 'number') {
          cartCount = cart.item_count;
        }
      } catch {
        /* fallback to localStorage count */
      }

      if (QASRGO_API.isLoggedIn()) {
        try {
          const favs = await QASRGO_API.getFavorites();
          if (Array.isArray(favs)) {
            cachedBackendFavIds = favs.map((f) => f.product.id);
            wishCount = favs.length;
          }
        } catch {
          /* ignore */
        }
      }
    }

    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = cartCount;
      el.setAttribute('data-count', cartCount);
    });
    document.querySelectorAll('[data-wish-count]').forEach((el) => {
      el.textContent = wishCount;
      el.setAttribute('data-count', wishCount);
    });
  }

  function updateAuthButtons() {
    const user = window.QASRGO_API ? QASRGO_API.getCurrentUser() : null;
    document.querySelectorAll('[data-auth-label]').forEach((el) => {
      if (user) {
        const name = (user.full_name || user.phone || 'Profil').split(' ')[0];
        el.textContent = name;
      } else {
        el.textContent = 'Kirish';
      }
    });
  }

  function ensureHeaderAuthButton() {
    const actions = document.querySelector('.header-actions');
    if (!actions || actions.querySelector('[data-open-auth-or-profile]')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mobile-admin-shortcut';
    btn.setAttribute('data-open-auth-or-profile', '1');
    btn.innerHTML = '<span data-auth-label>Kirish</span>';
    actions.insertBefore(btn, actions.firstChild);
    updateAuthButtons();
  }

  function ensureOverlays() {
    // 1. Search Modal
    if (!document.getElementById('qasrgo-search-modal')) {
      const searchModal = document.createElement('div');
      searchModal.id = 'qasrgo-search-modal';
      searchModal.className = 'modal-backdrop';
      searchModal.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-label="Qidirish">
          <button class="modal__close" type="button" data-close-modal aria-label="Yopish">&times;</button>
          <h3 class="font-serif" style="font-size:32px;margin-bottom:14px;">Katalogdan qidirish</h3>
          <div class="field">
            <input type="search" id="global-search-input" placeholder="Masalan: Verde, kreslo, baxmal, stol..." autocomplete="off">
          </div>
          <div class="search-results" id="global-search-results"></div>
        </div>
      `;
      document.body.appendChild(searchModal);
    }

    // 2. Wishlist Drawer
    if (!document.getElementById('qasrgo-wish-drawer')) {
      const backdrop = document.createElement('div');
      backdrop.id = 'qasrgo-wish-backdrop';
      backdrop.className = 'drawer-backdrop';
      const drawer = document.createElement('aside');
      drawer.id = 'qasrgo-wish-drawer';
      drawer.className = 'drawer';
      drawer.setAttribute('aria-label', 'Saralangan mahsulotlar');
      drawer.innerHTML = `
        <div class="drawer__head">
          <h3>Saralanganlar</h3>
          <button class="icon-btn icon-btn--light" type="button" data-close-wish aria-label="Yopish">&times;</button>
        </div>
        <div class="drawer__body" id="wish-drawer-body"></div>
      `;
      document.body.appendChild(backdrop);
      document.body.appendChild(drawer);
    }

    // 3. OTP Login Modal
    if (!document.getElementById('qasrgo-auth-modal')) {
      const authModal = document.createElement('div');
      authModal.id = 'qasrgo-auth-modal';
      authModal.className = 'modal-backdrop';
      authModal.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-label="Kirish">
          <button class="modal__close" type="button" data-close-modal aria-label="Yopish">&times;</button>
          <span class="kicker">SMS ORQALI KIRISH</span>
          <h3 class="font-serif" style="font-size:36px;margin:6px 0 10px;">QASRGO hisobiga kirish</h3>
          <p style="font-size:14px;color:var(--text-muted);margin-bottom:20px;">Telefon raqamingizga tasdiqlash kodi yuboriladi.</p>

          <form id="otp-step-1" style="display:flex;flex-direction:column;gap:14px;">
            <div class="field">
              <label for="otp-phone">Telefon raqam</label>
              <input type="tel" id="otp-phone" placeholder="+998 90 123 45 67" required>
            </div>
            <div id="otp-error-1" style="font-size:13px;color:var(--status-warn-fg);display:none;"></div>
            <button type="submit" class="btn btn--dark btn--lg" id="otp-send-btn">Kod olish</button>
          </form>

          <form id="otp-step-2" style="display:none;flex-direction:column;gap:14px;">
            <div id="otp-debug-box" style="display:none;padding:12px 14px;border-radius:10px;background:var(--status-yangi-bg);color:var(--status-yangi-fg);font-size:13px;font-weight:700;"></div>
            <div class="field">
              <label for="otp-code">Tasdiqlash kodi</label>
              <input type="text" id="otp-code" placeholder="6 xonali kod" maxlength="8" required>
            </div>
            <div class="field">
              <label for="otp-fullname">Ism familiya (yangi foydalanuvchilar uchun)</label>
              <input type="text" id="otp-fullname" placeholder="Bobur Shovkatov">
            </div>
            <div id="otp-error-2" style="font-size:13px;color:var(--status-warn-fg);display:none;"></div>
            <div style="display:flex;gap:10px;">
              <button type="button" class="btn btn--outline-dark" id="otp-back-btn">← Ortga</button>
              <button type="submit" class="btn btn--gold" style="flex:1;" id="otp-verify-btn">Tasdiqlash va kirish</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(authModal);
    }

    // 4. Consultation / Showroom Modal
    if (!document.getElementById('qasrgo-consult-modal')) {
      const cModal = document.createElement('div');
      cModal.id = 'qasrgo-consult-modal';
      cModal.className = 'modal-backdrop';
      cModal.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-label="Maslahatga yozilish">
          <button class="modal__close" type="button" data-close-modal aria-label="Yopish">&times;</button>
          <span class="kicker">SHAXSIY XIZMAT</span>
          <h3 class="font-serif" style="font-size:34px;margin:6px 0 10px;" id="consult-title">Showroomga yozilish</h3>
          <p style="font-size:14px;color:var(--text-muted);margin-bottom:20px;">Ma'lumotlaringizni qoldiring — dizaynerimiz qulay vaqtda bog'lanadi.</p>
          <form id="consult-form" style="display:flex;flex-direction:column;gap:14px;">
            <input type="hidden" id="consult-type" value="showroom">
            <input type="hidden" id="consult-product" value="">
            <div class="field">
              <label for="consult-name">Ism familiya</label>
              <input type="text" id="consult-name" placeholder="Ismingiz" required>
            </div>
            <div class="field">
              <label for="consult-phone">Telefon raqam</label>
              <input type="tel" id="consult-phone" placeholder="+998 90 123 45 67" required>
            </div>
            <div class="field">
              <label for="consult-date">Qulay vaqt (ixtiyoriy)</label>
              <input type="datetime-local" id="consult-date">
            </div>
            <button type="submit" class="btn btn--dark btn--lg">So'rov yuborish</button>
          </form>
        </div>
      `;
      document.body.appendChild(cModal);
    }
  }

  function openAuthModal(onSuccess) {
    authOnSuccess = typeof onSuccess === 'function' ? onSuccess : null;
    const modal = document.getElementById('qasrgo-auth-modal');
    const step1 = document.getElementById('otp-step-1');
    const step2 = document.getElementById('otp-step-2');
    const err1 = document.getElementById('otp-error-1');
    const err2 = document.getElementById('otp-error-2');
    if (step1) step1.style.display = 'flex';
    if (step2) step2.style.display = 'none';
    if (err1) err1.style.display = 'none';
    if (err2) err2.style.display = 'none';
    modal?.classList.add('is-open');
    setTimeout(() => document.getElementById('otp-phone')?.focus(), 80);
  }

  function openConsultationModal(type = 'showroom', productId = '') {
    const modal = document.getElementById('qasrgo-consult-modal');
    const title = document.getElementById('consult-title');
    const typeIn = document.getElementById('consult-type');
    const prodIn = document.getElementById('consult-product');
    if (title) title.textContent = type === 'designer' ? 'Dizayner bilan maslahat' : 'Showroomga yozilish';
    if (typeIn) typeIn.value = type;
    if (prodIn) prodIn.value = productId || '';
    const user = window.QASRGO_API ? QASRGO_API.getCurrentUser() : null;
    if (user) {
      const nameIn = document.getElementById('consult-name');
      const phoneIn = document.getElementById('consult-phone');
      if (nameIn && !nameIn.value) nameIn.value = user.full_name || '';
      if (phoneIn && !phoneIn.value) phoneIn.value = user.phone || '';
    }
    modal?.classList.add('is-open');
  }

  async function renderWishlistDrawer() {
    const body = document.getElementById('wish-drawer-body');
    if (!body) return;

    if (window.QASRGO_API && QASRGO_API.isLoggedIn()) {
      try {
        const favs = await QASRGO_API.getFavorites();
        cachedBackendFavIds = favs.map((f) => f.product.id);
        if (!favs.length) {
          body.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:40px 0;">Hozircha saralangan mahsulotlar yo\'q.</p>';
          return;
        }
        body.innerHTML = favs.map((fav) => {
          const p = QASRGO_API.normalizeProduct(fav.product);
          return `
            <div class="wish-item">
              <a href="${productHref(p)}"><img src="${p.image}" alt="${p.name}"></a>
              <div style="flex:1;min-width:0;">
                <a href="${productHref(p)}" class="font-serif" style="font-size:20px;display:block;">${p.name}</a>
                <div style="font-size:13px;font-weight:700;color:var(--green-850);margin:2px 0 6px;">${QASRGO.formatSum(p.price)}</div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <button type="button" class="btn btn--dark btn--sm" data-add-btn="${p.slug}" data-add-backend="1">Savatga</button>
                  <button type="button" class="cart-line__remove" data-wish-btn="${p.id}" data-wish-backend="1">O'chirish</button>
                </div>
              </div>
            </div>
          `;
        }).join('');
        return;
      } catch {
        /* fallback below */
      }
    }

    const ids = QASRGO.getWishlist();
    if (ids.length === 0) {
      body.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:40px 0;">Hozircha saralangan mahsulotlar yo\'q.</p>';
      return;
    }
    const products = ids.map((id) => QASRGO.getProductById(id)).filter(Boolean);
    body.innerHTML = products.map((p) => `
      <div class="wish-item">
        <a href="product.html?id=${encodeURIComponent(p.id)}"><img src="${p.image}" alt="${p.name}"></a>
        <div style="flex:1;min-width:0;">
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="font-serif" style="font-size:20px;display:block;">${p.name}</a>
          <div style="font-size:13px;font-weight:700;color:var(--green-850);margin:2px 0 6px;">${QASRGO.formatSum(p.price)}</div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn btn--dark btn--sm" data-add-btn="${p.id}">Savatga</button>
            <button type="button" class="cart-line__remove" data-wish-btn="${p.id}">O'chirish</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  let searchTimer = null;
  async function runGlobalSearch(query) {
    const resultsEl = document.getElementById('global-search-results');
    if (!resultsEl) return;
    const q = (query || '').trim();

    if (window.QASRGO_API) {
      try {
        const res = await QASRGO_API.getProducts({ search: q });
        const list = (Array.isArray(res) ? res : (res.results || [])).map(QASRGO_API.normalizeProduct).slice(0, 6);
        if (!list.length) {
          resultsEl.innerHTML = '<p style="color:var(--text-muted);padding:12px 0;">Hech narsa topilmadi.</p>';
          return;
        }
        resultsEl.innerHTML = list.map((p) => `
          <a class="search-result" href="${productHref(p)}">
            <img src="${p.image}" alt="${p.name}">
            <div style="flex:1;">
              <div class="font-serif" style="font-size:20px;line-height:1.1;">${p.name}</div>
              <div style="font-size:12px;color:var(--text-muted);">${p.spec}</div>
            </div>
            <div style="font-size:14px;font-weight:700;color:var(--green-850);">${QASRGO.formatSum(p.price)}</div>
          </a>
        `).join('');
        return;
      } catch {
        /* fallback to local */
      }
    }

    const ql = q.toLowerCase();
    const list = QASRGO.getProducts().filter((p) => {
      if (!ql) return true;
      return p.name.toLowerCase().includes(ql) ||
        p.spec.toLowerCase().includes(ql) ||
        p.material.toLowerCase().includes(ql) ||
        p.categoryLabel.toLowerCase().includes(ql);
    }).slice(0, 6);

    if (list.length === 0) {
      resultsEl.innerHTML = '<p style="color:var(--text-muted);padding:12px 0;">Hech narsa topilmadi.</p>';
      return;
    }

    resultsEl.innerHTML = list.map((p) => `
      <a class="search-result" href="product.html?id=${encodeURIComponent(p.id)}">
        <img src="${p.image}" alt="${p.name}">
        <div style="flex:1;">
          <div class="font-serif" style="font-size:20px;line-height:1.1;">${p.name}</div>
          <div style="font-size:12px;color:var(--text-muted);">${p.spec}</div>
        </div>
        <div style="font-size:14px;font-weight:700;color:var(--green-850);">${QASRGO.formatSum(p.price)}</div>
      </a>
    `).join('');
  }

  function renderMobileBottomNav(activePage) {
    if (document.querySelector('.mobile-bottom-nav')) return;
    const nav = document.createElement('nav');
    nav.className = 'mobile-bottom-nav';
    nav.setAttribute('aria-label', 'Mobil navigatsiya');
    nav.innerHTML = `
      <a href="index.html" class="${activePage === 'home' ? 'is-active' : ''}" aria-label="Bosh sahifa">${ICONS.home}</a>
      <a href="catalog.html" class="${activePage === 'catalog' ? 'is-active' : ''}" aria-label="Katalog">${ICONS.grid}</a>
      <a href="cart.html" class="${activePage === 'cart' ? 'is-active' : ''}" aria-label="Savat">${ICONS.bag}<span class="mobile-bottom-nav__badge" data-cart-count data-count="0">0</span></a>
      <a href="profile.html" class="${activePage === 'profile' ? 'is-active' : ''}" aria-label="Profil">${ICONS.user}</a>
    `;
    document.body.appendChild(nav);
  }

  async function quickAddToCart(key, isBackend) {
    if (isBackend && window.QASRGO_API) {
      try {
        const detail = await QASRGO_API.getProduct(key);
        const firstVariant = (detail.variants || []).find((v) => v.is_active && v.stock_qty > 0) || (detail.variants || [])[0];
        if (!firstVariant) {
          showToast("Bu mahsulot uchun mavjud variant topilmadi");
          return;
        }
        await QASRGO_API.addCartItem(firstVariant.id, 1);
        window.dispatchEvent(new CustomEvent('qasrgo:cart-updated'));
        showToast(`${detail.name} savatga qo'shildi`);
        return;
      } catch (err) {
        if (!err.isNetworkError) {
          showToast(err.message);
          return;
        }
      }
    }
    const product = QASRGO.getProductById(key);
    QASRGO.addToCart(product.id);
    showToast(`${product.name} savatga qo'shildi`);
  }

  function bindGlobalEvents() {
    document.addEventListener('click', async (e) => {
      const addBtn = e.target.closest('[data-add-btn]');
      if (addBtn) {
        e.preventDefault();
        const key = addBtn.getAttribute('data-add-btn');
        const isBackend = addBtn.getAttribute('data-add-backend') === '1';
        await quickAddToCart(key, isBackend);
        return;
      }

      const wishBtn = e.target.closest('[data-wish-btn]');
      if (wishBtn) {
        e.preventDefault();
        const id = wishBtn.getAttribute('data-wish-btn');
        const isBackend = wishBtn.getAttribute('data-wish-backend') === '1';
        if (isBackend && window.QASRGO_API) {
          if (!QASRGO_API.isLoggedIn()) {
            openAuthModal(() => {
              showToast('Tizimga kirdingiz — qayta bosib saralang');
              updateCounters();
            });
            return;
          }
          try {
            const res = await QASRGO_API.toggleFavorite(id);
            document.querySelectorAll(`[data-wish-btn="${id}"]`).forEach((b) => b.classList.toggle('is-active', res.is_favorite));
            renderWishlistDrawer();
            updateCounters();
            showToast(res.is_favorite ? "Saralanganlarga qo'shildi" : "Saralanganlardan olindi");
            return;
          } catch (err) {
            if (!err.isNetworkError) {
              showToast(err.message);
              return;
            }
          }
        }
        const added = QASRGO.toggleWishlist(id);
        const product = QASRGO.getProductById(id);
        document.querySelectorAll(`[data-wish-btn="${id}"]`).forEach((btn) => {
          btn.classList.toggle('is-active', added);
        });
        renderWishlistDrawer();
        showToast(added ? `${product.name} saralanganlarga qo'shildi` : `${product.name} saralanganlardan olindi`);
        return;
      }

      if (e.target.closest('[data-open-auth-or-profile]')) {
        if (window.QASRGO_API && QASRGO_API.isLoggedIn()) {
          window.location.href = 'profile.html';
        } else {
          openAuthModal(() => {
            showToast('Xush kelibsiz!');
            updateAuthButtons();
            updateCounters();
          });
        }
        return;
      }

      const consultBtn = e.target.closest('[data-open-consultation]');
      if (consultBtn) {
        e.preventDefault();
        openConsultationModal(consultBtn.getAttribute('data-open-consultation') || 'showroom', consultBtn.getAttribute('data-product-id') || '');
        return;
      }

      if (e.target.closest('[data-open-search]')) {
        const modal = document.getElementById('qasrgo-search-modal');
        if (modal) {
          modal.classList.add('is-open');
          runGlobalSearch('');
          setTimeout(() => document.getElementById('global-search-input')?.focus(), 80);
        }
        return;
      }

      if (e.target.closest('[data-open-wish]')) {
        renderWishlistDrawer();
        document.getElementById('qasrgo-wish-backdrop')?.classList.add('is-open');
        document.getElementById('qasrgo-wish-drawer')?.classList.add('is-open');
        return;
      }

      if (e.target.closest('[data-close-wish]') || e.target.id === 'qasrgo-wish-backdrop') {
        document.getElementById('qasrgo-wish-backdrop')?.classList.remove('is-open');
        document.getElementById('qasrgo-wish-drawer')?.classList.remove('is-open');
        return;
      }

      if (e.target.id === 'otp-back-btn') {
        document.getElementById('otp-step-1').style.display = 'flex';
        document.getElementById('otp-step-2').style.display = 'none';
        return;
      }

      if (e.target.closest('[data-close-modal]') || e.target.classList.contains('modal-backdrop')) {
        e.target.closest('.modal-backdrop')?.classList.remove('is-open');
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target.id === 'global-search-input') {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => runGlobalSearch(e.target.value), 220);
      }
    });

    // OTP Form Events
    document.addEventListener('submit', async (e) => {
      if (e.target.id === 'otp-step-1') {
        e.preventDefault();
        const phone = document.getElementById('otp-phone').value.trim();
        const err = document.getElementById('otp-error-1');
        const btn = document.getElementById('otp-send-btn');
        err.style.display = 'none';
        btn.disabled = true;
        btn.textContent = 'Yuborilmoqda...';
        try {
          const res = await QASRGO_API.requestOtp(phone);
          document.getElementById('otp-step-1').style.display = 'none';
          document.getElementById('otp-step-2').style.display = 'flex';
          const dbg = document.getElementById('otp-debug-box');
          if (res.debug_code && dbg) {
            dbg.textContent = `Test rejim (DEBUG) tasdiqlash kodi: ${res.debug_code}`;
            dbg.style.display = 'block';
            document.getElementById('otp-code').value = res.debug_code;
          } else if (dbg) {
            dbg.style.display = 'none';
          }
          document.getElementById('otp-code')?.focus();
        } catch (ex) {
          err.textContent = ex.message || 'Kod yuborishda xatolik';
          err.style.display = 'block';
        } finally {
          btn.disabled = false;
          btn.textContent = 'Kod olish';
        }
        return;
      }

      if (e.target.id === 'otp-step-2') {
        e.preventDefault();
        const phone = document.getElementById('otp-phone').value.trim();
        const code = document.getElementById('otp-code').value.trim();
        const fullName = document.getElementById('otp-fullname').value.trim();
        const err = document.getElementById('otp-error-2');
        const btn = document.getElementById('otp-verify-btn');
        err.style.display = 'none';
        btn.disabled = true;
        btn.textContent = 'Tekshirilmoqda...';
        try {
          const data = await QASRGO_API.verifyOtp(phone, code, fullName);
          document.getElementById('qasrgo-auth-modal')?.classList.remove('is-open');
          updateAuthButtons();
          updateCounters();
          if (authOnSuccess) {
            const fn = authOnSuccess;
            authOnSuccess = null;
            fn(data.user);
          } else {
            showToast(`Xush kelibsiz, ${data.user.full_name || data.user.phone}!`);
          }
        } catch (ex) {
          err.textContent = ex.message || 'Kod noto\'g\'ri';
          err.style.display = 'block';
        } finally {
          btn.disabled = false;
          btn.textContent = 'Tasdiqlash va kirish';
        }
        return;
      }

      if (e.target.id === 'consult-form') {
        e.preventDefault();
        const payload = {
          type: document.getElementById('consult-type').value || 'showroom',
          name: document.getElementById('consult-name').value.trim(),
          phone: document.getElementById('consult-phone').value.trim()
        };
        const prod = document.getElementById('consult-product').value;
        const dt = document.getElementById('consult-date').value;
        if (prod && /^\d+$/.test(prod)) payload.product = Number(prod);
        if (dt) payload.preferred_at = new Date(dt).toISOString();

        try {
          await QASRGO_API.createConsultation(payload);
          showToast("So'rovingiz yuborildi! Tez orada bog'lanamiz.");
        } catch (ex) {
          if (ex.isNetworkError) {
            showToast("Demo rejim: so'rov qabul qilindi!");
          } else {
            showToast(ex.message);
            return;
          }
        }
        document.getElementById('qasrgo-consult-modal')?.classList.remove('is-open');
        e.target.reset();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.is-open').forEach((m) => m.classList.remove('is-open'));
        document.getElementById('qasrgo-wish-backdrop')?.classList.remove('is-open');
        document.getElementById('qasrgo-wish-drawer')?.classList.remove('is-open');
      }
    });

    window.addEventListener('qasrgo:cart-updated', updateCounters);
    window.addEventListener('qasrgo:wishlist-updated', updateCounters);
    window.addEventListener('qasrgo:auth-changed', () => {
      cachedBackendFavIds = null;
      updateAuthButtons();
      updateCounters();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    ensureOverlays();
    ensureHeaderAuthButton();
    const activePage = document.body.getAttribute('data-page') || '';
    if (activePage) renderMobileBottomNav(activePage);
    updateCounters();
    bindGlobalEvents();
  });

  window.QASRGO_UI = {
    ICONS,
    showToast,
    renderProductCard,
    updateCounters,
    openAuthModal,
    openConsultationModal,
    updateAuthButtons
  };
})();
