/* ==========================================================================
   QASRGO — Cart & Checkout Page
   Connected to: GET/POST/PATCH/DELETE /api/cart/, promo-code/,
                 GET/POST /api/users/addresses/, POST /api/orders/checkout/
   ========================================================================== */

(function () {
  let paymentMethod = 'cash';
  let installmentMonths = '12';
  let appliedPromo = '';
  let backendCart = null;
  let isBackend = false;
  let addresses = [];

  document.addEventListener('DOMContentLoaded', async () => {
    appliedPromo = QASRGO.getPromo() || '';
    const promoInput = document.getElementById('promo-input');
    if (promoInput && appliedPromo) promoInput.value = appliedPromo;

    await loadCart();
    await loadAddresses();
    bindEvents();

    window.addEventListener('qasrgo:auth-changed', async () => {
      await loadCart();
      await loadAddresses();
    });
  });

  async function loadCart() {
    if (window.QASRGO_API) {
      try {
        backendCart = await QASRGO_API.getCart();
        isBackend = true;
        if (backendCart.promo_code_text) {
          appliedPromo = backendCart.promo_code_text;
          const promoInput = document.getElementById('promo-input');
          if (promoInput) promoInput.value = appliedPromo;
        }
        renderBackendCart(backendCart);
        return;
      } catch {
        isBackend = false;
      }
    }
    renderLocalCart();
  }

  async function loadAddresses() {
    const sel = document.getElementById('c-address-select');
    const wrap = document.getElementById('saved-address-wrap');
    if (!sel || !wrap) return;
    if (!window.QASRGO_API || !QASRGO_API.isLoggedIn()) {
      wrap.style.display = 'none';
      return;
    }
    try {
      addresses = await QASRGO_API.getAddresses();
      if (Array.isArray(addresses) && addresses.length) {
        wrap.style.display = 'block';
        sel.innerHTML = addresses.map((a) => `
          <option value="${a.id}" ${a.is_default ? 'selected' : ''}>
            ${a.title ? a.title + ' — ' : ''}${a.region}, ${a.district}, ${a.street} ${a.house || ''}
          </option>
        `).join('');
      } else {
        wrap.style.display = 'none';
      }
    } catch {
      wrap.style.display = 'none';
    }
  }

  function renderBackendCart(cart) {
    const listWrap = document.getElementById('cart-items-wrap');
    if (!listWrap) return;

    const items = cart.items || [];
    if (!items.length) {
      listWrap.innerHTML = `
        <div class="empty-state">
          <h2>Savatingiz bo'sh</h2>
          <p>Yoqqan mebellarni katalogdan tanlab savatga qo'shing.</p>
          <a href="catalog.html" class="btn btn--dark">Katalogga o'tish</a>
        </div>
      `;
      updateSummary(0, 0, 0, 0);
      return;
    }

    listWrap.innerHTML = items.map((item) => `
      <div class="cart-line" data-b-item="${item.id}">
        <a href="product.html?id=${encodeURIComponent(item.product_slug || item.product_id)}">
          <img class="cart-line__img" src="${item.image_url || 'assets/images/hero-verde.jpg'}" alt="${item.product_name}">
        </a>
        <div>
          <a href="product.html?id=${encodeURIComponent(item.product_slug || item.product_id)}" class="cart-line__name">${item.product_name}</a>
          <div class="cart-line__meta">${item.color || 'Standart'} · ${item.size_label || ''}</div>
          <button type="button" class="cart-line__remove" data-b-remove="${item.id}">O'chirish</button>
        </div>
        <div class="cart-line__right">
          <div class="cart-line__price">${QASRGO.formatSum(item.line_total)}</div>
          <div class="stepper stepper--sm">
            <button type="button" data-b-dec="${item.id}" data-qty="${item.qty}" aria-label="Kamaytirish">−</button>
            <span class="stepper__val">${item.qty}</span>
            <button type="button" data-b-inc="${item.id}" data-qty="${item.qty}" aria-label="Ko'paytirish">+</button>
          </div>
        </div>
      </div>
    `).join('');

    updateSummary(cart.item_count, cart.subtotal, cart.discount, cart.total);
  }

  function getLinePrice(item) {
    const p = QASRGO.getProductById(item.productId);
    const size = (p.sizes || []).find((s) => s.id === item.sizeId) || (p.sizes && p.sizes[0]);
    return {
      product: p,
      sizeLabel: size ? size.label : 'Standart',
      unitPrice: size ? size.price : p.price
    };
  }

  function renderLocalCart() {
    const listWrap = document.getElementById('cart-items-wrap');
    if (!listWrap) return;

    const cart = QASRGO.getCart();
    if (cart.length === 0) {
      listWrap.innerHTML = `
        <div class="empty-state">
          <h2>Savatingiz bo'sh</h2>
          <p>Yoqqan mebellarni katalogdan tanlab savatga qo'shing.</p>
          <a href="catalog.html" class="btn btn--dark">Katalogga o'tish</a>
        </div>
      `;
      updateSummary(0, 0, 0, 0);
      return;
    }

    let subtotal = 0;
    let totalCount = 0;
    let baseDiscount = 0;

    listWrap.innerHTML = cart.map((item, idx) => {
      const info = getLinePrice(item);
      const lineTotal = info.unitPrice * item.qty;
      subtotal += lineTotal;
      totalCount += item.qty;
      if (info.product.oldPrice && info.product.oldPrice > info.product.price) {
        baseDiscount += (info.product.oldPrice - info.product.price) * item.qty;
      }
      return `
        <div class="cart-line" data-cart-idx="${idx}">
          <a href="product.html?id=${encodeURIComponent(info.product.id)}">
            <img class="cart-line__img" src="${info.product.image}" alt="${info.product.name}">
          </a>
          <div>
            <a href="product.html?id=${encodeURIComponent(info.product.id)}" class="cart-line__name">${info.product.name}</a>
            <div class="cart-line__meta">${QASRGO.getSwatchName(item.color)} · ${info.sizeLabel}</div>
            <button type="button" class="cart-line__remove" data-remove-idx="${idx}">O'chirish</button>
          </div>
          <div class="cart-line__right">
            <div class="cart-line__price">${QASRGO.formatSum(lineTotal)}</div>
            <div class="stepper stepper--sm">
              <button type="button" data-dec-idx="${idx}" aria-label="Kamaytirish">−</button>
              <span class="stepper__val">${item.qty}</span>
              <button type="button" data-inc-idx="${idx}" aria-label="Ko'paytirish">+</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const promoDiscount = appliedPromo === 'QASR10' ? Math.round(subtotal * 0.1) : 0;
    const totalDiscount = baseDiscount + promoDiscount;
    updateSummary(totalCount, subtotal, totalDiscount, Math.max(0, subtotal - totalDiscount));
  }

  function updateSummary(count, subtotal, discount, total) {
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set('sum-count-label', `Mahsulotlar (${count})`);
    set('sum-subtotal', QASRGO.formatSum(subtotal));
    set('sum-discount', discount > 0 ? `− ${QASRGO.formatSum(discount)}` : "0 so'm");
    set('sum-total', QASRGO.formatSum(total));
  }

  function bindEvents() {
    document.getElementById('cart-items-wrap')?.addEventListener('click', async (e) => {
      // Backend cart events
      if (isBackend && window.QASRGO_API) {
        const inc = e.target.closest('[data-b-inc]');
        const dec = e.target.closest('[data-b-dec]');
        const rem = e.target.closest('[data-b-remove]');
        try {
          if (inc) {
            backendCart = await QASRGO_API.updateCartItem(inc.getAttribute('data-b-inc'), Number(inc.getAttribute('data-qty')) + 1);
            renderBackendCart(backendCart);
            window.dispatchEvent(new CustomEvent('qasrgo:cart-updated'));
          } else if (dec) {
            const nextQty = Math.max(1, Number(dec.getAttribute('data-qty')) - 1);
            backendCart = await QASRGO_API.updateCartItem(dec.getAttribute('data-b-dec'), nextQty);
            renderBackendCart(backendCart);
            window.dispatchEvent(new CustomEvent('qasrgo:cart-updated'));
          } else if (rem) {
            backendCart = await QASRGO_API.deleteCartItem(rem.getAttribute('data-b-remove'));
            renderBackendCart(backendCart);
            window.dispatchEvent(new CustomEvent('qasrgo:cart-updated'));
          }
        } catch (err) {
          QASRGO_UI.showToast(err.message);
        }
        return;
      }

      // Local demo cart events
      const cart = QASRGO.getCart();
      const inc = e.target.closest('[data-inc-idx]');
      const dec = e.target.closest('[data-dec-idx]');
      const rem = e.target.closest('[data-remove-idx]');
      if (inc) {
        cart[Number(inc.getAttribute('data-inc-idx'))].qty += 1;
        QASRGO.saveCart(cart);
        renderLocalCart();
      } else if (dec) {
        const i = Number(dec.getAttribute('data-dec-idx'));
        cart[i].qty = Math.max(1, cart[i].qty - 1);
        QASRGO.saveCart(cart);
        renderLocalCart();
      } else if (rem) {
        cart.splice(Number(rem.getAttribute('data-remove-idx')), 1);
        QASRGO.saveCart(cart);
        renderLocalCart();
      }
    });

    document.querySelectorAll('[data-pay]').forEach((card) => {
      card.addEventListener('click', () => {
        paymentMethod = card.getAttribute('data-pay');
        document.querySelectorAll('[data-pay]').forEach((c) => c.classList.toggle('is-active', c === card));
        const instWrap = document.getElementById('installment-months-wrap');
        if (instWrap) instWrap.style.display = paymentMethod === 'installment' ? 'flex' : 'none';
      });
    });

    document.querySelectorAll('[data-inst-m]').forEach((btn) => {
      btn.addEventListener('click', () => {
        installmentMonths = btn.getAttribute('data-inst-m');
        document.querySelectorAll('[data-inst-m]').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    document.getElementById('promo-apply-btn')?.addEventListener('click', async () => {
      const input = document.getElementById('promo-input');
      const code = (input?.value || '').trim().toUpperCase();
      if (!code) return;

      if (isBackend && window.QASRGO_API) {
        try {
          backendCart = await QASRGO_API.applyCartPromo(code);
          appliedPromo = code;
          renderBackendCart(backendCart);
          QASRGO_UI.showToast(`${code} promokodi qo'llandi!`);
        } catch (err) {
          QASRGO_UI.showToast(err.message || 'Promokod yaroqsiz');
        }
        return;
      }

      if (code === 'QASR10') {
        appliedPromo = code;
        QASRGO.setPromo(code);
        QASRGO_UI.showToast("QASR10 promokodi qo'llandi — 10% chegirma!");
        renderLocalCart();
      } else {
        appliedPromo = '';
        QASRGO.setPromo('');
        QASRGO_UI.showToast("Promokod topilmadi. Masalan: QASR10");
        renderLocalCart();
      }
    });

    document.getElementById('checkout-submit-btn')?.addEventListener('click', async () => {
      // Live backend checkout
      if (isBackend && window.QASRGO_API) {
        if (!QASRGO_API.isLoggedIn()) {
          QASRGO_UI.openAuthModal(async () => {
            await loadCart();
            await loadAddresses();
            QASRGO_UI.showToast('Tizimga kirdingiz — endi buyurtmani tasdiqlang');
          });
          return;
        }
        if (!backendCart || !(backendCart.items || []).length) {
          QASRGO_UI.showToast("Avval savatga mahsulot qo'shing");
          return;
        }

        const payload = {
          payment_method: paymentMethod,
          delivery_slot: (document.getElementById('c-slot')?.value || '10:00-14:00').trim(),
          comment: (document.getElementById('c-comment')?.value || '').trim()
        };
        const deliveryDate = document.getElementById('c-date')?.value;
        if (deliveryDate) payload.delivery_date = deliveryDate;
        const addrSel = document.getElementById('c-address-select');
        if (addrSel && addrSel.value && addresses.length) payload.address_id = Number(addrSel.value);
        if (paymentMethod === 'installment') payload.installment_months = installmentMonths;

        try {
          const order = await QASRGO_API.checkout(payload);
          document.getElementById('success-order-id').textContent = `#${order.number}`;
          document.getElementById('order-success-modal')?.classList.add('is-open');
          await loadCart();
          window.dispatchEvent(new CustomEvent('qasrgo:cart-updated'));
        } catch (err) {
          QASRGO_UI.showToast(err.message);
        }
        return;
      }

      // Offline demo checkout
      const cart = QASRGO.getCart();
      if (cart.length === 0) {
        QASRGO_UI.showToast("Avval savatga mahsulot qo'shing");
        return;
      }
      const name = (document.getElementById('c-name')?.value || 'Bobur Shovkatov').trim();
      const phone = (document.getElementById('c-phone')?.value || '+998 90 000 00 00').trim();
      const address = (document.getElementById('c-address')?.value || 'Toshkent').trim();
      const date = (document.getElementById('c-date')?.value || '24-dekabr').trim();
      const slot = (document.getElementById('c-slot')?.value || '10:00–14:00').trim();

      let subtotal = 0;
      let count = 0;
      const firstInfo = getLinePrice(cart[0]);
      cart.forEach((item) => {
        const info = getLinePrice(item);
        subtotal += info.unitPrice * item.qty;
        count += item.qty;
      });
      const promoDiscount = appliedPromo === 'QASR10' ? Math.round(subtotal * 0.1) : 0;
      const finalTotal = Math.max(0, subtotal - promoDiscount);

      const orders = QASRGO.getOrders();
      const orderId = `QG-${1285 + Math.floor(Math.random() * 80)}`;
      const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'MY';

      orders.unshift({
        id: orderId,
        customer: name,
        initials,
        phone,
        address,
        deliveryTime: `${date} · ${slot}`,
        date: 'Bugun',
        payment: QASRGO_API.PAYMENT_METHOD_LABELS[paymentMethod] || paymentMethod,
        productId: firstInfo.product.id,
        productName: cart.length > 1 ? `${firstInfo.product.name} + ${cart.length - 1}` : firstInfo.product.name,
        variant: `${QASRGO.getSwatchName(cart[0].color)} · ${firstInfo.sizeLabel}`,
        itemsCount: count,
        total: finalTotal,
        status: 'Yangi',
        master: ''
      });

      QASRGO.saveOrders(orders);
      QASRGO.saveCart([]);
      QASRGO.setPromo('');
      document.getElementById('success-order-id').textContent = `#${orderId}`;
      document.getElementById('order-success-modal')?.classList.add('is-open');
      renderLocalCart();
    });
  }
})();
