/* Tiện ích dùng chung: cấu hình shop, định dạng, toast, hộp thoại, giao diện sáng/tối. */
window.SOY = window.SOY || {};

(() => {
  'use strict';

  /* ===== SỬA THÔNG TIN SHOP TẠI ĐÂY ===== */
  SOY.CONFIG = {
    name: 'SOY',
    zalo: '0369029971',
    phone: '0369029971',
    facebook: '',   // Ví dụ: 'https://facebook.com/ten-trang-cua-ban'
    address: ''     // Ví dụ: 'Số 1, đường ABC, quận XYZ'
  };

  const PLACEHOLDER = 'assets/images/placeholder.svg';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}₫`;

  /* Chỉ chấp nhận ảnh trong assets/, ảnh https hoặc ảnh tải lên (data URL). */
  const safeImg = (src) => (
    /^(assets\/|https:\/\/|data:image\/(png|jpe?g|webp|gif);base64,)/i.test(src || '') ? src : PLACEHOLDER
  );

  const zaloUrl = () => `https://zalo.me/${SOY.CONFIG.zalo}`;

  const openZalo = () => window.open(zaloUrl(), '_blank', 'noopener');

  function toast(message, type = 'success') {
    const host = $$('dialog[open]').pop() || document.body;
    let box = $(':scope > .toast-box', host);
    if (!box) {
      box = document.createElement('div');
      box.className = 'toast-box';
      box.setAttribute('aria-live', 'polite');
      host.appendChild(box);
    }
    const item = document.createElement('div');
    item.className = `toast toast--${type}`;
    const icon = { success: 'circle-check', error: 'circle-xmark', info: 'circle-info' }[type];
    item.innerHTML = `<i class="fa-solid fa-${icon}" aria-hidden="true"></i><span>${esc(message)}</span>`;
    box.appendChild(item);
    setTimeout(() => item.remove(), 3500);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      (($$('dialog[open]').pop()) || document.body).appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
      return ok;
    }
  }

  function openModal(dialog) {
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('no-scroll');
  }

  function closeModal(dialog) {
    if (dialog.open) dialog.close();
  }

  /* Đóng hộp thoại bằng nút [data-close] hoặc bấm ra nền. */
  function bindDialogs() {
    $$('dialog').forEach((dialog) => {
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
      });
      dialog.addEventListener('close', () => {
        if (!$('dialog[open]')) document.body.classList.remove('no-scroll');
      });
    });
  }

  function confirmBox(title, message, okText = 'Xác nhận') {
    return new Promise((resolve) => {
      const dialog = document.createElement('dialog');
      dialog.className = 'modal modal--small';
      dialog.innerHTML = `
        <h3>${esc(title)}</h3>
        <p>${esc(message)}</p>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-answer="no">Hủy</button>
          <button type="button" class="btn btn--danger" data-answer="yes">${esc(okText)}</button>
        </div>`;
      document.body.appendChild(dialog);
      dialog.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-answer]');
        if (btn) dialog.close(btn.dataset.answer);
      });
      dialog.addEventListener('close', () => {
        const ok = dialog.returnValue === 'yes';
        dialog.remove();
        if (!$('dialog[open]')) document.body.classList.remove('no-scroll');
        resolve(ok);
      });
      openModal(dialog);
    });
  }

  function initTheme() {
    const root = document.documentElement;
    const paint = () => $$('[data-theme-toggle]').forEach((btn) => {
      const dark = root.dataset.theme === 'dark';
      btn.innerHTML = `<i class="fa-solid fa-${dark ? 'sun' : 'moon'}" aria-hidden="true"></i>`;
      btn.setAttribute('aria-label', dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
    });
    $$('[data-theme-toggle]').forEach((btn) => btn.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('soy_theme', root.dataset.theme); } catch { /* chế độ riêng tư */ }
      paint();
    }));
    paint();
  }

  /* Ảnh hỏng được thay bằng ảnh mặc định. */
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName === 'IMG' && !img.dataset.fallback) {
      img.dataset.fallback = '1';
      img.src = PLACEHOLDER;
    }
  }, true);

  SOY.utils = {
    $, $$, esc, money, safeImg, zaloUrl, openZalo, toast, copyText,
    openModal, closeModal, bindDialogs, confirmBox, initTheme, PLACEHOLDER
  };
})();
