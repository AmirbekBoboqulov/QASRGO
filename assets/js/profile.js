/* ==========================================================================
   QASRGO — Profile Page
   Connected to: users/profile/, users/addresses/, users/notifications/, orders/, favorites/
   ========================================================================== */

(function () {
  document.addEventListener('DOMContentLoaded', () => {
    initPage();
    bindEvents();
    window.addEventListener('qasrgo:auth-changed', initPage);
  });

  async function initPage() {
    const authBanner = document.getElementById('prof-auth-banner');
    const logoutBtn = document.getElementById('prof-logout-btn');

    if (window.QASRGO_API && QASRGO_API.isLoggedIn()) {
      if (authBanner) authBanner.style.display = 'none';
      if (logoutBtn) logoutBtn.style.display = 'inline-flex';
      await loadLiveProfile();
      return;
    }

    if (authBanner) authBanner.style.display = 'flex';
    if (logoutBtn) logoutBtn.style.display = 'none';
    loadDemoProfile();
  }

  async function loadLiveProfile() {
    try {
      const [profile, orders, addresses, notifications, favorites] = await Promise.all([
        QASRGO_API.getProfile(),
        QASRGO_API.getOrders(),
        QASRGO_API.getAddresses(),
        QASRGO_API.getNotifications(),
        QASRGO_API.getFavorites()
      ]);

      const name = profile.full_name || profile.phone;
      const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'QG';
      setText('prof-avatar', initials);
      setText('prof-name', name);
      setText('prof-phone', `${profile.phone}${profile.email ? ' · ' + profile.email : ''}`);
      setText('prof-orders-count', orders.length);
      setText('prof-wish-count', favorites.length);
      setText('prof-addr-count', addresses.length);

      const pName = document.getElementById('pf-fullname');
      const pEmail = document.getElementById('pf-email');
      if (pName) pName.value = profile.full_name || '';
      if (pEmail) pEmail.value = profile.email || '';

      renderActiveOrder(orders.map(normalizeOrder));
      renderOrderHistory(orders.map(normalizeOrder));
      renderAddresses(addresses);
      renderNotifications(notifications);
    } catch (err) {
      if (err.isNetworkError) loadDemoProfile();
      else QASRGO_UI.showToast(err.message);
    }
  }

  function normalizeOrder(o) {
    const first = (o.items && o.items[0]) || {};
    return {
      id: o.number || o.id,
      productName: o.items && o.items.length > 1 ? `${first.product_name} + ${o.items.length - 1}` : (first.product_name || 'Buyurtma'),
      deliveryTime: [o.delivery_date, o.delivery_slot].filter(Boolean).join(' · ') || 'Operator tasdiqlaydi',
      date: (o.created_at || '').slice(0, 10),
      payment: QASRGO_API.PAYMENT_METHOD_LABELS[o.payment_method] || o.payment_method,
      total: o.total,
      statusCode: o.status,
      status: QASRGO_API.ORDER_STATUS_LABELS[o.status] || o.status
    };
  }

  function loadDemoProfile() {
    const orders = QASRGO.getOrders();
    setText('prof-orders-count', orders.length);
    setText('prof-wish-count', QASRGO.getWishlist().length);
    setText('prof-addr-count', 2);
    renderActiveOrder(orders);
    renderOrderHistory(orders);
    renderAddresses([
      { id: 1, title: 'Uy', region: 'Toshkent', district: 'Yunusobod', street: 'Amir Temur', house: '15', is_default: true },
      { id: 2, title: 'Ofis', region: 'Toshkent', district: 'Mirzo Ulug\'bek', street: 'Buyuk Ipak Yo\'li', house: '42', is_default: false }
    ]);
    renderNotifications([
      { id: 1, title: 'Buyurtmangiz yo\'lda', body: 'Bugun 14:00 gacha yetkaziladi.', is_read: false }
    ]);
  }

  function renderActiveOrder(orders) {
    const box = document.getElementById('active-order-card');
    if (!box) return;
    const active = orders.find((o) => o.statusCode === 'shipping' || o.status === "Yo'lda") || orders[0];
    if (!active) {
      box.innerHTML = '<p style="color:var(--text-muted);">Hozircha faol buyurtma yo\'q.</p>';
      return;
    }

    const steps = ['Qabul', 'Tayyor', "Yo'lda", 'Yetkazildi'];
    const mapIdx = { new: 0, Yangi: 0, preparing: 1, Tayyorlanmoqda: 1, shipping: 2, "Yo'lda": 2, delivered: 3, Yetkazildi: 3 };
    const currentIdx = mapIdx[active.statusCode || active.status] ?? 0;

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div>
          <span class="badge badge--info">${active.status}</span>
          <h3 class="font-serif" style="font-size:28px;margin-top:8px;">#${active.id} · ${active.productName}</h3>
          <p style="font-size:13px;color:var(--text-muted);">${active.deliveryTime}</p>
        </div>
        <div style="font-size:18px;font-weight:700;color:var(--green-850);">${QASRGO.formatSum(active.total)}</div>
      </div>
      <div class="order-tracker">
        ${steps.map((label, i) => `
          <div class="tracker-step ${i < currentIdx ? 'is-done' : i === currentIdx ? 'is-current' : ''}">
            <div class="tracker-step__bar"></div>
            <span>${label}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderOrderHistory(orders) {
    const wrap = document.getElementById('prof-history');
    if (!wrap) return;
    if (!orders.length) {
      wrap.innerHTML = '<p style="color:var(--text-muted);">Buyurtmalar tarixi bo\'sh.</p>';
      return;
    }
    wrap.innerHTML = orders.map((o) => {
      const badgeCls = o.status === 'Yetkazildi' ? 'badge--ok' : o.status === "Yo'lda" ? 'badge--info' : o.status === 'Tayyorlanmoqda' ? 'badge--prep' : 'badge--wait';
      return `
        <div class="menu-row" style="gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:14px;font-weight:700;">#${o.id} · ${o.productName}</div>
            <div style="font-size:12px;color:var(--text-muted);font-weight:500;">${o.date} · ${o.payment}</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:13px;font-weight:700;color:var(--green-850);">${QASRGO.formatSum(o.total)}</span>
            <span class="badge ${badgeCls}">${o.status}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderAddresses(list) {
    const wrap = document.getElementById('prof-addresses');
    if (!wrap) return;
    if (!list.length) {
      wrap.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">Saqlangan manzillar yo\'q.</p>';
      return;
    }
    wrap.innerHTML = list.map((a) => `
      <div class="menu-row" style="gap:10px;align-items:flex-start;">
        <div style="font-weight:500;font-size:13px;">
          <strong style="display:block;font-size:14px;">${a.title || 'Manzil'} ${a.is_default ? '<span class="badge badge--ok" style="font-size:9px;margin-left:6px;">ASOSIY</span>' : ''}</strong>
          ${a.region}, ${a.district}, ${a.street} ${a.house || ''} ${a.apartment ? ', kv. ' + a.apartment : ''}
        </div>
        ${window.QASRGO_API && QASRGO_API.isLoggedIn()
          ? `<button type="button" class="cart-line__remove" data-del-addr="${a.id}">O'chirish</button>`
          : ''}
      </div>
    `).join('');
  }

  function renderNotifications(list) {
    const wrap = document.getElementById('prof-notifications');
    if (!wrap) return;
    if (!list.length) {
      wrap.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">Yangi bildirishnomalar yo\'q.</p>';
      return;
    }
    wrap.innerHTML = list.map((n) => `
      <div class="menu-row" style="gap:10px;opacity:${n.is_read ? '.6' : '1'};">
        <div style="font-size:13px;font-weight:500;">
          <strong style="display:block;font-size:14px;">${n.title}</strong>
          ${n.body || ''}
        </div>
        ${!n.is_read && window.QASRGO_API && QASRGO_API.isLoggedIn()
          ? `<button type="button" class="btn btn--outline-dark btn--sm" style="height:28px;padding:0 10px;font-size:11px;" data-read-notif="${n.id}">O'qildi</button>`
          : ''}
      </div>
    `).join('');
  }

  function bindEvents() {
    document.getElementById('prof-login-btn')?.addEventListener('click', () => QASRGO_UI.openAuthModal());
    document.getElementById('prof-logout-btn')?.addEventListener('click', () => {
      QASRGO_API.logout();
      QASRGO_UI.showToast('Hisobdan chiqdingiz');
    });

    document.getElementById('prof-edit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!QASRGO_API.isLoggedIn()) {
        QASRGO_UI.openAuthModal();
        return;
      }
      try {
        await QASRGO_API.updateProfile({
          full_name: document.getElementById('pf-fullname').value.trim(),
          email: document.getElementById('pf-email').value.trim() || null
        });
        QASRGO_UI.showToast('Profil yangilandi');
        loadLiveProfile();
      } catch (err) {
        QASRGO_UI.showToast(err.message);
      }
    });

    document.getElementById('prof-addr-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!QASRGO_API.isLoggedIn()) {
        QASRGO_UI.openAuthModal();
        return;
      }
      try {
        await QASRGO_API.createAddress({
          title: document.getElementById('ad-title').value.trim(),
          region: document.getElementById('ad-region').value.trim(),
          district: document.getElementById('ad-district').value.trim(),
          street: document.getElementById('ad-street').value.trim(),
          house: document.getElementById('ad-house').value.trim(),
          floor: document.getElementById('ad-floor').value ? Number(document.getElementById('ad-floor').value) : null,
          has_elevator: document.getElementById('ad-lift').checked,
          is_default: true
        });
        e.target.reset();
        QASRGO_UI.showToast('Manzil saqlandi');
        loadLiveProfile();
      } catch (err) {
        QASRGO_UI.showToast(err.message);
      }
    });

    document.getElementById('prof-addresses')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-del-addr]');
      if (!btn) return;
      try {
        await QASRGO_API.deleteAddress(btn.getAttribute('data-del-addr'));
        QASRGO_UI.showToast("Manzil o'chirildi");
        loadLiveProfile();
      } catch (err) {
        QASRGO_UI.showToast(err.message);
      }
    });

    document.getElementById('prof-notifications')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-read-notif]');
      if (!btn) return;
      try {
        await QASRGO_API.markNotificationRead(btn.getAttribute('data-read-notif'));
        loadLiveProfile();
      } catch (err) {
        QASRGO_UI.showToast(err.message);
      }
    });

    document.getElementById('prof-read-all-btn')?.addEventListener('click', async () => {
      if (!QASRGO_API.isLoggedIn()) return;
      try {
        await QASRGO_API.markAllNotificationsRead();
        QASRGO_UI.showToast("Barcha bildirishnomalar o'qilgan deb belgilandi");
        loadLiveProfile();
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
