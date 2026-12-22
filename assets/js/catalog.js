/* ==========================================================================
   QASRGO — Catalog Page (Connected to GET /api/catalog/products/ & categories/)
   ========================================================================== */

(function () {
  let categories = [
    { slug: 'all', name: 'Barcha mebellar' },
    { slug: 'divanlar', name: 'Divanlar' },
    { slug: 'kreslolar', name: 'Kreslolar' },
    { slug: 'stollar', name: 'Stol va stullar' }
  ];

  let state = {
    cat: 'all',
    room: '',
    query: '',
    maxPrice: 25000000,
    materials: [],
    color: '',
    seating: '',
    sort: 'new',
    page: 1
  };

  let backendMode = false;

  document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('cat')) state.cat = params.get('cat');
    if (params.get('room')) state.room = params.get('room');

    if (window.QASRGO_API) {
      try {
        const apiCats = await QASRGO_API.getCategories();
        if (Array.isArray(apiCats) && apiCats.length) {
          categories = [{ slug: 'all', name: 'Barcha mebellar' }, ...apiCats.map((c) => ({ slug: c.slug, name: c.name_uz }))];
          backendMode = true;
        }
      } catch {
        backendMode = false;
      }
    }

    renderTabs();
    renderSwatches();
    bindEvents();
    applyFilters();
  });

  function renderTabs() {
    const wrap = document.getElementById('catalog-tabs');
    if (!wrap) return;
    wrap.innerHTML = categories.map((c) => `
      <button type="button" class="pill ${state.cat === c.slug ? 'is-active' : ''}" data-cat-tab="${c.slug}">
        ${c.name}
      </button>
    `).join('');
  }

  function renderSwatches() {
    const wrap = document.getElementById('filter-swatches');
    if (!wrap) return;
    wrap.innerHTML = QASRGO.SWATCHES.map((s) => `
      <button type="button" class="swatch ${state.color === s.name ? 'is-active' : ''}" data-swatch="${s.name}" data-swatch-id="${s.id}" title="${s.name}" aria-label="${s.name}">
        <span class="swatch__inner" style="background:${s.hex};"></span>
      </button>
    `).join('');
  }

  function bindEvents() {
    document.getElementById('catalog-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat-tab]');
      if (!btn) return;
      state.cat = btn.getAttribute('data-cat-tab');
      state.room = '';
      state.page = 1;
      document.querySelectorAll('[data-cat-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
      applyFilters();
    });

    let qTimer = null;
    const searchInput = document.getElementById('catalog-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(qTimer);
        qTimer = setTimeout(() => {
          state.query = searchInput.value.trim();
          state.page = 1;
          applyFilters();
        }, 220);
      });
    }

    const priceInput = document.getElementById('price-max-slider');
    const priceLabel = document.getElementById('price-max-label');
    if (priceInput) {
      priceInput.addEventListener('input', () => {
        state.maxPrice = Number(priceInput.value);
        if (priceLabel) priceLabel.textContent = QASRGO.formatSum(state.maxPrice);
        state.page = 1;
        applyFilters();
      });
    }

    document.querySelectorAll('[data-mat]').forEach((chk) => {
      chk.addEventListener('change', () => {
        state.materials = Array.from(document.querySelectorAll('[data-mat]:checked')).map((c) => c.getAttribute('data-mat'));
        state.page = 1;
        applyFilters();
      });
    });

    document.getElementById('filter-swatches')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-swatch]');
      if (!btn) return;
      const val = btn.getAttribute('data-swatch');
      state.color = state.color === val ? '' : val;
      document.querySelectorAll('[data-swatch]').forEach((s) => s.classList.toggle('is-active', s.getAttribute('data-swatch') === state.color));
      state.page = 1;
      applyFilters();
    });

    document.querySelectorAll('[data-seat]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = chip.getAttribute('data-seat');
        state.seating = state.seating === val ? '' : val;
        document.querySelectorAll('[data-seat]').forEach((c) => c.classList.toggle('is-active', c.getAttribute('data-seat') === state.seating));
        state.page = 1;
        applyFilters();
      });
    });

    document.getElementById('catalog-sort')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      applyFilters();
    });

    document.getElementById('filter-clear-btn')?.addEventListener('click', () => {
      state = { cat: 'all', room: '', query: '', maxPrice: 25000000, materials: [], color: '', seating: '', sort: 'new', page: 1 };
      if (searchInput) searchInput.value = '';
      if (priceInput) priceInput.value = 25000000;
      if (priceLabel) priceLabel.textContent = QASRGO.formatSum(25000000);
      document.querySelectorAll('[data-mat]').forEach((c) => { c.checked = false; });
      document.querySelectorAll('[data-swatch]').forEach((s) => s.classList.remove('is-active'));
      document.querySelectorAll('[data-seat]').forEach((c) => c.classList.remove('is-active'));
      document.querySelectorAll('[data-cat-tab]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-cat-tab') === 'all'));
      applyFilters();
    });

    document.querySelector('.pagination')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.page-btn');
      if (!btn) return;
      if (!btn.textContent.includes('Keyingi')) {
        document.querySelectorAll('.pagination .page-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      }
      window.scrollTo({ top: 220, behavior: 'smooth' });
    });
  }

  async function applyFilters() {
    const grid = document.getElementById('catalog-grid');
    if (!grid) return;

    const activeCatObj = categories.find((c) => c.slug === state.cat);
    const catName = state.room ? `Xona: ${state.room}` : (activeCatObj ? activeCatObj.name : 'Barcha mebellar');
    setText('cat-crumb-name', catName);
    setText('cat-hero-title', catName);

    let list = null;

    if (window.QASRGO_API && backendMode) {
      try {
        const orderingMap = {
          new: '-created_at',
          'price-asc': 'base_price',
          'price-desc': '-base_price',
          popular: 'name'
        };
        const params = {
          category: state.cat !== 'all' ? state.cat : '',
          room: state.room || '',
          search: state.query || '',
          material: state.materials[0] || '',
          color: state.color || '',
          max_price: state.maxPrice < 25000000 ? state.maxPrice : '',
          ordering: orderingMap[state.sort] || '-created_at'
        };
        const res = await QASRGO_API.getProducts(params);
        list = (Array.isArray(res) ? res : (res.results || [])).map(QASRGO_API.normalizeProduct);
      } catch {
        list = null;
      }
    }

    if (list === null) {
      list = QASRGO.getProducts();
      if (state.cat !== 'all') list = list.filter((p) => p.category === state.cat);
      if (state.query) {
        const q = state.query.toLowerCase();
        list = list.filter((p) =>
          p.name.toLowerCase().includes(q) ||
          p.spec.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q)
        );
      }
      list = list.filter((p) => p.price <= state.maxPrice);
      if (state.materials.length > 0) list = list.filter((p) => state.materials.includes(p.material));
      if (state.color) {
        const sw = QASRGO.SWATCHES.find((s) => s.name === state.color);
        if (sw) list = list.filter((p) => (p.colors || []).includes(sw.id));
      }
      if (state.seating) list = list.filter((p) => p.seating === state.seating);
      if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
      else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
      else if (state.sort === 'popular') list.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
      else list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    }

    setText('cat-hero-sub', `${list.length} ta mahsulot · yumshoq, mustahkam va bejirim`);
    setText('catalog-result-count', `${list.length} ta mahsulot topildi`);

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <h2>Mahsulot topilmadi</h2>
          <p>Filtr shartlarini o'zgartiring yoki barcha mebellarni ko'ring.</p>
          <button type="button" class="btn btn--dark" onclick="document.getElementById('filter-clear-btn').click()">Filtrlarni tozalash</button>
        </div>
      `;
      return;
    }

    grid.innerHTML = list.map((p) => QASRGO_UI.renderProductCard(p, { inlineAdd: true })).join('');
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
})();
