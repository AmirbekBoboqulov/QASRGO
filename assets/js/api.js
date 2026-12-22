/* ==========================================================================
   QASRGO — Unified Django REST API Client
   Base URL: http://127.0.0.1:8000/api/ (override via localStorage 'qasrgo_api_base')
   Supports JWT Auth + auto token refresh + guest X-Session-ID cart
   ========================================================================== */

(function () {
  const KEYS = {
    baseUrl: 'qasrgo_api_base',
    access: 'qasrgo_access_token',
    refresh: 'qasrgo_refresh_token',
    user: 'qasrgo_user',
    sessionId: 'qasrgo_session_id'
  };

  // Same-origin API in production; localhost remains supported for local development.
  const DEFAULT_BASE = '/api/';

  function getBaseUrl() {
    let saved = window.QASRGO_API_BASE || localStorage.getItem(KEYS.baseUrl) || DEFAULT_BASE;
    const isRemoteHost = window.location.protocol.startsWith('http')
      && !['127.0.0.1', 'localhost'].includes(window.location.hostname);
    if (isRemoteHost && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i.test(saved)) {
      saved = DEFAULT_BASE;
      localStorage.removeItem(KEYS.baseUrl);
    }
    return saved.endsWith('/') ? saved : saved + '/';
  }

  function setBaseUrl(url) {
    const normalized = (url || DEFAULT_BASE).trim();
    localStorage.setItem(KEYS.baseUrl, normalized.endsWith('/') ? normalized : normalized + '/');
  }

  function getAccessToken() {
    return localStorage.getItem(KEYS.access) || '';
  }

  function getRefreshToken() {
    return localStorage.getItem(KEYS.refresh) || '';
  }

  function getSessionId() {
    let sid = localStorage.getItem(KEYS.sessionId);
    if (!sid) {
      sid = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID().replace(/-/g, '')
        : ('s' + Date.now() + Math.random().toString(16).slice(2)).slice(0, 32);
      localStorage.setItem(KEYS.sessionId, sid);
    }
    return sid;
  }

  function setAuth(user, tokens) {
    if (tokens && tokens.access) localStorage.setItem(KEYS.access, tokens.access);
    if (tokens && tokens.refresh) localStorage.setItem(KEYS.refresh, tokens.refresh);
    if (user) localStorage.setItem(KEYS.user, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('qasrgo:auth-changed', { detail: user }));
  }

  function clearAuth() {
    localStorage.removeItem(KEYS.access);
    localStorage.removeItem(KEYS.refresh);
    localStorage.removeItem(KEYS.user);
    window.dispatchEvent(new CustomEvent('qasrgo:auth-changed', { detail: null }));
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(KEYS.user);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function isLoggedIn() {
    return Boolean(getAccessToken() && getCurrentUser());
  }

  let onlineState = null; // true | false | null (unknown)

  async function tryRefreshToken() {
    const refresh = getRefreshToken();
    if (!refresh) return false;
    try {
      const res = await fetch(getBaseUrl() + 'auth/refresh/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh })
      });
      if (!res.ok) {
        clearAuth();
        return false;
      }
      const data = await res.json();
      if (data.access) {
        localStorage.setItem(KEYS.access, data.access);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  function extractErrorMessage(payload, fallback) {
    if (!payload) return fallback;
    if (typeof payload === 'string') return payload;
    if (payload.detail) return payload.detail;
    const firstKey = Object.keys(payload)[0];
    if (firstKey) {
      const val = payload[firstKey];
      if (Array.isArray(val) && val[0]) return `${firstKey}: ${val[0]}`;
      if (typeof val === 'string') return `${firstKey}: ${val}`;
    }
    return fallback;
  }

  async function request(path, options = {}, _retried = false) {
    const url = path.startsWith('http') ? path : getBaseUrl() + path.replace(/^\/+/, '');
    const headers = Object.assign({}, options.headers || {});
    const isFormData = options.body instanceof FormData;

    if (!isFormData && options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const token = getAccessToken();
    if (token && options.auth !== false) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (options.useSession !== false) {
      headers['X-Session-ID'] = getSessionId();
    }

    const fetchOpts = {
      method: options.method || 'GET',
      headers,
      body: isFormData ? options.body : (options.body ? JSON.stringify(options.body) : undefined)
    };

    let res;
    try {
      res = await fetch(url, fetchOpts);
      onlineState = true;
    } catch (err) {
      onlineState = false;
      const e = new Error('Backend serveriga ulanib bo\'lmadi (offline)');
      e.isNetworkError = true;
      throw e;
    }

    if (res.status === 401 && !_retried && options.auth !== false && getRefreshToken()) {
      const refreshed = await tryRefreshToken();
      if (refreshed) {
        return request(path, options, true);
      }
    }

    if (res.status === 204) return null;

    let data = null;
    const text = await res.text();
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (!res.ok) {
      const err = new Error(extractErrorMessage(data, `HTTP ${res.status}`));
      err.status = res.status;
      err.payload = data;
      throw err;
    }

    return data;
  }

  function toQuery(params = {}) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') sp.set(k, v);
    });
    const str = sp.toString();
    return str ? `?${str}` : '';
  }

  // Status display labels (backend codes -> Uzbek UI labels)
  const ORDER_STATUS_LABELS = {
    new: 'Yangi',
    preparing: 'Tayyorlanmoqda',
    shipping: "Yo'lda",
    delivered: 'Yetkazildi',
    cancelled: 'Bekor qilingan',
    returned: 'Qaytarilgan'
  };

  const PAYMENT_METHOD_LABELS = {
    click: 'Click',
    payme: 'Payme',
    installment: "Muddatli to'lov",
    cash: 'Naqd pul'
  };

  const PRODUCT_STATUS_LABELS = {
    draft: 'Qoralama',
    active: 'Sotuvda',
    archived: 'Arxiv'
  };

  // Normalize a Django ProductListSerializer / ProductDetailSerializer item
  // so existing UI renderers work seamlessly with backend data.
  function normalizeProduct(p) {
    if (!p) return null;
    const categorySlug = (p.category && p.category.slug) || '';
    const categoryName = (p.category && p.category.name_uz) || p.category_name || 'Mebel';
    const price = Number(p.min_price ?? p.base_price ?? 0);
    const oldPrice = p.old_price ? Number(p.old_price) : null;
    const badge = oldPrice && oldPrice > price
      ? `−${Math.round((1 - price / oldPrice) * 100)}%`
      : (p.is_new ? 'YANGI' : (p.is_featured ? 'XIT' : null));
    const badgeType = oldPrice && oldPrice > price ? 'sale' : (p.is_new ? 'new' : 'hit');
    const variants = Array.isArray(p.variants) ? p.variants : [];
    const gallery = Array.isArray(p.images) && p.images.length
      ? p.images.map((img) => img.image_url)
      : (p.primary_image ? [p.primary_image] : ['assets/images/hero-verde.jpg']);

    const dimsParts = [];
    if (p.width_cm) dimsParts.push(`Eni ${p.width_cm} sm`);
    if (p.depth_cm) dimsParts.push(`Chuqurligi ${p.depth_cm} sm`);
    if (p.height_cm) dimsParts.push(`Balandligi ${p.height_cm} sm`);

    return {
      id: p.id,
      slug: p.slug,
      sku: p.sku || '',
      name: p.name,
      category: categorySlug,
      categoryId: p.category ? p.category.id : null,
      categoryLabel: categoryName,
      material: p.material || '',
      spec: [p.material, p.sku].filter(Boolean).join(' · ') || categoryName,
      price,
      base_price: Number(p.base_price ?? price),
      oldPrice,
      badge,
      badgeType,
      status: p.status,
      isNew: Boolean(p.is_new),
      isBest: Boolean(p.is_featured),
      installmentAllowed: p.installment_allowed !== false,
      dims: dimsParts.join(' · ') || '—',
      image: p.primary_image || gallery[0],
      gallery,
      variants,
      rooms: p.rooms || [],
      description: p.description || '',
      _raw: p,
      _isBackend: true
    };
  }

  window.QASRGO_API = {
    getBaseUrl,
    setBaseUrl,
    getSessionId,
    getAccessToken,
    getCurrentUser,
    isLoggedIn,
    setAuth,
    clearAuth,
    isOnline: () => onlineState,
    ORDER_STATUS_LABELS,
    PAYMENT_METHOD_LABELS,
    PRODUCT_STATUS_LABELS,
    normalizeProduct,

    async ping() {
      try {
        await request('content/home/', { auth: false });
        return true;
      } catch {
        return false;
      }
    },

    // Auth
    requestOtp: (phone) => request('auth/request-otp/', { method: 'POST', auth: false, body: { phone } }),
    async verifyOtp(phone, code, fullName = '') {
      const data = await request('auth/verify-otp/', {
        method: 'POST',
        auth: false,
        body: { phone, code, full_name: fullName }
      });
      setAuth(data.user, data.tokens);
      return data;
    },
    logout: () => clearAuth(),

    // Users / Profile / Addresses / Notifications
    getProfile: () => request('users/profile/'),
    updateProfile: (body) => request('users/profile/', { method: 'PATCH', body }),
    getAddresses: () => request('users/addresses/'),
    createAddress: (body) => request('users/addresses/', { method: 'POST', body }),
    updateAddress: (id, body) => request(`users/addresses/${id}/`, { method: 'PATCH', body }),
    deleteAddress: (id) => request(`users/addresses/${id}/`, { method: 'DELETE' }),
    getNotifications: () => request('users/notifications/'),
    markNotificationRead: (id) => request(`users/notifications/${id}/read/`, { method: 'PATCH' }),
    markAllNotificationsRead: () => request('users/notifications/read-all/', { method: 'PATCH' }),

    // Catalog
    getCategories: () => request('catalog/categories/', { auth: false }),
    getRooms: () => request('catalog/rooms/', { auth: false }),
    getProducts: (params = {}) => request('catalog/products/' + toQuery(params), { auth: false }),
    getProduct: (slug) => request(`catalog/products/${encodeURIComponent(slug)}/`, { auth: false }),
    getFavorites: () => request('favorites/'),
    toggleFavorite: (productId) => request(`favorites/${productId}/toggle/`, { method: 'POST' }),
    getReviews: (slug) => request(`catalog/products/${encodeURIComponent(slug)}/reviews/`, { auth: false }),
    createReview: (slug, body) => request(`catalog/products/${encodeURIComponent(slug)}/reviews/`, { method: 'POST', body }),

    // Content & Engagement
    getHome: () => request('content/home/', { auth: false }),
    getBanners: (placement = 'web_hero') => request('content/banners/' + toQuery({ placement }), { auth: false }),
    validatePromoCode: (code, subtotal) => request('content/promo-codes/validate/', { method: 'POST', auth: false, body: { code, subtotal } }),
    createConsultation: (body) => request('content/consultations/', { method: 'POST', body }),
    subscribe: (contact, source = 'web_footer') => request('content/subscribers/', { method: 'POST', auth: false, body: { contact, source } }),

    // Commerce: Cart & Orders
    getCart: () => request('cart/'),
    addCartItem: (variantId, qty = 1) => request('cart/items/', { method: 'POST', body: { variant_id: Number(variantId), qty: Number(qty) } }),
    updateCartItem: (itemId, qty) => request(`cart/items/${itemId}/`, { method: 'PATCH', body: { qty: Number(qty) } }),
    deleteCartItem: (itemId) => request(`cart/items/${itemId}/`, { method: 'DELETE' }),
    applyCartPromo: (code) => request('cart/promo-code/', { method: 'POST', body: { code } }),
    checkout: (body) => request('orders/checkout/', { method: 'POST', body }),
    getOrders: () => request('orders/'),
    getOrder: (number) => request(`orders/${encodeURIComponent(number)}/`),

    // Admin API
    admin: {
      getDashboard: () => request('admin/dashboard/'),
      // Categories
      listCategories: () => request('admin/categories/'),
      createCategory: (body) => request('admin/categories/', { method: 'POST', body }),
      updateCategory: (id, body) => request(`admin/categories/${id}/`, { method: 'PATCH', body }),
      deleteCategory: (id) => request(`admin/categories/${id}/`, { method: 'DELETE' }),
      // Products
      listProducts: () => request('admin/products/'),
      createProduct: (body) => request('admin/products/', { method: 'POST', body }),
      updateProduct: (id, body) => request(`admin/products/${id}/`, { method: 'PATCH', body }),
      deleteProduct: (id) => request(`admin/products/${id}/`, { method: 'DELETE' }),
      // Banners
      listBanners: () => request('admin/banners/'),
      createBanner: (body) => request('admin/banners/', { method: 'POST', body }),
      deleteBanner: (id) => request(`admin/banners/${id}/`, { method: 'DELETE' }),
      // Promo codes
      listPromoCodes: () => request('admin/promo-codes/'),
      createPromoCode: (body) => request('admin/promo-codes/', { method: 'POST', body }),
      updatePromoCode: (id, body) => request(`admin/promo-codes/${id}/`, { method: 'PATCH', body }),
      deletePromoCode: (id) => request(`admin/promo-codes/${id}/`, { method: 'DELETE' }),
      // Orders
      listOrders: (params = {}) => request('admin/orders/' + toQuery(params)),
      getOrder: (number) => request(`admin/orders/${encodeURIComponent(number)}/`),
      changeOrderStatus: (number, status, note = '') => request(`admin/orders/${encodeURIComponent(number)}/status/`, { method: 'POST', body: { status, note } }),
      // Inventory
      listInventory: (params = {}) => request('admin/inventory/' + toQuery(params)),
      adjustInventory: (body) => request('admin/inventory/adjust/', { method: 'POST', body })
    }
  };
})();
