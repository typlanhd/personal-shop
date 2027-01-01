/* Trang quản trị: đăng nhập, thống kê, thêm / sửa / xóa sản phẩm, xuất bản. */
(() => {
  'use strict';

  const { store, catalog, utils } = SOY;
  const { $, $$, esc, money, safeImg, toast, openModal, closeModal, confirmBox } = utils;
  const MAX_IMAGES = 5;

  let editingId = null;
  let images = [];
  let snapshot = '';

  const form = $('#productForm');
  const field = (name) => form.elements.namedItem(name);

  /* ===== Đăng nhập ===== */
  function showView() {
    const user = store.auth.currentUser();
    $('#loginView').hidden = Boolean(user);
    $('#adminView').hidden = !user;
    if (user) {
      $('#adminUser').textContent = `Xin chào, ${user}`;
      render();
      return;
    }
    const first = !store.auth.hasAccount();
    $('#loginTitle').textContent = first ? 'Tạo tài khoản quản trị' : 'Đăng nhập quản trị';
    $('#loginHint').textContent = first
      ? 'Lần đầu trên trình duyệt này: đặt tài khoản và mật khẩu (ít nhất 8 ký tự).'
      : 'Chỉ tài khoản quản trị mới vào được.';
    $('#loginButton').textContent = first ? 'Tạo tài khoản' : 'Đăng nhập';
    $('#confirmField').hidden = !first;
  }

  async function submitLogin(e) {
    e.preventDefault();
    const loginForm = e.currentTarget;
    const username = loginForm.elements.namedItem('username').value.trim();
    const password = loginForm.elements.namedItem('password').value;
    const button = $('#loginButton');
    button.disabled = true;
    try {
      if (!store.auth.hasAccount()) {
        if (username.length < 3) throw new Error('Tài khoản cần ít nhất 3 ký tự.');
        if (password.length < 8) throw new Error('Mật khẩu cần ít nhất 8 ký tự.');
        if (password !== loginForm.elements.namedItem('confirm').value) throw new Error('Hai mật khẩu không khớp.');
        await store.auth.register(username, password);
        toast('Đã tạo tài khoản quản trị.');
      } else {
        if (!(await store.auth.login(username, password))) throw new Error('Sai tài khoản hoặc mật khẩu.');
        toast('Đăng nhập thành công.');
      }
      loginForm.reset();
      showView();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  }

  /* Chặn thao tác nếu phiên đã đăng xuất. */
  function guard() {
    if (store.auth.currentUser()) return true;
    closeModal($('#formModal'));
    showView();
    toast('Vui lòng đăng nhập lại.', 'error');
    return false;
  }

  /* ===== Dashboard và bảng ===== */
  function render() {
    const products = store.getProducts();
    const stats = [
      ['Tổng sản phẩm', products.length],
      ['Đang hiển thị', products.filter((p) => p.visible).length],
      ['Hết hàng', products.filter((p) => p.stock <= 0).length],
      ['Nổi bật', products.filter((p) => p.featured).length]
    ];
    $('#stats').innerHTML = stats.map(([label, value]) => `<div class="stat"><strong>${value}</strong><span>${label}</span></div>`).join('');

    const counts = catalog.CATEGORIES.map((c) => ({ name: c.name, n: products.filter((p) => p.category === c.id).length }));
    const max = Math.max(1, ...counts.map((c) => c.n));
    $('#chart').innerHTML = counts.map((c) => `
      <div class="bar"><span>${esc(c.name)}</span>
        <div class="bar__track"><div class="bar__fill" style="width:${(c.n / max) * 100}%"></div></div>
        <strong>${c.n}</strong></div>`).join('');

    renderRows(products);
  }

  function renderRows(products = store.getProducts()) {
    const key = $('#adminSearch').value.trim().toLowerCase();
    const list = products.filter((p) => `${p.name} ${p.code}`.toLowerCase().includes(key)).sort((a, b) => b.id - a.id);
    $('#rows').innerHTML = list.length ? list.map((p) => `
      <tr data-id="${p.id}">
        <td>${p.id}</td>
        <td><img src="${esc(safeImg(p.images[0]))}" alt=""></td>
        <td>${esc(p.name)}</td>
        <td>${esc(p.code)}</td>
        <td>${esc(catalog.categoryName(p.category))}</td>
        <td>${money(catalog.finalPrice(p))}</td>
        <td><span class="stock stock--${p.stock > 0 ? 'in' : 'out'}">${p.stock > 0 ? p.stock : 'Hết hàng'}</span></td>
        <td>${p.visible ? 'Đang hiển thị' : 'Đang ẩn'}</td>
        <td>${new Date(p.createdAt).toLocaleDateString('vi-VN')}</td>
        <td class="actions">
          <button type="button" class="icon-btn" data-row="edit" aria-label="Sửa ${esc(p.name)}"><i class="fa-solid fa-pen"></i></button>
          <button type="button" class="icon-btn" data-row="delete" aria-label="Xóa ${esc(p.name)}"><i class="fa-solid fa-trash-can"></i></button>
        </td>
      </tr>`).join('')
      : `<tr><td colspan="10"><div class="empty"><i class="fa-solid fa-box-open"></i><p>${products.length ? 'Không tìm thấy sản phẩm.' : 'Chưa có sản phẩm. Bấm "Thêm sản phẩm" để bắt đầu.'}</p></div></td></tr>`;
  }

  /* ===== Form sản phẩm ===== */
  const formSnapshot = () => JSON.stringify([[...new FormData(form)], images]);

  function renderImages() {
    $('#imageList').innerHTML = images.map((src, i) => `
      <div class="image-item"><img src="${esc(safeImg(src))}" alt="Ảnh ${i + 1}">
        <button type="button" data-remove="${i}" aria-label="Bỏ ảnh ${i + 1}">×</button></div>`).join('');
  }

  function openForm(product) {
    editingId = product ? product.id : null;
    images = product ? [...product.images] : [];
    form.reset();
    const p = product || { visible: true, stock: 1, category: catalog.CATEGORIES[0].id };
    ['name', 'code', 'category', 'stock', 'price', 'salePrice', 'shortDesc', 'description', 'specs', 'features', 'warranty', 'usage']
      .forEach((name) => { field(name).value = name === 'salePrice' ? (p.salePrice || '') : (p[name] ?? ''); });
    ['featured', 'isNew', 'bestSeller', 'visible'].forEach((name) => { field(name).checked = Boolean(p[name]); });
    $('#formTitle').textContent = product ? `Sửa: ${product.name}` : 'Thêm sản phẩm';
    $('#formError').textContent = '';
    renderImages();
    snapshot = formSnapshot();
    openModal($('#formModal'));
    $('#formModal').scrollTop = 0;
  }

  async function requestClose() {
    if (formSnapshot() !== snapshot
      && !(await confirmBox('Bỏ thay đổi?', 'Dữ liệu vừa nhập chưa được lưu.', 'Bỏ thay đổi'))) return;
    closeModal($('#formModal'));
  }

  function readForm() {
    const text = (name) => field(name).value.trim();
    const product = {
      name: text('name'), code: text('code'), category: text('category'),
      price: Number(text('price')), salePrice: Number(text('salePrice') || 0),
      stock: text('stock') === '' ? NaN : Number(text('stock')),
      shortDesc: text('shortDesc'), description: text('description'), specs: text('specs'),
      features: text('features'), warranty: text('warranty'), usage: text('usage'),
      featured: field('featured').checked, isNew: field('isNew').checked,
      bestSeller: field('bestSeller').checked, visible: field('visible').checked,
      images: [...images]
    };
    if (editingId !== null) product.id = editingId;

    let error = '';
    if (product.name.length < 2) error = 'Nhập tên sản phẩm.';
    else if (!/^[A-Za-z0-9_-]{2,30}$/.test(product.code)) error = 'Mã sản phẩm gồm 2-30 ký tự: chữ không dấu, số, gạch ngang.';
    else if (!Number.isInteger(product.stock) || product.stock < 0) error = 'Tồn kho phải là số nguyên từ 0.';
    else if (!(product.price >= 1000)) error = 'Giá gốc phải từ 1.000₫.';
    else if (product.salePrice < 0 || product.salePrice >= product.price) error = 'Giá khuyến mãi phải nhỏ hơn giá gốc.';
    else if (!product.images.length) error = 'Thêm ít nhất một hình ảnh.';
    else if (!product.shortDesc) error = 'Nhập mô tả ngắn.';

    $('#formError').textContent = error;
    if (error) {
      toast(error, 'error');
      return null;
    }
    return product;
  }

  function submitProduct(e) {
    e.preventDefault();
    if (!guard()) return;
    const product = readForm();
    if (!product) return;
    try {
      store.upsertProduct(product);
      closeModal($('#formModal'));
      render();
      toast(editingId === null ? 'Đã thêm sản phẩm.' : 'Đã lưu thay đổi.');
    } catch (error) {
      $('#formError').textContent = error.message;
      toast(error.message, 'error');
    }
  }

  function showPreview() {
    const p = readForm();
    if (!p) return;
    const off = catalog.discount(p);
    $('#preview').innerHTML = `
      <img class="preview-img" src="${esc(safeImg(p.images[0]))}" alt="${esc(p.name)}">
      <div class="card__meta"><span>${esc(p.code)} · ${esc(catalog.categoryName(p.category))}</span>
        <span class="stock stock--${p.stock > 0 ? 'in' : 'out'}">${p.stock > 0 ? `Còn hàng (${p.stock})` : 'Hết hàng'}</span></div>
      <h3>${esc(p.name)}</h3>
      <div class="price"><strong>${money(catalog.finalPrice(p))}</strong>${off ? `<del>${money(p.price)}</del><span class="off">-${off}%</span>` : ''}</div>
      <p>${esc(p.shortDesc)}</p>
      <p class="muted">${esc(p.description)}</p>
      ${p.visible ? '' : '<p class="form-error">Sản phẩm này đang được đặt là ẩn.</p>'}`;
    openModal($('#previewModal'));
  }

  /* ===== Ảnh: thu nhỏ trước khi lưu để tiết kiệm LocalStorage ===== */
  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`Không đọc được ảnh "${file.name}".`));
      };
      img.src = url;
    });
  }

  async function uploadImages(e) {
    const files = [...e.target.files];
    e.target.value = '';
    for (const file of files) {
      if (images.length >= MAX_IMAGES) { toast(`Tối đa ${MAX_IMAGES} ảnh.`, 'error'); break; }
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { toast('Chỉ nhận ảnh PNG, JPG, WEBP, GIF.', 'error'); continue; }
      try { images.push(await compress(file)); } catch (error) { toast(error.message, 'error'); }
    }
    renderImages();
  }

  function addImageUrl() {
    const url = $('#imageUrl').value.trim();
    if (!/^(https:\/\/|assets\/)\S+$/.test(url)) return toast('Link ảnh phải bắt đầu bằng https://', 'error');
    if (images.length >= MAX_IMAGES) return toast(`Tối đa ${MAX_IMAGES} ảnh.`, 'error');
    images.push(url);
    $('#imageUrl').value = '';
    renderImages();
  }

  /* ===== Dữ liệu ===== */
  function download(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importData(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || !guard()) return;
    if (!(await confirmBox('Khôi phục dữ liệu?', 'Danh sách sản phẩm hiện tại sẽ bị thay thế.', 'Khôi phục'))) return;
    try {
      store.importProducts(JSON.parse(await file.text()));
      render();
      toast('Đã khôi phục dữ liệu.');
    } catch (error) {
      toast(error instanceof SyntaxError ? 'File JSON bị lỗi.' : error.message, 'error');
    }
  }

  function init() {
    utils.initTheme();
    utils.bindDialogs();
    $('#loginForm').addEventListener('submit', submitLogin);
    $$('[data-toggle-password]').forEach((button) => button.addEventListener('click', () => {
      const inputs = [$('#loginForm').elements.namedItem('password'), $('#loginForm').elements.namedItem('confirm')];
      const show = inputs[0].type === 'password';
      inputs.forEach((input) => { input.type = show ? 'text' : 'password'; });
      button.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      button.innerHTML = `<i class="fa-solid fa-${show ? 'eye-slash' : 'eye'}"></i>`;
    }));
    $('#logoutBtn').addEventListener('click', () => {
      store.auth.logout();
      showView();
      toast('Đã đăng xuất.', 'info');
    });

    field('category').innerHTML = catalog.CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
    $('#addBtn').addEventListener('click', () => { if (guard()) openForm(null); });
    $('#adminSearch').addEventListener('input', () => renderRows());
    $('#rows').addEventListener('click', async (e) => {
      const button = e.target.closest('[data-row]');
      if (!button || !guard()) return;
      const product = store.getProduct(button.closest('tr').dataset.id);
      if (!product) return render();
      if (button.dataset.row === 'edit') return openForm(product);
      if (await confirmBox('Xóa sản phẩm?', `"${product.name}" sẽ bị xóa vĩnh viễn.`, 'Xóa')) {
        try {
          store.removeProduct(product.id);
          render();
          toast('Đã xóa sản phẩm.');
        } catch (error) {
          toast(error.message, 'error');
        }
      }
    });

    form.addEventListener('submit', submitProduct);
    $('#previewBtn').addEventListener('click', showPreview);
    $('#cancelBtn').addEventListener('click', requestClose);
    $('#formClose').addEventListener('click', requestClose);
    $('#formModal').addEventListener('cancel', (e) => { e.preventDefault(); requestClose(); });
    // Bấm ra nền không đóng form để tránh mất dữ liệu đang nhập.
    $('#formModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.stopImmediatePropagation(); }, true);
    $('#imageFile').addEventListener('change', uploadImages);
    $('#imageUrlBtn').addEventListener('click', addImageUrl);
    $('#imageUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addImageUrl(); } });
    $('#imageList').addEventListener('click', (e) => {
      const button = e.target.closest('[data-remove]');
      if (button) { images.splice(Number(button.dataset.remove), 1); renderImages(); }
    });

    $('#publishBtn').addEventListener('click', () => {
      if (!guard()) return;
      try {
        download('published-data.js', store.publishFile(), 'text/javascript');
        toast('Đã tải published-data.js. Chép đè vào thư mục js/.');
      } catch (error) {
        toast(error.message, 'error');
      }
    });
    $('#exportBtn').addEventListener('click', () => {
      if (!guard()) return;
      download('soy-products-backup.json', JSON.stringify(store.getProducts(), null, 2), 'application/json');
      toast('Đã tải file sao lưu.');
    });
    $('#importFile').addEventListener('change', importData);
    $('#resetBtn').addEventListener('click', async () => {
      if (!guard()) return;
      if (await confirmBox('Đặt lại dữ liệu?', 'Mọi thay đổi trên trình duyệt này sẽ mất. Nên sao lưu trước.', 'Đặt lại')) {
        store.resetProducts();
        render();
        toast('Đã đặt lại dữ liệu.', 'info');
      }
    });

    addEventListener('storage', () => { if (store.auth.currentUser()) render(); });
    showView();
  }

  init();
})();
