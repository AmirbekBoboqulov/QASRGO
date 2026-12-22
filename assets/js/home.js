/* ==========================================================================
   QASRGO — Home Page (Connected to GET /api/content/home/ & subscribers/)
   ========================================================================== */

(function () {
  let homeProducts = [];
  let newProducts = [];
  let featuredProducts = [];

  document.addEventListener('DOMContentLoaded', async () => {
    await loadHomeData();
    initNewsletter();
  });

  async function loadHomeData() {
    if (window.QASRGO_API) {
      try {
        const data = await QASRGO_API.getHome();
        const slides = (data.banners || []).length
          ? data.banners.map((b) => ({
              kicker: b.kicker || 'QASRGO',
              title: b.title,
              desc: b.subtitle || '',
              image: b.image_url,
              ctaPrimary: { label: "Kolleksiyani ko'rish", href: b.link_url || 'catalog.html' },
              ctaSecondary: { label: 'Showroomga yozilish', consult: 'showroom' }
            }))
          : QASRGO.HERO_SLIDES;

        const cats = (data.categories || []).length
          ? data.categories.map((c) => ({
              id: c.slug,
              name: c.name_uz,
              count: null,
              image: c.image_url || 'assets/images/hero-verde.jpg'
            }))
          : QASRGO.CATEGORIES;

        const rooms = (data.rooms || []).length
          ? data.rooms.map((r, i) => ({
              name: r.name,
              count: 'KOLLEKSIYA',
              image: (QASRGO.ROOMS[i] && QASRGO.ROOMS[i].image) || 'assets/images/hero-living.jpg',
              href: `catalog.html?room=${encodeURIComponent(r.slug)}`
            }))
          : QASRGO.ROOMS;

        newProducts = (data.new_products || []).map(QASRGO_API.normalizeProduct);
        featuredProducts = (data.featured_products || []).map(QASRGO_API.normalizeProduct);
        homeProducts = [...newProducts, ...featuredProducts];

        initHero(slides);
        renderCategories(cats);
        initNewArrivals(newProducts.length ? newProducts : QASRGO.getProducts().filter((p) => p.isNew).slice(0, 7));
        renderRooms(rooms);
        initBestsellers(featuredProducts.length ? featuredProducts : QASRGO.getProducts().filter((p) => p.isBest));
        return;
      } catch {
        /* fallback to demo data if backend offline */
      }
    }

    initHero(QASRGO.HERO_SLIDES.map((s) => ({
      ...s,
      ctaSecondary: s.ctaSecondary.label.includes('Showroom') || s.ctaSecondary.label.includes('Maslahat')
        ? { label: s.ctaSecondary.label, consult: s.ctaSecondary.label.includes('Maslahat') ? 'designer' : 'showroom' }
        : s.ctaSecondary
    })));
    renderCategories(QASRGO.CATEGORIES);
    initNewArrivals(QASRGO.getProducts().filter((p) => p.isNew).slice(0, 7));
    renderRooms(QASRGO.ROOMS);
    initBestsellers(QASRGO.getProducts().filter((p) => p.isBest));
  }

  function initHero(slides) {
    const heroEl = document.getElementById('hero-carousel');
    if (!heroEl || !slides.length) return;
    let active = 0;
    let timer = null;

    heroEl.innerHTML = `
      ${slides.map((s, i) => `
        <div class="hero__slide ${i === 0 ? 'is-active' : ''}" data-slide="${i}">
          <img class="hero__bg" src="${s.image}" alt="${String(s.title).replace(/\n/g, ' ')}">
          <div class="hero__overlay"></div>
          <div class="container hero__content">
            <span class="kicker kicker--gold">${s.kicker}</span>
            <h1 class="hero__title">${s.title}</h1>
            <p class="hero__desc">${s.desc}</p>
            <div class="hero__ctas">
              <a href="${s.ctaPrimary.href}" class="btn btn--gold btn--lg">${s.ctaPrimary.label}</a>
              ${s.ctaSecondary.consult
                ? `<button type="button" class="btn btn--outline-light btn--lg" data-open-consultation="${s.ctaSecondary.consult}">${s.ctaSecondary.label}</button>`
                : `<a href="${s.ctaSecondary.href}" class="btn btn--outline-light btn--lg">${s.ctaSecondary.label}</a>`}
            </div>
          </div>
        </div>
      `).join('')}
      <div class="hero__controls">
        <div class="container hero__controls-inner">
          <div class="hero__counter">
            <span id="hero-num">01 / 0${slides.length}</span>
            <div class="hero__bars">
              ${slides.map((_, i) => `<button type="button" class="hero__bar ${i === 0 ? 'is-active' : ''}" data-go="${i}" aria-label="${i + 1}-slayd"></button>`).join('')}
            </div>
          </div>
          <div class="hero__arrows">
            <button type="button" class="icon-btn icon-btn--dark" id="hero-prev" aria-label="Oldingi slayd">${QASRGO_UI.ICONS.left}</button>
            <button type="button" class="icon-btn icon-btn--dark" id="hero-next" aria-label="Keyingi slayd">${QASRGO_UI.ICONS.right}</button>
          </div>
        </div>
      </div>
    `;

    const setSlide = (idx) => {
      active = (idx + slides.length) % slides.length;
      heroEl.querySelectorAll('.hero__slide').forEach((el, i) => el.classList.toggle('is-active', i === active));
      heroEl.querySelectorAll('.hero__bar').forEach((el, i) => el.classList.toggle('is-active', i === active));
      const num = document.getElementById('hero-num');
      if (num) num.textContent = `0${active + 1} / 0${slides.length}`;
    };

    const startAuto = () => {
      clearInterval(timer);
      if (slides.length > 1) timer = setInterval(() => setSlide(active + 1), 6500);
    };

    heroEl.querySelector('#hero-prev')?.addEventListener('click', () => { setSlide(active - 1); startAuto(); });
    heroEl.querySelector('#hero-next')?.addEventListener('click', () => { setSlide(active + 1); startAuto(); });
    heroEl.querySelectorAll('.hero__bar').forEach((bar) => {
      bar.addEventListener('click', () => { setSlide(Number(bar.getAttribute('data-go'))); startAuto(); });
    });

    startAuto();
  }

  function renderCategories(cats) {
    const grid = document.getElementById('categories-grid');
    if (!grid) return;
    grid.innerHTML = cats.slice(0, 6).map((c) => `
      <a class="cat-card" href="catalog.html?cat=${encodeURIComponent(c.id)}">
        <div class="cat-card__arch">
          <img src="${c.image}" alt="${c.name}" loading="lazy">
        </div>
        <div class="cat-card__name">${c.name}</div>
        <div class="cat-card__count">${c.count ? `${c.count} ta model` : "Ko'rish →"}</div>
      </a>
    `).join('');
  }

  function initNewArrivals(items) {
    const track = document.getElementById('new-track');
    if (!track) return;
    track.innerHTML = items.map((p) => QASRGO_UI.renderProductCard(p)).join('');

    let offset = 0;
    const step = 324;
    const update = () => {
      const wrapW = track.parentElement.clientWidth;
      const visible = Math.max(1, Math.floor((wrapW + 24) / step));
      const maxOffset = Math.max(0, items.length - visible);
      offset = Math.min(Math.max(0, offset), maxOffset);
      track.style.transform = `translateX(${-offset * step}px)`;
    };

    document.getElementById('new-prev')?.addEventListener('click', () => { offset -= 1; update(); });
    document.getElementById('new-next')?.addEventListener('click', () => { offset += 1; update(); });
    window.addEventListener('resize', update);
  }

  function renderRooms(rooms) {
    const grid = document.getElementById('rooms-grid');
    if (!grid) return;
    grid.innerHTML = rooms.slice(0, 3).map((r) => `
      <a class="room-card" href="${r.href}">
        <img src="${r.image}" alt="${r.name}" loading="lazy">
        <div class="room-card__overlay"></div>
        <div class="room-card__content">
          <span class="room-card__count">${r.count}</span>
          <div class="room-card__title">${r.name}</div>
          <span class="room-card__link">Ko'rish ${QASRGO_UI.ICONS.arrowRight}</span>
        </div>
      </a>
    `).join('');
  }

  function initBestsellers(defaultItems) {
    const grid = document.getElementById('bestsellers-grid');
    const pills = document.querySelectorAll('#best-pills .pill');
    if (!grid) return;

    const render = async (cat) => {
      if (window.QASRGO_API && QASRGO_API.isOnline()) {
        try {
          const params = cat === 'all' ? { is_featured: 'true' } : { category: cat };
          const res = await QASRGO_API.getProducts(params);
          const list = (Array.isArray(res) ? res : (res.results || [])).map(QASRGO_API.normalizeProduct);
          const final = list.length ? list : defaultItems;
          grid.innerHTML = final.slice(0, 4).map((p) => QASRGO_UI.renderProductCard(p, { square: true })).join('');
          return;
        } catch {
          /* fallback below */
        }
      }
      const all = homeProducts.length ? homeProducts : QASRGO.getProducts();
      let list = cat === 'all' ? defaultItems : all.filter((p) => p.category === cat);
      if (list.length === 0) list = defaultItems;
      grid.innerHTML = list.slice(0, 4).map((p) => QASRGO_UI.renderProductCard(p, { square: true })).join('');
    };

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        pills.forEach((p) => p.classList.remove('is-active'));
        pill.classList.add('is-active');
        render(pill.getAttribute('data-cat'));
      });
    });

    grid.innerHTML = defaultItems.slice(0, 4).map((p) => QASRGO_UI.renderProductCard(p, { square: true })).join('');
  }

  function initNewsletter() {
    const form = document.getElementById('newsletter-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      const contact = (input?.value || '').trim();
      if (!contact) return;

      if (window.QASRGO_API) {
        try {
          await QASRGO_API.subscribe(contact, 'web_footer');
          input.value = '';
          QASRGO_UI.showToast("Rahmat! Yangi kolleksiyalar haqida birinchi bo'lib xabar beramiz.");
          return;
        } catch (err) {
          if (!err.isNetworkError) {
            QASRGO_UI.showToast(err.message);
            return;
          }
        }
      }
      input.value = '';
      QASRGO_UI.showToast("Rahmat! Yangi kolleksiyalar haqida birinchi bo'lib xabar beramiz.");
    });
  }
})();
