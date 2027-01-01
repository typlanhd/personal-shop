/* Trang khách hàng: danh mục, danh sách, chi tiết, Zalo, liên hệ, hiệu ứng. */
(() => {
  'use strict';

  const { store, catalog, cart, utils, CONFIG } = SOY;
  const { $, $$, esc, money, safeImg, toast, openModal, closeModal } = utils;

  const PAGE = 8;
  const state = { search: '', category: 'all', tag: 'all', sort: 'default', limit: PAGE };
  const motion = window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== Thay bằng đánh giá thật của khách ===== */
  const REVIEWS = [1, 2, 3].map((n) => ({
    name: `Khách hàng mẫu ${n}`,
    stars: 5,
    text: 'Vị trí dành cho đánh giá thật: sản phẩm đã mua, cảm nhận khi dùng và trải nghiệm khi được shop tư vấn.'
  }));

  const POLICIES = {
    privacy: {
      title: 'Chính sách bảo mật',
      items: [
        'Giỏ hàng và tùy chọn giao diện chỉ được lưu trên trình duyệt của bạn.',
        'Website không tự gửi thông tin trong form đi đâu; bạn là người gửi tin qua Zalo.',
        'Thông tin nhận qua Zalo chỉ dùng để tư vấn và giao hàng.',
        'Bạn có thể yêu cầu shop xóa thông tin bất cứ lúc nào.'
      ]
    },
    returns: {
      title: 'Chính sách đổi trả',
      items: [
        'Thực phẩm không nhận trả vì đổi ý sau khi đã giao.',
        'Món bị hỏng, đổ vỡ hoặc giao sai: đổi món khác hoặc hoàn tiền.',
        'Nhắn Zalo kèm ảnh hoặc video ngay trong ngày nhận hàng.',
        'Bảo quản đúng hướng dẫn trên từng sản phẩm.'
      ]
    }
  };

  const priceHtml = (p) => {
    const off = catalog.discount(p);
    return `<div class="price"><strong>${money(catalog.finalPrice(p))}</strong>
      ${off > 0 ? `<del>${money(p.price)}</del><span class="off">-${off}%</span>` : ''}</div>`;
  };
  const stockHtml = (p) => (p.stock > 0
    ? `<span class="stock stock--in">Còn hàng (${p.stock})</span>`
    : '<span class="stock stock--out">Hết hàng</span>');
  const labelsHtml = (p) => [
    p.featured && '<span class="label label--hot">Nổi bật</span>',
    p.isNew && '<span class="label label--new">Mới</span>',
    p.bestSeller && '<span class="label label--best">Bán chạy</span>'
  ].filter(Boolean).join('');

  /* ----- Danh mục ----- */
  function renderCategories() {
    const visible = store.getProducts().filter((p) => p.visible);
    const all = [{ id: 'all', name: 'Tất cả', image: 'assets/images/cookie-1.svg' }, ...catalog.CATEGORIES];
    $('#categories').innerHTML = all.map((c) => {
      const count = c.id === 'all' ? visible.length : visible.filter((p) => p.category === c.id).length;
      const active = state.category === c.id;
      return `<button type="button" class="category ${active ? 'is-active' : ''}" data-category="${c.id}" aria-pressed="${active}">
        <img src="${c.image}" alt="" loading="lazy"><span>${esc(c.name)}</span><small>${count} sản phẩm</small></button>`;
    }).join('');
  }

  /* ----- Danh sách sản phẩm ----- */
  function renderProducts() {
    const products = store.getProducts();
    const list = catalog.query(products, state);
    const grid = $('#productGrid');
    $('#resultCount').textContent = `${list.length} sản phẩm`;
    $('#loadMore').hidden = list.length <= state.limit;

    if (!list.length) {
      const nothingAtAll = !products.some((p) => p.visible);
      grid.innerHTML = `<div class="empty">
        <i class="fa-solid fa-${nothingAtAll ? 'box-open' : 'magnifying-glass'}"></i>
        <p>${nothingAtAll ? 'Shop chưa đăng sản phẩm nào.' : 'Không tìm thấy sản phẩm phù hợp.'}</p>
        ${nothingAtAll ? '' : '<button type="button" class="btn btn--ghost" data-action="reset">Xóa bộ lọc</button>'}</div>`;
      return;
    }

    grid.innerHTML = list.slice(0, state.limit).map((p) => `
      <article class="card" data-id="${p.id}">
        <button type="button" class="card__media" data-action="detail" aria-label="Xem ${esc(p.name)}">
          <img src="${esc(safeImg(p.images[0]))}" alt="${esc(p.name)}" loading="lazy" width="800" height="800">
          <span class="labels">${labelsHtml(p)}</span>
        </button>
        <div class="card__body">
          <div class="card__meta"><span>${esc(p.code)}</span>${stockHtml(p)}</div>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.shortDesc)}</p>
          ${priceHtml(p)}
          <div class="card__actions">
            <button type="button" class="btn btn--ghost btn--sm" data-action="detail">Xem chi tiết</button>
            <button type="button" class="btn btn--dark btn--sm" data-action="add" ${p.stock > 0 ? '' : 'disabled'} aria-label="Thêm vào giỏ"><i class="fa-solid fa-cart-plus"></i></button>
          </div>
          <button type="button" class="btn btn--zalo btn--sm btn--block" data-action="zalo"><i class="fa-solid fa-comment-dots"></i> Tư vấn qua Zalo</button>
        </div>
      </article>`).join('');
  }

  function applyFilter(changes) {
    Object.assign(state, changes, { limit: PAGE });
    renderCategories();
    renderProducts();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }

  function resetFilters() {
    $('#searchInput').value = '';
    $('#sortSelect').value = 'default';
    setTag('all');
    applyFilter({ search: '', category: 'all', sort: 'default' });
  }

  function setTag(tag) {
    state.tag = tag;
    $$('#tagChips .chip').forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.tag === tag);
      chip.setAttribute('aria-pressed', chip.dataset.tag === tag);
    });
  }

  /* ----- Chi tiết ----- */
  function showDetail(id) {
    const p = store.getProduct(id);
    if (!p || !p.visible) return toast('Sản phẩm không còn hiển thị.', 'error');
    const images = p.images.length ? p.images : [utils.PLACEHOLDER];
    const lines = (text) => String(text || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const specs = lines(p.specs).map((line) => {
      const [key, ...rest] = line.split(':');
      return rest.length ? `<tr><th>${esc(key)}</th><td>${esc(rest.join(':').trim())}</td></tr>` : `<tr><td colspan="2">${esc(line)}</td></tr>`;
    }).join('');
    const block = (title, body, open = false) => (body ? `<details ${open ? 'open' : ''}><summary>${title}</summary>${body}</details>` : '');

    $('#productDetail').innerHTML = `
      <div class="detail" data-id="${p.id}">
        <div class="gallery">
          <img id="mainImage" src="${esc(safeImg(images[0]))}" alt="${esc(p.name)}">
          <div class="thumbs">${images.map((src, i) => `<button type="button" class="thumb ${i ? '' : 'is-active'}" data-src="${esc(safeImg(src))}" aria-label="Ảnh ${i + 1}"><img src="${esc(safeImg(src))}" alt=""></button>`).join('')}</div>
        </div>
        <div class="detail__info">
          <div class="labels labels--static">${labelsHtml(p)}</div>
          <h2>${esc(p.name)}</h2>
          <div class="card__meta"><span>Mã: ${esc(p.code)} · ${esc(catalog.categoryName(p.category))}</span>${stockHtml(p)}</div>
          ${priceHtml(p)}
          <div class="detail__actions">
            <button type="button" class="btn btn--primary" data-action="add" ${p.stock > 0 ? '' : 'disabled'}><i class="fa-solid fa-cart-plus"></i> Thêm vào giỏ</button>
            <button type="button" class="btn btn--zalo" data-action="zalo"><i class="fa-solid fa-comment-dots"></i> Tư vấn qua Zalo</button>
          </div>
          ${block('Mô tả chi tiết', p.description && `<p>${esc(p.description)}</p>`, true)}
          ${block('Đặc điểm nổi bật', lines(p.features).length && `<ul>${lines(p.features).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`, true)}
          ${block('Thành phần & thông tin', specs && `<table>${specs}</table>`)}
          ${block('Chính sách đổi trả', p.warranty && `<p>${esc(p.warranty)}</p>`)}
          ${block('Bảo quản & cách dùng', p.usage && `<p>${esc(p.usage)}</p>`)}
        </div>
      </div>`;
    openModal($('#productModal'));
    $('#productModal').scrollTop = 0;
  }

  /* ----- Zalo ----- */
  function showMessage(text) {
    $('#messageText').value = text;
    openModal($('#messageModal'));
  }

  function askAbout(id) {
    const p = store.getProduct(id);
    if (!p) return;
    showMessage(`Chào SOY, mình cần tư vấn sản phẩm:\n- Tên: ${p.name}\n- Mã: ${p.code}\n- Giá bán: ${money(catalog.finalPrice(p))}\n- Nhu cầu: ${p.stock > 0 ? 'Tư vấn và đặt mua' : 'Hỏi khi nào có hàng lại'}`);
  }

  function productAction(e) {
    const button = e.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'reset') return resetFilters();
    const id = Number(button.closest('[data-id]').dataset.id);
    if (action === 'detail') showDetail(id);
    if (action === 'add') cart.add(id);
    if (action === 'zalo') askAbout(id);
  }

  /* ----- Form liên hệ ----- */
  function submitContact(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    const errors = {
      name: data.name.length < 2 ? 'Nhập họ tên (ít nhất 2 ký tự).' : '',
      phone: /^(0|\+84)\d{9}$/.test(data.phone.replace(/[\s.-]/g, '')) ? '' : 'Số điện thoại Việt Nam gồm 10 số, bắt đầu bằng 0.',
      email: data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ? 'Email chưa đúng định dạng.' : '',
      message: data.message.length < 5 ? 'Nội dung cần ít nhất 5 ký tự.' : ''
    };
    Object.entries(errors).forEach(([field, message]) => {
      $(`[data-error="${field}"]`, form).textContent = message;
      form.elements[field].setAttribute('aria-invalid', Boolean(message));
    });
    const firstBad = Object.keys(errors).find((k) => errors[k]);
    if (firstBad) {
      form.elements[firstBad].focus();
      return toast('Vui lòng kiểm tra lại thông tin.', 'error');
    }
    showMessage(`Chào SOY, mình là ${data.name}.\nSĐT: ${data.phone}${data.email ? `\nEmail: ${data.email}` : ''}\nNội dung: ${data.message}`);
  }

  async function copyMessage(thenOpen) {
    const text = $('#messageText').value;
    // Mở tab ngay trong sự kiện bấm để không bị chặn popup.
    const copying = utils.copyText(text);
    if (thenOpen) utils.openZalo();
    const ok = await copying;
    toast(ok ? 'Đã sao chép. Dán vào khung chat Zalo nhé.' : 'Không sao chép được, hãy bôi đen và sao chép tay.', ok ? 'success' : 'error');
  }

  /* ----- Giao diện chung ----- */
  function bindLayout() {
    const nav = $('#nav');
    const menuBtn = $('#menuBtn');
    const setMenu = (open) => {
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open);
      menuBtn.innerHTML = `<i class="fa-solid fa-${open ? 'xmark' : 'bars'}"></i>`;
    };
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

    const onScroll = () => {
      $('#header').classList.toggle('is-scrolled', scrollY > 10);
      $('#toTop').classList.toggle('is-visible', scrollY > 600);
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    $('#toTop').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

    $('#searchBtn').addEventListener('click', () => {
      $('#san-pham').scrollIntoView({ behavior: 'smooth' });
      $('#searchInput').focus({ preventScroll: true });
    });

    $('#year').textContent = new Date().getFullYear();
    if (CONFIG.address) $('#addressSlot').textContent = CONFIG.address;
    if (/^https:\/\//.test(CONFIG.facebook)) {
      $('#fbSlot').innerHTML = `<a href="${esc(CONFIG.facebook)}" target="_blank" rel="noopener">Facebook của SOY</a>`;
    }
    $$('[data-policy]').forEach((button) => button.addEventListener('click', () => {
      const policy = POLICIES[button.dataset.policy];
      $('#policyTitle').textContent = policy.title;
      $('#policyBody').innerHTML = `<ul>${policy.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
      openModal($('#policyModal'));
    }));
  }

  function renderReviews() {
    $('#reviews').innerHTML = REVIEWS.map((r, i) => `
      <figure class="review">
        <div class="stars" aria-label="${r.stars} trên 5 sao">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</div>
        <blockquote>${esc(r.text)}</blockquote>
        <figcaption><span class="avatar avatar--${i + 1}">${i + 1}</span>${esc(r.name)}</figcaption>
      </figure>`).join('');
  }

  function animate() {
    if (!motion) return;
    gsap.from('.hero h1 span', { y: 50, opacity: 0, stagger: 0.12, duration: 0.8, ease: 'power3.out', delay: 0.2 });
    gsap.from('.hero p, .hero__actions', { y: 24, opacity: 0, stagger: 0.12, delay: 0.6 });
    gsap.from('.hero__art', { scale: 0.85, opacity: 0, duration: 1.1, ease: 'back.out(1.4)', delay: 0.2 });
    gsap.to('.hero__art img', { y: -14, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    if (window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      $$('.reveal').forEach((el) => gsap.from(el, {
        y: 40, opacity: 0, duration: 0.7, scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }));
    }
  }

  function init() {
    utils.initTheme();
    utils.bindDialogs();
    bindLayout();
    renderCategories();
    renderProducts();
    renderReviews();
    cart.bind();

    $('#categories').addEventListener('click', (e) => {
      const button = e.target.closest('[data-category]');
      if (!button) return;
      applyFilter({ category: button.dataset.category });
      $('#san-pham').scrollIntoView({ behavior: 'smooth' });
    });
    $('#searchInput').addEventListener('input', (e) => applyFilter({ search: e.target.value }));
    $('#sortSelect').addEventListener('change', (e) => applyFilter({ sort: e.target.value }));
    $('#tagChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-tag]');
      if (chip) { setTag(chip.dataset.tag); applyFilter({}); }
    });
    $('#loadMore').addEventListener('click', () => { state.limit += PAGE; renderProducts(); });
    $('#productGrid').addEventListener('click', productAction);
    $('#productDetail').addEventListener('click', (e) => {
      const thumb = e.target.closest('.thumb');
      if (thumb) {
        const main = $('#mainImage');
        delete main.dataset.fallback;
        main.src = thumb.dataset.src;
        $$('.thumb').forEach((t) => t.classList.toggle('is-active', t === thumb));
      } else {
        productAction(e);
      }
    });
    $('#cartBtn').addEventListener('click', () => openModal($('#cartDrawer')));
    $('#checkoutBtn').addEventListener('click', () => showMessage(cart.orderText()));
    $$('[data-contact]').forEach((b) => b.addEventListener('click', () => showMessage('Chào SOY, mình cần được tư vấn.')));
    $('#copyOnly').addEventListener('click', () => copyMessage(false));
    $('#copyAndOpen').addEventListener('click', () => copyMessage(true));
    $('#contactForm').addEventListener('submit', submitContact);

    /* Cập nhật ngay khi Admin sửa dữ liệu ở tab khác. */
    addEventListener('storage', (e) => {
      if (e.key !== store.KEYS.data && e.key !== store.KEYS.cart) return;
      renderCategories();
      renderProducts();
      cart.render();
      closeModal($('#productModal'));
    });

    $('#loader').classList.add('is-done');
    animate();
  }

  init();
})();
