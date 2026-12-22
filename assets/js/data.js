/* ==========================================================================
   QASRGO — Shared Catalog, Orders & State Store (localStorage-backed)
   ========================================================================== */

(function () {
  const STORE_KEYS = {
    cart: 'qasrgo_cart_v1',
    wishlist: 'qasrgo_wishlist_v1',
    products: 'qasrgo_products_v1',
    orders: 'qasrgo_orders_v1',
    promo: 'qasrgo_promo_v1'
  };

  const HERO_SLIDES = [
    {
      kicker: 'KUZ — QISH 2026',
      title: 'Har kuni\nqasrdagidek',
      desc: "Ovqatlanish xonasi uchun yangi kolleksiya: yashil baxmal stullar va tabiiy yog'och stollar.",
      image: 'assets/images/hero-dining.jpg',
      ctaPrimary: { label: "Kolleksiyani ko'rish", href: 'catalog.html' },
      ctaSecondary: { label: 'Showroomga yozilish', href: 'product.html?id=verde' }
    },
    {
      kicker: 'IMZO KOLLEKSIYA',
      title: 'Baxmal.\nSokinlik.\nUslub.',
      desc: "Zumrad rangli Verde divani — qo'lda tikilgan, chuqur o'tirish joyi bilan.",
      image: 'assets/images/hero-verde.jpg',
      ctaPrimary: { label: 'Verde divanni ko\'rish', href: 'product.html?id=verde' },
      ctaSecondary: { label: "Katalogga o'tish", href: 'catalog.html?cat=divanlar' }
    },
    {
      kicker: 'TAYYOR INTERYERLAR',
      title: 'Butun xona —\nbitta buyurtma',
      desc: 'Dizaynerlarimiz xonangizni to\'liq jihozlab beradi: mebeldan dekorgacha.',
      image: 'assets/images/hero-living.jpg',
      ctaPrimary: { label: 'Interyerlarni ko\'rish', href: 'catalog.html' },
      ctaSecondary: { label: 'Maslahat olish', href: 'profile.html' }
    }
  ];

  const CATEGORIES = [
    { id: 'divanlar', name: 'Divanlar', count: 48, image: 'assets/images/hero-verde.jpg' },
    { id: 'kreslolar', name: 'Kreslolar', count: 32, image: 'assets/images/prod-kamar.jpg' },
    { id: 'stollar', name: 'Stollar', count: 56, image: 'assets/images/dining-bright.jpg' },
    { id: 'yotoqxona', name: 'Yotoqxona', count: 24, image: 'assets/images/hero-bedroom.jpg' },
    { id: 'konsollar', name: 'Konsollar', count: 18, image: 'assets/images/hero-living.jpg' },
    { id: 'javonlar', name: 'Javonlar', count: 21, image: 'assets/images/prod-loft.jpg' }
  ];

  const ROOMS = [
    { name: 'Mehmonxona', count: '120+ MAHSULOT', image: 'assets/images/hero-living.jpg', href: 'catalog.html?cat=divanlar' },
    { name: 'Yotoqxona', count: '80+ MAHSULOT', image: 'assets/images/hero-bedroom.jpg', href: 'catalog.html?cat=all' },
    { name: 'Ovqatlanish xonasi', count: '60+ MAHSULOT', image: 'assets/images/hero-dining.jpg', href: 'catalog.html?cat=stollar' }
  ];

  const SWATCHES = [
    { id: 'zumrad', name: 'Zumrad baxmal', hex: '#1F4D3A' },
    { id: 'qum', name: 'Qum', hex: '#CDB48E' },
    { id: 'konyak', name: 'Konyak', hex: '#9A5B34' },
    { id: 'grafit', name: 'Grafit', hex: '#3A3D40' },
    { id: 'sut', name: 'Sut', hex: '#EFE8DA' },
    { id: 'kul', name: 'Kul rang', hex: '#A8A9A4' }
  ];

  const DEFAULT_PRODUCTS = [
    {
      id: 'verde',
      sku: 'QG-2041',
      name: 'Verde divan',
      category: 'divanlar',
      categoryLabel: 'Divanlar',
      material: 'Baxmal',
      spec: "Baxmal · 3 o'rinli",
      seating: '3',
      price: 14900000,
      oldPrice: 16500000,
      badge: 'YANGI',
      badgeType: 'new',
      rating: '4.9',
      reviews: 34,
      stock: 11,
      status: 'Sotuvda',
      isNew: true,
      isBest: false,
      colors: ['zumrad', 'qum', 'konyak', 'grafit'],
      sizes: [
        { id: '2-seater', label: "2 o'rinli · 180 sm", price: 12900000, dims: 'Eni 180 sm · Chuqurligi 95 sm · Balandligi 82 sm' },
        { id: '3-seater', label: "3 o'rinli · 220 sm", price: 14900000, dims: 'Eni 220 sm · Chuqurligi 95 sm · Balandligi 82 sm' },
        { id: 'corner', label: 'Burchak · 280 sm', price: 19900000, dims: 'Eni 280 sm · Chuqurligi 170 sm · Balandligi 82 sm' }
      ],
      image: 'assets/images/hero-verde.jpg',
      gallery: [
        'assets/images/hero-verde.jpg',
        'assets/images/hero-living.jpg',
        'assets/images/prod-kamar.jpg',
        'assets/images/prod-loft.jpg'
      ],
      description: "QASRGO imzo kolleksiyasiga mansub Verde divani chuqur zumrad rangli italyan baxmali va tabiiy quruq eman karkasidan tayyorlangan. Keng o'rindiq va yuqori zichlikdagi ko'pik uzoq yillar shaklini saqlaydi."
    },
    {
      id: 'kamar',
      sku: 'QG-2038',
      name: 'Kamar divan',
      category: 'divanlar',
      categoryLabel: 'Divanlar',
      material: 'Tabiiy teri',
      spec: 'Tabiiy teri',
      seating: '3',
      price: 18400000,
      oldPrice: null,
      badge: 'YANGI',
      badgeType: 'new',
      rating: '4.8',
      reviews: 21,
      stock: 5,
      status: 'Sotuvda',
      isNew: true,
      isBest: true,
      colors: ['konyak', 'grafit', 'qum'],
      sizes: [
        { id: '3-seater', label: "3 o'rinli · 230 sm", price: 18400000, dims: 'Eni 230 sm · Chuqurligi 96 sm · Balandligi 78 sm' }
      ],
      image: 'assets/images/prod-kamar.jpg',
      gallery: ['assets/images/prod-kamar.jpg', 'assets/images/hero-living.jpg', 'assets/images/hero-verde.jpg', 'assets/images/prod-loft.jpg'],
      description: "Tabiiy konyak rangli teridan tikilgan Kamar divani yillar davomida yanada chiroyli patina hosil qiladi. Past profilli zamonaviy shakl mehmonxonaga iliq hashamat bag'ishlaydi."
    },
    {
      id: 'sol',
      sku: 'QG-1104',
      name: 'Sol kreslo',
      category: 'kreslolar',
      categoryLabel: 'Kreslolar',
      material: 'Rogojka mato',
      spec: 'Shoyi mato · Eman',
      seating: '1',
      price: 4200000,
      oldPrice: null,
      badge: 'XIT',
      badgeType: 'hit',
      rating: '4.9',
      reviews: 47,
      stock: 24,
      status: 'Sotuvda',
      isNew: true,
      isBest: true,
      colors: ['qum', 'sut', 'zumrad'],
      sizes: [
        { id: 'std', label: 'Standart · 74 sm', price: 4200000, dims: 'Eni 74 sm · Chuqurligi 78 sm · Balandligi 80 sm' }
      ],
      image: 'assets/images/hero-living.jpg',
      gallery: ['assets/images/hero-living.jpg', 'assets/images/prod-loft.jpg', 'assets/images/prod-kamar.jpg', 'assets/images/hero-verde.jpg'],
      description: "Tabiiy eman yog'ochidan yo'nilgan nafis suyanchiq va yumshoq o'rindiq uyg'unligi. O'qish burchagi va mehmonxona uchun mukammal aksent kreslo."
    },
    {
      id: 'perla',
      sku: 'QG-3012',
      name: 'Perla skameyka',
      category: 'kreslolar',
      categoryLabel: 'Kreslolar',
      material: 'Buklé',
      spec: 'Buklé mato',
      seating: '2',
      price: 3650000,
      oldPrice: null,
      badge: 'YANGI',
      badgeType: 'new',
      rating: '4.7',
      reviews: 15,
      stock: 2,
      status: 'Kam qoldi',
      isNew: true,
      isBest: false,
      colors: ['sut', 'qum', 'kul'],
      sizes: [
        { id: 'std', label: 'Standart · 140 sm', price: 3650000, dims: 'Eni 140 sm · Chuqurligi 46 sm · Balandligi 45 sm' }
      ],
      image: 'assets/images/hero-bedroom.jpg',
      gallery: ['assets/images/hero-bedroom.jpg', 'assets/images/prod-loft.jpg', 'assets/images/hero-living.jpg', 'assets/images/dining-bright.jpg'],
      description: "Yumshoq sut rangli buklé mato bilan qoplangan Perla skameykasi yo'lak, yotoqxona etagi yoki mehmonxona uchun ideal yechim."
    },
    {
      id: 'nord',
      sku: 'QG-4019',
      name: 'Nord stul',
      category: 'stollar',
      categoryLabel: 'Stol va stullar',
      material: 'Tabiiy teri',
      spec: 'Eko-teri · Buk',
      seating: '1',
      price: 890000,
      oldPrice: 1050000,
      badge: '−15%',
      badgeType: 'sale',
      rating: '4.8',
      reviews: 63,
      stock: 38,
      status: 'Sotuvda',
      isNew: true,
      isBest: false,
      colors: ['zumrad', 'konyak', 'grafit', 'qum'],
      sizes: [
        { id: 'std', label: 'Bitta dona', price: 890000, dims: 'Eni 52 sm · Chuqurligi 54 sm · Balandligi 81 sm' },
        { id: 'set4', label: "To'plam (4 dona)", price: 3390000, dims: '4 ta stul to\'plami · chegirma bilan' }
      ],
      image: 'assets/images/dining-bright.jpg',
      gallery: ['assets/images/dining-bright.jpg', 'assets/images/hero-dining.jpg', 'assets/images/hero-living.jpg', 'assets/images/prod-kamar.jpg'],
      description: "Ergonomik orqa suyanchiq va mustahkam buk yog'och oyoqli Nord stuli kundalik ovqatlanish stoli uchun qulaylik va minimalizm beradi."
    },
    {
      id: 'tosh',
      sku: 'QG-5008',
      name: 'Tosh konsol',
      category: 'stollar',
      categoryLabel: 'Stol va stullar',
      material: 'Rogojka mato',
      spec: "Massiv yog'och",
      seating: '2',
      price: 5100000,
      oldPrice: null,
      badge: 'YANGI',
      badgeType: 'new',
      rating: '4.9',
      reviews: 12,
      stock: 7,
      status: 'Sotuvda',
      isNew: true,
      isBest: false,
      colors: ['konyak', 'qum', 'grafit'],
      sizes: [
        { id: 'std', label: 'Standart · 150 sm', price: 5100000, dims: 'Eni 150 sm · Chuqurligi 38 sm · Balandligi 80 sm' }
      ],
      image: 'assets/images/hero-dining.jpg',
      gallery: ['assets/images/hero-dining.jpg', 'assets/images/dining-bright.jpg', 'assets/images/hero-living.jpg', 'assets/images/hero-bedroom.jpg'],
      description: "Travertin tosh va massiv yong'oq yog'ochi uyg'unligidagi Tosh konsol kirish yo'lagi yoki mehmonxona devorini hashamatli bezaydi."
    },
    {
      id: 'taburet',
      sku: 'QG-4088',
      name: 'Oq taburet',
      category: 'stollar',
      categoryLabel: 'Stol va stullar',
      material: 'Buklé',
      spec: 'Oqartirilgan eman',
      seating: '1',
      price: 720000,
      oldPrice: null,
      badge: 'YANGI',
      badgeType: 'new',
      rating: '4.6',
      reviews: 9,
      stock: 19,
      status: 'Qoralama',
      isNew: true,
      isBest: false,
      colors: ['sut', 'qum'],
      sizes: [
        { id: 'std', label: 'Standart · 46 sm', price: 720000, dims: 'Diametri 34 sm · Balandligi 46 sm' }
      ],
      image: 'assets/images/prod-loft.jpg',
      gallery: ['assets/images/prod-loft.jpg', 'assets/images/dining-bright.jpg', 'assets/images/hero-bedroom.jpg', 'assets/images/prod-kamar.jpg'],
      description: "Qo'lda silliqlangan oqartirilgan eman yog'ochidan yasalgan haykalsimon taburet. Yon stolcha yoki qo'shimcha o'rindiq sifatida ishlatiladi."
    },
    {
      id: 'loft',
      sku: 'QG-2099',
      name: 'Loft burchak divan',
      category: 'divanlar',
      categoryLabel: 'Divanlar',
      material: 'Buklé',
      spec: 'Buklé · Burchak',
      seating: 'Burchak',
      price: 21500000,
      oldPrice: 23900000,
      badge: '−10%',
      badgeType: 'sale',
      rating: '4.9',
      reviews: 28,
      stock: 2,
      status: 'Kam qoldi',
      isNew: false,
      isBest: true,
      colors: ['sut', 'qum', 'kul', 'zumrad'],
      sizes: [
        { id: 'corner', label: 'Burchak · 310 sm', price: 21500000, dims: 'Eni 310 sm · Chuqurligi 190 sm · Balandligi 76 sm' }
      ],
      image: 'assets/images/prod-loft.jpg',
      gallery: ['assets/images/prod-loft.jpg', 'assets/images/hero-living.jpg', 'assets/images/hero-verde.jpg', 'assets/images/prod-kamar.jpg'],
      description: "Katta oilalar va keng mehmonxonalar uchun yaratilgan Loft burchak divani. Modul tizimi tufayli o'ng yoki chap burchakka moslab o'rnatiladi."
    },
    {
      id: 'nube',
      sku: 'QG-2075',
      name: 'Nube divan',
      category: 'divanlar',
      categoryLabel: 'Divanlar',
      material: 'Rogojka mato',
      spec: "Rogojka · 4 o'rinli",
      seating: '4+',
      price: 16800000,
      oldPrice: null,
      badge: 'XIT',
      badgeType: 'hit',
      rating: '4.8',
      reviews: 19,
      stock: 8,
      status: 'Sotuvda',
      isNew: false,
      isBest: false,
      colors: ['kul', 'sut', 'qum'],
      sizes: [
        { id: '4-seater', label: "4 o'rinli · 260 sm", price: 16800000, dims: 'Eni 260 sm · Chuqurligi 102 sm · Balandligi 78 sm' }
      ],
      image: 'assets/images/prod-kamar.jpg',
      gallery: ['assets/images/prod-kamar.jpg', 'assets/images/prod-loft.jpg', 'assets/images/hero-living.jpg', 'assets/images/hero-verde.jpg'],
      description: "Bulutdek yumshoq yostiqlar va keng chuqurlikka ega Nube divani — dam olish oqshomlari uchun eng sevimli tanlov."
    },
    {
      id: 'ayvon',
      sku: 'QG-6015',
      name: 'Ayvon devor javoni',
      category: 'stollar',
      categoryLabel: 'Stol va stullar',
      material: 'Rogojka mato',
      spec: 'Eman · 4 qavat',
      seating: '2',
      price: 2900000,
      oldPrice: null,
      badge: 'XIT',
      badgeType: 'hit',
      rating: '4.8',
      reviews: 22,
      stock: 14,
      status: 'Sotuvda',
      isNew: false,
      isBest: true,
      colors: ['qum', 'konyak'],
      sizes: [
        { id: 'std', label: 'Standart · 120×185 sm', price: 2900000, dims: 'Eni 120 sm · Chuqurligi 32 sm · Balandligi 185 sm' }
      ],
      image: 'assets/images/hero-bedroom.jpg',
      gallery: ['assets/images/hero-bedroom.jpg', 'assets/images/hero-living.jpg', 'assets/images/dining-bright.jpg', 'assets/images/hero-verde.jpg'],
      description: "Minimalistik ochiq javon tizimi — kitoblar, keramika va bezak buyumlaringizni tartibli va chiroyli namoyish qilish uchun."
    }
  ];

  const DEFAULT_ORDERS = [
    {
      id: 'QG-1284',
      customer: 'Dilnoza Rahimova',
      initials: 'DR',
      phone: '+998 90 123 45 67',
      address: 'Toshkent, Yunusobod tumani, 4-mavze',
      deliveryTime: '24-dekabr · 10:00–14:00 · 5-qavat, lift bor',
      date: '19-dekabr, 09:14',
      payment: 'Click',
      productId: 'verde',
      productName: 'Verde divan',
      variant: 'Zumrad baxmal · 220 sm · 1 dona',
      itemsCount: 1,
      total: 14900000,
      status: 'Yangi',
      master: ''
    },
    {
      id: 'QG-1283',
      customer: 'Bobur Shovkatov',
      initials: 'BS',
      phone: '+998 97 445 12 89',
      address: 'Toshkent, Mirzo Ulug\'bek tumani',
      deliveryTime: 'Bugun · 14:00 gacha · 3-qavat',
      date: '18-dekabr, 17:40',
      payment: 'Payme',
      productId: 'loft',
      productName: 'Loft burchak divan',
      variant: 'Sut buklé · 310 sm · 1 dona',
      itemsCount: 1,
      total: 21500000,
      status: "Yo'lda",
      master: 'Ravshan — 1-brigada'
    },
    {
      id: 'QG-1281',
      customer: 'Jasur Alimov',
      initials: 'JA',
      phone: '+998 93 778 21 04',
      address: 'Toshkent, Shayxontohur tumani',
      deliveryTime: '25-dekabr · 12:00–16:00',
      date: '18-dekabr, 11:20',
      payment: 'Muddatli',
      productId: 'nord',
      productName: 'Nord stul × 6',
      variant: 'Zumrad eko-teri · 6 dona',
      itemsCount: 6,
      total: 5340000,
      status: 'Tayyorlanmoqda',
      master: 'Akmal — 2-brigada'
    },
    {
      id: 'QG-1279',
      customer: 'Kamola Yusupova',
      initials: 'KY',
      phone: '+998 99 301 55 12',
      address: 'Toshkent, Yakkasaroy tumani',
      deliveryTime: '23-dekabr · 15:00–18:00',
      date: '17-dekabr, 14:05',
      payment: 'Click',
      productId: 'kamar',
      productName: 'Kamar divan',
      variant: 'Konyak teri · 230 sm · 1 dona',
      itemsCount: 1,
      total: 18400000,
      status: 'Tayyorlanmoqda',
      master: 'Ravshan — 1-brigada'
    },
    {
      id: 'QG-1277',
      customer: 'Zarina Ergasheva',
      initials: 'ZE',
      phone: '+998 90 554 09 31',
      address: 'Toshkent, Chilonzor tumani',
      deliveryTime: 'Bugun · 17:00–20:00',
      date: '16-dekabr, 10:50',
      payment: 'Naqd',
      productId: 'perla',
      productName: 'Perla skameyka',
      variant: 'Sut buklé · 140 sm · 1 dona',
      itemsCount: 1,
      total: 3650000,
      status: "Yo'lda",
      master: 'Akmal — 2-brigada'
    },
    {
      id: 'QG-1274',
      customer: 'Sardor Mirzayev',
      initials: 'SM',
      phone: '+998 91 220 71 44',
      address: 'Toshkent, Sergeli tumani',
      deliveryTime: 'Yetkazildi · 15-dekabr',
      date: '14-dekabr, 16:30',
      payment: 'Payme',
      productId: 'sol',
      productName: 'Sol kreslo × 2',
      variant: 'Qum shoyi · 2 dona',
      itemsCount: 2,
      total: 8400000,
      status: 'Yetkazildi',
      master: 'Ravshan — 1-brigada'
    }
  ];

  const DEFAULT_CART = [
    {
      productId: 'verde',
      color: 'zumrad',
      sizeId: '3-seater',
      qty: 1
    },
    {
      productId: 'sol',
      color: 'qum',
      sizeId: 'std',
      qty: 2
    }
  ];

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore quota errors */
    }
  }

  function formatSum(value) {
    const num = Math.round(Number(value) || 0);
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
  }

  function formatMln(value) {
    const mln = (Number(value) || 0) / 1000000;
    return mln.toFixed(1).replace('.', ',') + ' mln';
  }

  function getProducts() {
    const stored = readJSON(STORE_KEYS.products, null);
    if (Array.isArray(stored) && stored.length > 0) return stored;
    writeJSON(STORE_KEYS.products, DEFAULT_PRODUCTS);
    return [...DEFAULT_PRODUCTS];
  }

  function saveProducts(list) {
    writeJSON(STORE_KEYS.products, list);
  }

  function getProductById(id) {
    const list = getProducts();
    return list.find((p) => p.id === id) || list[0];
  }

  function getOrders() {
    const stored = readJSON(STORE_KEYS.orders, null);
    if (Array.isArray(stored) && stored.length > 0) return stored;
    writeJSON(STORE_KEYS.orders, DEFAULT_ORDERS);
    return [...DEFAULT_ORDERS];
  }

  function saveOrders(list) {
    writeJSON(STORE_KEYS.orders, list);
  }

  function getCart() {
    const stored = readJSON(STORE_KEYS.cart, null);
    if (Array.isArray(stored)) return stored;
    writeJSON(STORE_KEYS.cart, DEFAULT_CART);
    return [...DEFAULT_CART];
  }

  function saveCart(list) {
    writeJSON(STORE_KEYS.cart, list);
    window.dispatchEvent(new CustomEvent('qasrgo:cart-updated'));
  }

  function addToCart(productId, options = {}) {
    const product = getProductById(productId);
    const color = options.color || (product.colors && product.colors[0]) || 'zumrad';
    const sizeId = options.sizeId || (product.sizes && product.sizes[0] && product.sizes[0].id) || 'std';
    const qty = Math.max(1, Number(options.qty) || 1);
    const cart = getCart();
    const existing = cart.find((item) => item.productId === productId && item.color === color && item.sizeId === sizeId);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ productId, color, sizeId, qty });
    }
    saveCart(cart);
    return cart;
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  }

  function getWishlist() {
    const stored = readJSON(STORE_KEYS.wishlist, null);
    if (Array.isArray(stored)) return stored;
    return ['verde', 'sol'];
  }

  function toggleWishlist(productId) {
    const list = getWishlist();
    const idx = list.indexOf(productId);
    let added = false;
    if (idx === -1) {
      list.push(productId);
      added = true;
    } else {
      list.splice(idx, 1);
    }
    writeJSON(STORE_KEYS.wishlist, list);
    window.dispatchEvent(new CustomEvent('qasrgo:wishlist-updated'));
    return added;
  }

  function getSwatchName(swatchId) {
    const found = SWATCHES.find((s) => s.id === swatchId);
    return found ? found.name : swatchId;
  }

  function getSwatchHex(swatchId) {
    const found = SWATCHES.find((s) => s.id === swatchId);
    return found ? found.hex : '#1F4D3A';
  }

  function getPromo() {
    return readJSON(STORE_KEYS.promo, '');
  }

  function setPromo(code) {
    writeJSON(STORE_KEYS.promo, code);
  }

  window.QASRGO = {
    HERO_SLIDES,
    CATEGORIES,
    ROOMS,
    SWATCHES,
    formatSum,
    formatMln,
    getProducts,
    saveProducts,
    getProductById,
    getOrders,
    saveOrders,
    getCart,
    saveCart,
    addToCart,
    getCartCount,
    getWishlist,
    toggleWishlist,
    getSwatchName,
    getSwatchHex,
    getPromo,
    setPromo
  };
})();
