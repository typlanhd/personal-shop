/* Giỏ hàng: lưu LocalStorage, luôn đối chiếu với giá và tồn kho mới nhất. */
(() => {
  'use strict';

  const { store, catalog, utils } = SOY;
  const { $, esc, money, safeImg, toast } = utils;

  /* Trả về các dòng hợp lệ: bỏ sản phẩm đã xóa/ẩn/hết hàng, giới hạn theo tồn kho. */
  function items() {
    const saved = store.read(store.KEYS.cart, []);
    const products = store.getProducts();
    return (Array.isArray(saved) ? saved : []).flatMap((row) => {
      const product = products.find((p) => p.id === row.id && p.visible && p.stock > 0);
      if (!product) return [];
      return [{ product, qty: Math.max(1, Math.min(Number(row.qty) || 1, product.stock)) }];
    });
  }

  function save(list) {
    try {
      store.write(store.KEYS.cart, list.map((i) => ({ id: i.product.id, qty: i.qty })));
    } catch (error) {
      toast(error.message, 'error');
    }
    render();
  }

  function add(id, qty = 1) {
    const product = store.getProduct(id);
    if (!product || product.stock <= 0) return toast('Sản phẩm đã hết hàng.', 'error');
    const list = items();
    const row = list.find((i) => i.product.id === product.id);
    const current = row ? row.qty : 0;
    if (current >= product.stock) return toast(`Chỉ còn ${product.stock} sản phẩm trong kho.`, 'error');
    const next = Math.min(current + qty, product.stock);
    if (row) row.qty = next; else list.push({ product, qty: next });
    save(list);
    toast(`Đã thêm "${product.name}" vào giỏ.`);
  }

  function setQty(id, qty) {
    const list = items();
    const row = list.find((i) => i.product.id === id);
    if (!row) return;
    if (qty > row.product.stock) toast(`Chỉ còn ${row.product.stock} sản phẩm.`, 'error');
    row.qty = Math.max(1, Math.min(qty, row.product.stock));
    save(list);
  }

  function remove(id) {
    save(items().filter((i) => i.product.id !== id));
    toast('Đã xóa sản phẩm khỏi giỏ.', 'info');
  }

  const total = () => items().reduce((sum, i) => sum + catalog.finalPrice(i.product) * i.qty, 0);

  function orderText() {
    const lines = items().map((i, n) => `${n + 1}. ${i.product.name} (${i.product.code}) x${i.qty} = ${money(catalog.finalPrice(i.product) * i.qty)}`);
    return `Chào SOY, mình muốn đặt hàng:\n${lines.join('\n')}\nTổng tạm tính: ${money(total())}\nNhờ shop tư vấn và xác nhận giúp mình.`;
  }

  function render() {
    const list = items();
    const count = list.reduce((sum, i) => sum + i.qty, 0);
    const badge = $('#cartCount');
    if (!badge) return;
    badge.textContent = count;
    badge.hidden = count === 0;
    $('#cartTotal').textContent = money(total());
    $('#cartFooter').hidden = !list.length;
    $('#cartItems').innerHTML = list.length ? list.map(({ product: p, qty }) => `
      <article class="cart-row" data-id="${p.id}">
        <img src="${esc(safeImg(p.images[0]))}" alt="${esc(p.name)}">
        <div>
          <h4>${esc(p.name)}</h4>
          <span class="muted">${money(catalog.finalPrice(p))}</span>
          <div class="qty">
            <button type="button" data-cart="dec" aria-label="Giảm số lượng">−</button>
            <output>${qty}</output>
            <button type="button" data-cart="inc" aria-label="Tăng số lượng">+</button>
          </div>
        </div>
        <button type="button" class="icon-btn" data-cart="remove" aria-label="Xóa khỏi giỏ"><i class="fa-solid fa-trash-can"></i></button>
      </article>`).join('')
      : `<div class="empty"><i class="fa-solid fa-basket-shopping"></i><p>Giỏ hàng đang trống.</p>
         <a class="btn btn--primary" href="#san-pham" data-close>Xem sản phẩm</a></div>`;
  }

  function bind() {
    $('#cartItems').addEventListener('click', (e) => {
      const button = e.target.closest('[data-cart]');
      if (!button) return;
      const id = Number(button.closest('[data-id]').dataset.id);
      const row = items().find((i) => i.product.id === id);
      const action = button.dataset.cart;
      if (action === 'remove') remove(id);
      else if (row) setQty(id, row.qty + (action === 'inc' ? 1 : -1));
    });
    $('#cartClear').addEventListener('click', async () => {
      if (await utils.confirmBox('Xóa giỏ hàng?', 'Toàn bộ sản phẩm trong giỏ sẽ bị xóa.', 'Xóa hết')) {
        save([]);
        toast('Đã xóa giỏ hàng.', 'info');
      }
    });
    render();
  }

  SOY.cart = { add, render, bind, orderText };
})();
