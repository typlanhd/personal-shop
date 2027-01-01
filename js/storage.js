/* Lớp dữ liệu: đọc/ghi LocalStorage, thêm sửa xóa sản phẩm, xác thực Admin (demo). */
(() => {
  'use strict';

  const KEYS = { data: 'soy_food_data_v1', cart: 'soy_food_cart_v1', auth: 'soy_admin_v1', session: 'soy_session' };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      throw new Error('Không lưu được: bộ nhớ trình duyệt đã đầy hoặc bị chặn. Hãy dùng ảnh nhỏ hơn.');
    }
  }

  /* ----- Sản phẩm ----- */
  const isProduct = (p) => p && Number.isFinite(p.id) && typeof p.name === 'string'
    && typeof p.code === 'string' && p.price > 0 && Array.isArray(p.images);

  function initialData() {
    const published = window.SOY_PUBLISHED;
    if (published && Array.isArray(published.products)) {
      return { version: published.version, products: published.products.filter(isProduct) };
    }
    return { version: 0, products: structuredClone(SOY.catalog.SEED) };
  }

  function load() {
    const local = read(KEYS.data, null);
    const published = window.SOY_PUBLISHED;
    const outdated = published && local && published.version > local.version;
    if (local && Array.isArray(local.products) && !outdated) {
      return { version: local.version, products: local.products.filter(isProduct) };
    }
    return initialData();
  }

  const getProducts = () => load().products;
  const getProduct = (id) => getProducts().find((p) => p.id === Number(id));

  function saveProducts(products) {
    write(KEYS.data, { version: load().version, products });
  }

  function upsertProduct(input) {
    const products = getProducts();
    if (products.some((p) => p.id !== input.id && p.code.toLowerCase() === input.code.toLowerCase())) {
      throw new Error(`Mã sản phẩm "${input.code}" đã tồn tại.`);
    }
    const index = products.findIndex((p) => p.id === input.id);
    if (index >= 0) {
      products[index] = { ...products[index], ...input };
    } else {
      const id = products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
      products.push({ ...input, id, createdAt: new Date().toISOString() });
    }
    saveProducts(products);
  }

  const removeProduct = (id) => saveProducts(getProducts().filter((p) => p.id !== Number(id)));

  function resetProducts() {
    localStorage.removeItem(KEYS.data);
  }

  function importProducts(list) {
    if (!Array.isArray(list) || !list.every(isProduct)) throw new Error('File không đúng định dạng dữ liệu SOY.');
    saveProducts(list);
  }

  /* Tạo nội dung file published-data.js. */
  function publishFile() {
    const data = { version: Date.now(), products: getProducts() };
    write(KEYS.data, data);
    return `window.SOY_PUBLISHED = ${JSON.stringify(data, null, 2)};\n`;
  }

  /* ----- Xác thực Admin -----
     Mật khẩu KHÔNG được lưu; chỉ lưu chuỗi băm PBKDF2 có muối.
     Đây chỉ là lớp khóa demo phía trình duyệt, không thay thế xác thực máy chủ. */
  const toHex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

  async function derive(password, salt) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error('Trình duyệt chặn mã hóa. Hãy mở web bằng https hoặc localhost.');
    }
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, key, 256
    );
    return toHex(bits);
  }

  const auth = {
    hasAccount: () => Boolean(read(KEYS.auth, null)),
    async register(username, password) {
      const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      write(KEYS.auth, { username, salt, hash: await derive(password, salt) });
      sessionStorage.setItem(KEYS.session, username);
    },
    async login(username, password) {
      const account = read(KEYS.auth, null);
      if (!account || username !== account.username) return false;
      if (await derive(password, account.salt) !== account.hash) return false;
      sessionStorage.setItem(KEYS.session, username);
      return true;
    },
    logout: () => sessionStorage.removeItem(KEYS.session),
    currentUser() {
      const account = read(KEYS.auth, null);
      const user = sessionStorage.getItem(KEYS.session);
      return account && user === account.username ? user : null;
    }
  };

  SOY.store = {
    KEYS, read, write, getProducts, getProduct, upsertProduct, removeProduct,
    resetProducts, importProducts, publishFile, auth
  };
})();
