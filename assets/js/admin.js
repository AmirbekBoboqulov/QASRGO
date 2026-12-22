/* ==========================================================================
   QASRGO — Admin Panel Logic (Connected to Django /api/admin/*)
   ========================================================================== */

(function () {
  const ORDER_STATUSES = ['new', 'preparing', 'shipping', 'delivered', 'cancelled', 'returned'];
  const STATUS_NEXT = {
    new: 'preparing',
    preparing: 'shipping',
    shipping: 'delivered'
  };

  let isLive = false;
  let activeOrderNum = '';
  let orderStatusFilter = 'all';
  let prodStatusFilter = 'all';

  let cachedOrders = [];
  let cachedProducts = [];
  let cachedCategories = [];

  document.addEventListener('DOMContentLoaded', () => {
    const hash = (window.location.hash || '').replace('#', '');
    if (['dashboard', 'orders', 'products', 'add-product', 'categories', 'inventory', 'promos', 'banners'].includes(hash)) {
      switchView(hash);
    }

    bindNavigation();
    bindForms();
    refreshAll();

    window.addEventListener('qasrgo:auth-changed', refreshAll);
  });

  function badgeClassForStatus(status) {
    if (status === 'delivered' || status === 'active' || status === 'Yetkazildi' || status === 'Sotuvda') return 'badge--ok';
    if (status === 'shipping' || status === "Yo'lda") return 'badge--info';
    if (status === 'preparing' || status === 'Tayyorlanmoqda') return 'badge--prep';
    if (status === 'cancelled' || status === 'returned' || status === 'Kam qoldi') return 'badge--sale';
    return 'badge--wait';
  }

  function statusLabel(code) {
    return (window.QASRGO_API && QASRGO_API.ORDER_STATUS_LABELS[code]) || code;
  }

  function prodStatusLabel(code) {
    return (window.QASRGO_API && QASRGO_API.PRODUCT_STATUS_LABELS[code]) || code;
  }

  function switchView(view) {
    document.querySelectorAll('.admin-view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${view}`));
    document.querySelectorAll('[data-view]').forEach((btn) => btn.classList.toggle('is-active', btn.getAttribute('data-view') === view));
    window.history.replaceState(null, '', `#${view}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindNavigation() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      switchView(btn.getAttribute('data-view'));
    });

    document.getElementById('admin-auth-btn')?.addEventListener('click', () => {
      if (QASRGO_API.isLoggedIn()) {
        QASRGO_API.logout();
        QASRGO_UI.showToast('Chiqildi');
      } else {
        QASRGO_UI.openAuthModal(refreshAll);
      }
    });

    document.getElementById('api-settings-btn')?.addEventListener('click', () => {
      document.getElementById('api-url-input').value = QASRGO_API.getBaseUrl();
      document.getElementById('api-url-modal')?.classList.add('is-open');
    });

    document.getElementById('api-url-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      QASRGO_API.setBaseUrl(document.getElementById('api-url-input').value.trim());
      document.getElementById('api-url-modal')?.classList.remove('is-open');
      QASRGO_UI.showToast('API manzili yangilandi');
      refreshAll();
    });
  }

  function updateConnBadge(live, text) {
    const title = document.getElementById('admin-conn-title');
    const desc = document.getElementById('admin-conn-text');
    const btn = document.getElementById('admin-auth-btn');
    if (title) title.textContent = live ? 'LIVE BACKEND' : 'DEMO / OFFLINE';
    if (desc) desc.textContent = text;
    if (btn) btn.textContent = QASRGO_API.isLoggedIn() ? 'Chiqish' : 'Admin Kirish (OTP)';
  }

  async function refreshAll() {
    if (window.QASRGO_API && QASRGO_API.isLoggedIn()) {
      try {
        const dash = await QASRGO_API.admin.getDashboard();
        isLive = true;
        const user = QASRGO_API.getCurrentUser();
        updateConnBadge(true, `${user.full_name || user.phone} (${user.role})`);
        renderDashboardLive(dash);

        const [orders, products, cats, promos, banners, inv] = await Promise.all([
          QASRGO_API.admin.listOrders(),
          QASRGO_API.admin.listProducts(),
          QASRGO_API.admin.listCategories(),
          QASRGO_API.admin.listPromoCodes(),
          QASRGO_API.admin.listBanners(),
          QASRGO_API.admin.listInventory()
        ]);

        cachedOrders = Array.isArray(orders) ? orders : (orders.results || []);
        cachedProducts = Array.isArray(products) ? products : (products.results || []);
        cachedCategories = Array.isArray(cats) ? cats : (cats.results || []);

        renderOrders();
        renderProducts();
        renderCategories(cachedCategories);
        renderPromos(Array.isArray(promos) ? promos : (promos.results || []));
        renderBanners(Array.isArray(banners) ? banners : (banners.results || []));
        renderInventory(Array.isArray(inv) ? inv : (inv.results || []));
        populateCategorySelect(cachedCategories);
        return;
      } catch (err) {
        isLive = false;
        if (err.status === 403 || err.status === 401) {
          updateConnBadge(false, 'Admin/manager huquqi talab etiladi.');
          QASRGO_UI.showToast(err.message);
        } else {
          updateConnBadge(false, 'Backend serveri ishlamayapti (demo ma\'lumot).');
        }
      }
    } else {
      isLive = false;
      updateConnBadge(false, 'Haqiqiy boshqaruv uchun OTP bilan kiring.');
    }

    // Offline Demo Fallback
    cachedOrders = QASRGO.getOrders().map((o) => ({
      number: o.id,
      customer_name: o.customer,
      customer_phone: o.phone,
      payment_method: o.payment,
      total: o.total,
      status: o.status === "Yo'lda" ? 'shipping' : o.status === 'Tayyorlanmoqda' ? 'preparing' : o.status === 'Yetkazildi' ? 'delivered' : 'new',
      created_at: o.date,
      items: [{ product_name: o.productName, color_name: o.variant, qty: o.itemsCount, line_total: o.total }]
    }));
    cachedProducts = QASRGO.getProducts().map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      category_name: p.categoryLabel,
      base_price: p.price,
      status: p.status === 'Qoralama' ? 'draft' : 'active',
      primary_image: p.image
    }));
    cachedCategories = QASRGO.CATEGORIES.map((c, i) => ({ id: i + 1, name_uz: c.name, slug: c.id, sort_order: i }));

    renderDashboardLive({
      revenue: cachedOrders.reduce((s, o) => s + o.total, 0),
      orders: cachedOrders.length,
      pending_orders: cachedOrders.filter((o) => ['new', 'preparing', 'shipping'].includes(o.status)).length,
      products: cachedProducts.length,
      customers: 42,
      orders_by_status: ORDER_STATUSES.map((st) => ({ status: st, count: cachedOrders.filter((o) => o.status === st).length })).filter((x) => x.count > 0)
    });
    renderOrders();
    renderProducts();
    renderCategories(cachedCategories);
    populateCategorySelect(cachedCategories);
    renderPromos([{ id: 1, code: 'QASR10', type: 'percent', value: 10, used_count: 14, is_active: true }]);
    renderBanners([]);
    renderInventory([]);
  }

  function renderDashboardLive(dash) {
    setText('kpi-revenue', QASRGO.formatSum(dash.revenue || 0));
    setText('kpi-orders-count', dash.orders || 0);
    setText('nav-orders-badge', dash.pending_orders || 0);
    setText('kpi-pending-count', `${dash.pending_orders || 0} ta jarayonda`);
    setText('kpi-products-count', dash.products || 0);
    setText('kpi-customers-count', dash.customers || 0);

    const bars = document.getElementById('dash-status-bars');
    if (bars) {
      const total = Math.max(1, dash.orders || 1);
      const list = dash.orders_by_status || [];
      bars.innerHTML = list.length ? list.map((row) => {
        const pct = Math.round((row.count / total) * 100);
        return `<div><div class="cat-bar__row"><span>${statusLabel(row.status)}</span><span>${row.count} (${pct}%)</span></div><div class="cat-bar__track"><div class="cat-bar__fill" style="width:${pct}%;"></div></div></div>`;
      }).join('') : '<p style="color:var(--text-dark-3);">Buyurtmalar yo\'q</p>';
    }
  }

  function renderOrders() {
    const dashBody = document.getElementById('dash-orders-body');
    if (dashBody) {
      dashBody.innerHTML = cachedOrders.slice(0, 5).map((o) => `
        <tr style="cursor:pointer;" data-jump-order="${o.number}">
          <td><strong>#${o.number}</strong></td>
          <td>${o.customer_name || o.customer_phone || '—'}</td>
          <td>${(QASRGO_API.PAYMENT_METHOD_LABELS[o.payment_method] || o.payment_method)}</td>
          <td><strong>${QASRGO.formatMln(o.total)}</strong></td>
          <td><span class="badge ${badgeClassForStatus(o.status)}">${statusLabel(o.status)}</span></td>
        </tr>
      `).join('');
    }

    const tiles = document.getElementById('order-status-tiles');
    if (tiles) {
      const cfg = [
        { key: 'new', cls: 'status-tile--yangi' },
        { key: 'preparing', cls: 'status-tile--tayyor' },
        { key: 'shipping', cls: 'status-tile--yolda' },
        { key: 'delivered', cls: 'status-tile--ok' },
        { key: 'cancelled', cls: 'status-tile--warn' }
      ];
      tiles.innerHTML = cfg.map((t) => `
        <button type="button" class="status-tile ${t.cls} ${orderStatusFilter === t.key ? 'is-active' : ''}" data-status-tile="${t.key}">
          <div class="status-tile__label">${statusLabel(t.key)}</div>
          <div class="status-tile__num">${cachedOrders.filter((o) => o.status === t.key).length}</div>
        </button>
      `).join('');
    }

    const q = (document.getElementById('admin-order-search')?.value || '').trim().toLowerCase();
    const filtered = cachedOrders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (q && !String(o.number).toLowerCase().includes(q) && !String(o.customer_name || '').toLowerCase().includes(q) && !String(o.customer_phone || '').toLowerCase().includes(q)) return false;
      return true;
    });

    if (!activeOrderNum && filtered[0]) activeOrderNum = filtered[0].number;

    const tbody = document.getElementById('orders-table-body');
    if (tbody) {
      tbody.innerHTML = filtered.map((o) => `
        <tr class="${o.number === activeOrderNum ? 'is-selected' : ''}" style="cursor:pointer;" data-select-order="${o.number}">
          <td><strong>#${o.number}</strong><div class="prod-cell__sku">${(o.created_at || '').slice(0, 10)}</div></td>
          <td>${o.customer_name || '—'}<div class="prod-cell__sku">${o.customer_phone || ''}</div></td>
          <td>${QASRGO_API.PAYMENT_METHOD_LABELS[o.payment_method] || o.payment_method}</td>
          <td><strong>${QASRGO.formatSum(o.total)}</strong></td>
          <td><span class="badge ${badgeClassForStatus(o.status)}">${statusLabel(o.status)}</span></td>
        </tr>
      `).join('');
    }

    const panel = document.getElementById('order-detail-panel');
    const selected = cachedOrders.find((o) => o.number === activeOrderNum) || filtered[0];
    if (panel && selected) {
      const next = STATUS_NEXT[selected.status];
      const initials = (selected.customer_name || 'MY').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
      const itemsHtml = (selected.items || []).map((it) => `
        <div style="display:flex;justify-content:space-between;font-size:13px;padding:8px 0;border-bottom:1px solid var(--border-subtle);">
          <span><strong>${it.product_name}</strong> · ${it.color_name || ''} × ${it.qty}</span>
          <span>${QASRGO.formatSum(it.line_total)}</span>
        </div>
      `).join('');

      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <span class="kicker">BUYURTMA</span>
            <h2 class="a-card__title">#${selected.number}</h2>
          </div>
          <span class="badge ${badgeClassForStatus(selected.status)}">${statusLabel(selected.status)}</span>
        </div>
        <div class="cust-head">
          <div class="cust-avatar">${initials}</div>
          <div>
            <div style="font-weight:700;">${selected.customer_name || 'Mijoz'}</div>
            <div class="prod-cell__sku">${selected.customer_phone || ''}</div>
          </div>
        </div>
        <div style="margin-bottom:14px;">${itemsHtml || '<p class="prod-cell__sku">Mahsulotlar tafsiloti</p>'}</div>
        <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:16px;">
          <span>Jami</span><span>${QASRGO.formatSum(selected.total)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${next ? `<button type="button" class="btn btn--gold btn--sm" style="height:40px;" data-change-status="${selected.number}" data-next="${next}">Keyingi: ${statusLabel(next)} →</button>` : ''}
          <select id="admin-status-manual" class="sort-select" style="width:100%;">
            ${ORDER_STATUSES.map((st) => `<option value="${st}" ${st === selected.status ? 'selected' : ''}>${statusLabel(st)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn--outline-dark btn--sm" style="height:38px;" data-save-manual-status="${selected.number}">Holatni saqlash</button>
        </div>
      `;
    } else if (panel) {
      panel.innerHTML = '<p style="color:var(--text-muted);">Buyurtma tanlang</p>';
    }
  }

  function renderProducts() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;
    const q = (document.getElementById('admin-prod-search')?.value || '').trim().toLowerCase();
    const list = cachedProducts.filter((p) => {
      if (prodStatusFilter !== 'all' && p.status !== prodStatusFilter) return false;
      if (q && !String(p.name).toLowerCase().includes(q) && !String(p.sku || '').toLowerCase().includes(q)) return false;
      return true;
    });

    tbody.innerHTML = list.map((p) => `
      <tr>
        <td>
          <div class="prod-cell">
            <img src="${p.primary_image || 'assets/images/hero-verde.jpg'}" alt="${p.name}">
            <div>
              <div class="prod-cell__name">${p.name}</div>
              <div class="prod-cell__sku">${p.sku || ''}</div>
            </div>
          </div>
        </td>
        <td>${p.category_name || '—'}</td>
        <td><strong>${QASRGO.formatSum(p.base_price)}</strong></td>
        <td><span class="badge ${badgeClassForStatus(p.status)}">${prodStatusLabel(p.status)}</span></td>
        <td>
          ${isLive ? `<button type="button" class="cart-line__remove" data-del-prod="${p.id}">O'chirish</button>` : '<span class="prod-cell__sku">Demo</span>'}
        </td>
      </tr>
    `).join('');
  }

  function populateCategorySelect(cats) {
    const sel = document.getElementById('np-cat');
    if (!sel) return;
    sel.innerHTML = cats.map((c) => `<option value="${c.id}">${c.name_uz}</option>`).join('');
  }

  function renderCategories(cats) {
    const tbody = document.getElementById('admin-cats-body');
    if (!tbody) return;
    tbody.innerHTML = cats.map((c) => `
      <tr>
        <td>${c.id}</td>
        <td><strong>${c.name_uz}</strong></td>
        <td>${c.slug}</td>
        <td>${c.sort_order ?? 0}</td>
        <td>${isLive ? `<button type="button" class="cart-line__remove" data-del-cat="${c.id}">O'chirish</button>` : '—'}</td>
      </tr>
    `).join('');
  }

  function renderInventory(list) {
    const tbody = document.getElementById('admin-inv-body');
    if (!tbody) return;
    tbody.innerHTML = list.length ? list.map((m) => `
      <tr>
        <td>#${m.id}</td>
        <td>${m.variant}</td>
        <td><strong>${m.change_qty > 0 ? '+' : ''}${m.change_qty}</strong></td>
        <td>${m.reason}</td>
        <td>${(m.created_at || '').slice(0, 10)}</td>
      </tr>
    `).join('') : '<tr><td colspan="5" style="color:var(--text-muted);">Harakatlar yo\'q</td></tr>';
  }

  function renderPromos(list) {
    const tbody = document.getElementById('admin-promos-body');
    if (!tbody) return;
    tbody.innerHTML = list.map((pr) => `
      <tr>
        <td><strong>${pr.code}</strong></td>
        <td>${pr.type}</td>
        <td>${pr.type === 'percent' ? pr.value + '%' : QASRGO.formatSum(pr.value)}</td>
        <td>${pr.used_count || 0}</td>
        <td><span class="badge ${pr.is_active ? 'badge--ok' : 'badge--sale'}">${pr.is_active ? 'Faol' : 'Nofaol'}</span></td>
        <td>${isLive ? `<button type="button" class="cart-line__remove" data-del-promo="${pr.id}">O'chirish</button>` : '—'}</td>
      </tr>
    `).join('');
  }

  function renderBanners(list) {
    const tbody = document.getElementById('admin-banners-body');
    if (!tbody) return;
    tbody.innerHTML = list.length ? list.map((b) => `
      <tr>
        <td><strong>${b.title}</strong></td>
        <td>${b.placement}</td>
        <td>${b.sort_order ?? 0}</td>
        <td>${isLive ? `<button type="button" class="cart-line__remove" data-del-banner="${b.id}">O'chirish</button>` : '—'}</td>
      </tr>
    `).join('') : '<tr><td colspan="4" style="color:var(--text-muted);">Bannerlar yo\'q</td></tr>';
  }

  function bindForms() {
    // Table clicks & delegates
    document.addEventListener('click', async (e) => {
      const jump = e.target.closest('[data-jump-order]');
      if (jump) {
        activeOrderNum = jump.getAttribute('data-jump-order');
        switchView('orders');
        renderOrders();
        return;
      }

      const selRow = e.target.closest('[data-select-order]');
      if (selRow) {
        activeOrderNum = selRow.getAttribute('data-select-order');
        renderOrders();
        return;
      }

      const tile = e.target.closest('[data-status-tile]');
      if (tile) {
        const key = tile.getAttribute('data-status-tile');
        orderStatusFilter = orderStatusFilter === key ? 'all' : key;
        renderOrders();
        return;
      }

      const pTab = e.target.closest('[data-pstatus]');
      if (pTab) {
        prodStatusFilter = pTab.getAttribute('data-pstatus');
        document.querySelectorAll('[data-pstatus]').forEach((b) => b.classList.toggle('is-active', b === pTab));
        renderProducts();
        return;
      }

      const adv = e.target.closest('[data-change-status]');
      if (adv) {
        const num = adv.getAttribute('data-change-status');
        const next = adv.getAttribute('data-next');
        await updateOrderStatus(num, next);
        return;
      }

      const manual = e.target.closest('[data-save-manual-status]');
      if (manual) {
        const num = manual.getAttribute('data-save-manual-status');
        const st = document.getElementById('admin-status-manual').value;
        await updateOrderStatus(num, st);
        return;
      }

      const delProd = e.target.closest('[data-del-prod]');
      if (delProd) {
        try {
          await QASRGO_API.admin.deleteProduct(delProd.getAttribute('data-del-prod'));
          QASRGO_UI.showToast("Mahsulot o'chirildi");
          refreshAll();
        } catch (err) { QASRGO_UI.showToast(err.message); }
        return;
      }

      const delCat = e.target.closest('[data-del-cat]');
      if (delCat) {
        try {
          await QASRGO_API.admin.deleteCategory(delCat.getAttribute('data-del-cat'));
          QASRGO_UI.showToast("Kategoriya o'chirildi");
          refreshAll();
        } catch (err) { QASRGO_UI.showToast(err.message); }
        return;
      }

      const delPromo = e.target.closest('[data-del-promo]');
      if (delPromo) {
        try {
          await QASRGO_API.admin.deletePromoCode(delPromo.getAttribute('data-del-promo'));
          QASRGO_UI.showToast("Promokod o'chirildi");
          refreshAll();
        } catch (err) { QASRGO_UI.showToast(err.message); }
        return;
      }

      const delBanner = e.target.closest('[data-del-banner]');
      if (delBanner) {
        try {
          await QASRGO_API.admin.deleteBanner(delBanner.getAttribute('data-del-banner'));
          QASRGO_UI.showToast("Banner o'chirildi");
          refreshAll();
        } catch (err) { QASRGO_UI.showToast(err.message); }
      }
    });

    document.getElementById('admin-order-search')?.addEventListener('input', renderOrders);
    document.getElementById('admin-prod-search')?.addEventListener('input', renderProducts);

    // Live preview in Add Product
    const syncPrev = () => {
      setText('live-prev-name', document.getElementById('np-name').value || 'Mahsulot nomi');
      const catSel = document.getElementById('np-cat');
      const catText = catSel?.options[catSel.selectedIndex]?.text || '';
      setText('live-prev-meta', `${catText} · ${document.getElementById('np-material').value || ''}`);
      setText('live-prev-price', QASRGO.formatSum(document.getElementById('np-price').value || 0));
    };
    ['np-name', 'np-cat', 'np-material', 'np-price'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', syncPrev);
    });
    document.getElementById('np-name')?.addEventListener('input', (e) => {
      const slug = document.getElementById('np-slug');
      if (slug && !slug.dataset.edited) {
        slug.value = e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      }
    });
    document.getElementById('np-slug')?.addEventListener('input', (e) => { e.target.dataset.edited = '1'; });

    const submitProduct = async (status) => {
      if (!isLive) {
        QASRGO_UI.openAuthModal();
        return;
      }
      const body = {
        category: document.getElementById('np-cat').value ? Number(document.getElementById('np-cat').value) : null,
        name: document.getElementById('np-name').value.trim(),
        slug: document.getElementById('np-slug').value.trim(),
        sku: document.getElementById('np-sku').value.trim(),
        material: document.getElementById('np-material').value.trim(),
        description: document.getElementById('np-desc').value.trim(),
        base_price: Number(document.getElementById('np-price').value || 0),
        old_price: document.getElementById('np-old-price').value ? Number(document.getElementById('np-old-price').value) : null,
        width_cm: document.getElementById('np-width').value ? Number(document.getElementById('np-width').value) : null,
        depth_cm: document.getElementById('np-depth').value ? Number(document.getElementById('np-depth').value) : null,
        height_cm: document.getElementById('np-height').value ? Number(document.getElementById('np-height').value) : null,
        status,
        is_new: document.getElementById('np-is-new').checked,
        is_featured: document.getElementById('np-is-featured').checked,
        show_in_app: document.getElementById('np-show-app').checked,
        installment_allowed: document.getElementById('np-installment').checked
      };
      try {
        await QASRGO_API.admin.createProduct(body);
        QASRGO_UI.showToast('Mahsulot yaratildi!');
        document.getElementById('add-product-form').reset();
        refreshAll();
        switchView('products');
      } catch (err) {
        QASRGO_UI.showToast(err.message);
      }
    };
    document.getElementById('publish-prod-btn')?.addEventListener('click', () => submitProduct('active'));
    document.getElementById('save-draft-btn')?.addEventListener('click', () => submitProduct('draft'));

    // Category Form
    document.getElementById('admin-cat-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isLive) { QASRGO_UI.openAuthModal(); return; }
      try {
        await QASRGO_API.admin.createCategory({
          name_uz: document.getElementById('cat-name-uz').value.trim(),
          name_ru: document.getElementById('cat-name-ru').value.trim(),
          slug: document.getElementById('cat-slug').value.trim(),
          sort_order: Number(document.getElementById('cat-order').value || 0),
          is_active: true
        });
        e.target.reset();
        QASRGO_UI.showToast('Kategoriya qo\'shildi');
        refreshAll();
      } catch (err) { QASRGO_UI.showToast(err.message); }
    });

    // Inventory Adjust Form
    document.getElementById('admin-inv-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isLive) { QASRGO_UI.openAuthModal(); return; }
      try {
        await QASRGO_API.admin.adjustInventory({
          variant: Number(document.getElementById('inv-variant').value),
          change_qty: Number(document.getElementById('inv-qty').value),
          reason: document.getElementById('inv-reason').value
        });
        e.target.reset();
        QASRGO_UI.showToast('Ombor qoldig\'i yangilandi');
        refreshAll();
      } catch (err) { QASRGO_UI.showToast(err.message); }
    });

    // Promo Form
    document.getElementById('admin-promo-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isLive) { QASRGO_UI.openAuthModal(); return; }
      try {
        await QASRGO_API.admin.createPromoCode({
          code: document.getElementById('pr-code').value.trim().toUpperCase(),
          type: document.getElementById('pr-type').value,
          value: Number(document.getElementById('pr-value').value),
          min_order: document.getElementById('pr-min').value ? Number(document.getElementById('pr-min').value) : null,
          is_active: true
        });
        e.target.reset();
        QASRGO_UI.showToast('Promokod yaratildi');
        refreshAll();
      } catch (err) { QASRGO_UI.showToast(err.message); }
    });

    // Banner Form (multipart FormData)
    document.getElementById('admin-banner-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isLive) { QASRGO_UI.openAuthModal(); return; }
      const fd = new FormData();
      fd.append('title', document.getElementById('bn-title').value.trim());
      fd.append('kicker', document.getElementById('bn-kicker').value.trim());
      fd.append('subtitle', document.getElementById('bn-subtitle').value.trim());
      fd.append('placement', document.getElementById('bn-placement').value);
      fd.append('is_active', 'true');
      const file = document.getElementById('bn-image').files[0];
      if (file) fd.append('image', file);
      try {
        await QASRGO_API.admin.createBanner(fd);
        e.target.reset();
        QASRGO_UI.showToast('Banner yuklandi');
        refreshAll();
      } catch (err) { QASRGO_UI.showToast(err.message); }
    });

    // CSV Export
    document.getElementById('export-csv-btn')?.addEventListener('click', () => {
      const rows = [['SKU', 'Nomi', 'Kategoriya', 'Narx', 'Holat']];
      cachedProducts.forEach((p) => rows.push([p.sku || '', p.name, p.category_name || '', p.base_price, p.status]));
      const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'qasrgo-mahsulotlar.csv';
      a.click();
      URL.revokeObjectURL(url);
      QASRGO_UI.showToast('CSV fayl yuklab olindi');
    });
  }

  async function updateOrderStatus(number, status) {
    if (!isLive) {
      const target = cachedOrders.find((o) => o.number === number);
      if (target) target.status = status;
      renderOrders();
      QASRGO_UI.showToast(`Demo: #${number} -> ${statusLabel(status)}`);
      return;
    }
    try {
      await QASRGO_API.admin.changeOrderStatus(number, status);
      QASRGO_UI.showToast(`#${number} holati: ${statusLabel(status)}`);
      refreshAll();
    } catch (err) {
      QASRGO_UI.showToast(err.message);
    }
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
})();
