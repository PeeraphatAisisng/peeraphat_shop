import { PRODUCT_CATEGORIES, getCategoryFields } from '../config/product-form-schema.js';
import { createProduct } from '../api/products.js';
import { priceFromOldPrice } from '../state/promotions.js';
import { MAX_PRODUCT_IMAGES } from '../utils/product-images.js';
import { icon } from './icons.js';

const MAX_IMAGE_BYTES = 800_000;
const MODAL_HOST_ID = 'admin-product-modal-host';
const MODAL_VERSION = '3';

function renderField(field) {
  const opt = field.optional ? ' <span class="auth-optional">ไม่บังคับ</span>' : '';
  const req = field.required ? 'required' : '';
  const ph = field.placeholder ? `placeholder="${field.placeholder}"` : '';
  const def = field.defaultValue !== undefined ? `value="${field.defaultValue}"` : '';

  if (field.type === 'textarea') {
    return `
      <label class="modal-field">
        <span>${field.label}${opt}</span>
        <textarea name="${field.name}" class="auth-input" rows="${field.rows ?? 3}" ${req} ${ph}></textarea>
      </label>`;
  }

  return `
    <label class="modal-field">
      <span>${field.label}${opt}</span>
      <input name="${field.name}" class="auth-input" type="${field.type ?? 'text'}" ${req} ${ph} ${def} />
    </label>`;
}

export function renderCategoryFields(categoryId) {
  return getCategoryFields(categoryId).map(renderField).join('');
}

export function adminProductModalHtml() {
  const categoryOptions = PRODUCT_CATEGORIES.map(
    c => `<option value="${c.id}">${c.label}</option>`
  ).join('');

  return `
    <div class="modal-backdrop admin-modal-backdrop is-hidden" data-product-modal-backdrop aria-hidden="true">
      <div class="modal-dialog admin-product-modal" role="dialog" aria-labelledby="product-modal-title" data-product-modal>
        <header class="modal-head">
          <div>
            <p class="modal-eyebrow">ลงสินค้า</p>
            <h3 id="product-modal-title">เพิ่มสินค้าใหม่</h3>
          </div>
          <button type="button" class="btn-text modal-close" data-close-product-modal aria-label="ปิด">
            ${icon('x', 'icon-sm')}
          </button>
        </header>

        <form class="modal-form" data-add-product-form>
          <label class="modal-field">
            <span>หมวดหมู่</span>
            <select name="category" class="auth-input" data-product-category>
              ${categoryOptions}
            </select>
          </label>

          <p class="modal-category-hint" data-category-hint></p>

          <div class="modal-category-fields" data-category-fields>
            ${renderCategoryFields('gamepass')}
          </div>

          <div class="modal-divider"></div>

          <div class="modal-field modal-images-field">
            <div class="modal-images-head">
              <span>รูปสินค้า <span class="auth-optional">สูงสุด ${MAX_PRODUCT_IMAGES} รูป</span></span>
              <span class="modal-images-count" data-images-counter>0 / ${MAX_PRODUCT_IMAGES}</span>
            </div>
            <div class="modal-images-toolbar">
              <label class="modal-images-add-btn">
                ${icon('image', 'icon-sm')} เลือกรูป
                <input type="file" accept="image/*" multiple hidden data-product-images-file />
              </label>
              <div class="modal-images-url-row">
                <input type="url" class="auth-input" placeholder="วางลิงก์รูป" data-product-images-url />
                <button type="button" class="ghost" data-add-image-url>เพิ่ม</button>
              </div>
            </div>
            <div class="modal-images-grid" data-images-grid></div>
            <p class="modal-images-hint">รูปแรก = ปกหน้าร้าน · หน้ารายละเอียดจะเป็นแกลเลอรีเลื่อนดูได้</p>
          </div>

          <div class="form-row-2">
            <label class="modal-field">
              <span>ราคาเดิม (฿)</span>
              <input name="oldPrice" type="number" class="auth-input" min="1" data-old-price-input placeholder="ราคาก่อนลด" />
            </label>
            <label class="modal-field">
              <span>ส่วนลด (%)</span>
              <input name="discountPercent" type="number" class="auth-input" min="0" max="99" value="0" data-discount-percent-input />
            </label>
          </div>
          <label class="modal-field">
            <span>ราคาขาย (฿)</span>
            <input name="price" type="number" class="auth-input" min="1" data-price-input required />
            <span class="modal-field-hint" data-price-hint>กรอกราคาเดิม + % จะคำนวณให้</span>
          </label>

          <label class="modal-field">
            <span>จำนวนสต็อก</span>
            <input name="stock" type="number" class="auth-input" min="0" value="10" data-stock-input required />
          </label>

          <label class="modal-field">
            <span>คำอธิบายสั้น</span>
            <textarea name="description" class="auth-input" rows="2" placeholder="โชว์หน้าร้าน"></textarea>
          </label>

          <p class="form-msg is-hidden" data-product-msg></p>

          <div class="modal-actions">
            <button type="button" class="ghost" data-close-product-modal>ยกเลิก</button>
            <button type="submit" class="btn-yellow">${icon('plus', 'icon-sm')} เพิ่มสินค้า</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

const CATEGORY_HINTS = {
  gamepass: 'Game Pass — ระบุชื่อพาสและเกม',
  account: 'Account — ชื่อที่แสดงในร้าน = Username บัญชี',
  item: 'Item — ไอเท็มดิจิทัล / ของในเกม',
  bundle: 'Bundle — รวมหลายอย่างในแพ็กเดียว',
};

const STOCK_DEFAULTS = { gamepass: 10, account: 1, item: 10, bundle: 5 };

let modalShellBound = false;

/** แปะ modal ที่ body เพื่อไม่โดน transform ของ parent (fixed จะเยื้อง) */
export function ensureAdminProductModal() {
  let host = document.getElementById(MODAL_HOST_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = MODAL_HOST_ID;
    document.body.appendChild(host);
  }
  if (host.dataset.modalVersion !== MODAL_VERSION || !host.querySelector('[data-product-modal-backdrop]')) {
    host.innerHTML = adminProductModalHtml();
    host.dataset.modalVersion = MODAL_VERSION;
    modalShellBound = false;
    pendingProductImages = [];
  }
  return host;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result?.toString() ?? '');
    reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่ได้'));
    reader.readAsDataURL(file);
  });
}

/** @type {string[]} */
let pendingProductImages = [];

function renderPendingImages(form) {
  const grid = form.querySelector('[data-images-grid]');
  const counter = form.querySelector('[data-images-counter]');
  if (!grid) return;

  if (!pendingProductImages.length) {
    grid.innerHTML = `<p class="modal-images-empty">ยังไม่มีรูป — เลือกไฟล์หรือวาง URL</p>`;
  } else {
    grid.innerHTML = pendingProductImages
      .map(
        (src, i) => `
        <div class="modal-image-tile${i === 0 ? ' is-cover' : ''}">
          <img src="${src}" alt="" />
          ${i === 0 ? '<span class="modal-image-cover-tag">ปก</span>' : ''}
          <button type="button" class="modal-image-remove" data-remove-image="${i}" aria-label="ลบรูป">×</button>
        </div>`
      )
      .join('');
  }

  if (counter) {
    counter.textContent = `${pendingProductImages.length} / ${MAX_PRODUCT_IMAGES}`;
    counter.classList.toggle('is-full', pendingProductImages.length >= MAX_PRODUCT_IMAGES);
  }

  grid.querySelectorAll('[data-remove-image]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeImage);
      pendingProductImages = pendingProductImages.filter((_, i) => i !== idx);
      renderPendingImages(form);
    });
  });
}

async function validateAndReadFile(file) {
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'เลือกไฟล์รูปภาพเท่านั้น' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: `รูป "${file.name}" ใหญ่เกินไป (สูงสุด ~800KB)` };
  }
  const dataUrl = await fileToDataUrl(file);
  return { ok: true, src: dataUrl };
}

function bindImageManager(form, msgEl) {
  const fileInput = form.querySelector('[data-product-images-file]');
  const urlInput = form.querySelector('[data-product-images-url]');
  const addUrlBtn = form.querySelector('[data-add-image-url]');

  function showError(text) {
    if (!msgEl) return;
    msgEl.textContent = text;
    msgEl.classList.remove('is-hidden');
    msgEl.classList.add('is-error');
  }

  function clearError() {
    msgEl?.classList.add('is-hidden');
    msgEl?.classList.remove('is-error');
  }

  async function addFiles(files) {
    clearError();
    for (const file of files) {
      if (pendingProductImages.length >= MAX_PRODUCT_IMAGES) {
        showError(`เพิ่มได้สูงสุด ${MAX_PRODUCT_IMAGES} รูป`);
        break;
      }
      const result = await validateAndReadFile(file);
      if (!result.ok) {
        showError(result.error);
        continue;
      }
      pendingProductImages.push(result.src);
    }
    renderPendingImages(form);
    if (fileInput) fileInput.value = '';
  }

  function addUrl() {
    clearError();
    const url = urlInput?.value?.trim() ?? '';
    if (!url) return;
    if (pendingProductImages.length >= MAX_PRODUCT_IMAGES) {
      showError(`เพิ่มได้สูงสุด ${MAX_PRODUCT_IMAGES} รูป`);
      return;
    }
    pendingProductImages.push(url);
    if (urlInput) urlInput.value = '';
    renderPendingImages(form);
  }

  fileInput?.addEventListener('change', () => {
    if (fileInput.files?.length) addFiles([...fileInput.files]);
  });

  addUrlBtn?.addEventListener('click', addUrl);
  urlInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addUrl();
    }
  });

  renderPendingImages(form);
}

function resetImageFields(form) {
  pendingProductImages = [];
  const fileInput = form.querySelector('[data-product-images-file]');
  const urlInput = form.querySelector('[data-product-images-url]');
  if (fileInput) fileInput.value = '';
  if (urlInput) urlInput.value = '';
  renderPendingImages(form);
}

/**
 * @param {HTMLElement} root
 * @param {{ onSuccess: () => void }} opts
 */
export function bindAdminProductModal(root, { onSuccess }) {
  ensureAdminProductModal();
  const backdrop = document.querySelector('[data-product-modal-backdrop]');
  const form = document.querySelector('[data-add-product-form]');
  const categorySelect = document.querySelector('[data-product-category]');
  const fieldsHost = document.querySelector('[data-category-fields]');
  const hintEl = document.querySelector('[data-category-hint]');
  const stockInput = document.querySelector('[data-stock-input]');
  const msgEl = document.querySelector('[data-product-msg]');

  if (!backdrop || !form) return;

  function setCategory(categoryId) {
    fieldsHost.innerHTML = renderCategoryFields(categoryId);
    hintEl.textContent = CATEGORY_HINTS[categoryId] ?? '';
    if (stockInput) stockInput.value = String(STOCK_DEFAULTS[categoryId] ?? 10);
  }

  function openModal() {
    backdrop.classList.remove('is-hidden');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    categorySelect?.focus();
  }

  function closeModal() {
    backdrop.classList.add('is-hidden');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    form.reset();
    resetImageFields(form);
    msgEl?.classList.add('is-hidden');
    setCategory(categorySelect?.value ?? 'gamepass');
  }

  root.querySelectorAll('[data-open-product-modal]:not([data-modal-bound])').forEach(btn => {
    btn.dataset.modalBound = 'true';
    btn.addEventListener('click', openModal);
  });

  if (!modalShellBound) {
    modalShellBound = true;

    document.querySelectorAll('[data-close-product-modal]').forEach(btn => {
      btn.addEventListener('click', closeModal);
    });

    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) closeModal();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !backdrop.classList.contains('is-hidden')) closeModal();
    });

    categorySelect?.addEventListener('change', () => setCategory(categorySelect.value));
    bindImageManager(form, msgEl);
    setCategory(categorySelect?.value ?? 'gamepass');

    const oldPriceInput = form.querySelector('[data-old-price-input]');
    const discountInput = form.querySelector('[data-discount-percent-input]');
    const priceInput = form.querySelector('[data-price-input]');
    const priceHint = form.querySelector('[data-price-hint]');

    const syncPriceFromDiscount = () => {
      const old = Number(oldPriceInput?.value);
      const pct = Number(discountInput?.value);
      if (!oldPriceInput?.value || Number.isNaN(old) || old <= 0) return;
      if (Number.isNaN(pct)) return;
      const calculated = priceFromOldPrice(old, pct);
      if (priceInput) priceInput.value = String(calculated);
      if (priceHint) {
        priceHint.textContent =
          pct > 0 ? `คำนวณจาก ฿${old} ลด ${pct}% = ฿${calculated}` : 'กรอกราคาเดิม + % จะคำนวณให้';
      }
    };

    oldPriceInput?.addEventListener('input', syncPriceFromDiscount);
    discountInput?.addEventListener('input', syncPriceFromDiscount);

    form.addEventListener('submit', async e => {
      e.preventDefault();
      syncPriceFromDiscount();
      const data = new FormData(form);
      const payload = Object.fromEntries(data.entries());
      if (pendingProductImages.length) payload.images = [...pendingProductImages];

      const result = await createProduct(payload);
      if (result.ok) {
        closeModal();
        onSuccess();
      } else {
        msgEl.textContent = result.error;
        msgEl.classList.remove('is-hidden');
        msgEl.classList.add('is-error');
      }
    });
  }
}
