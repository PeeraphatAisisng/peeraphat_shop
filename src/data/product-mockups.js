/** รูป mockup แนว blocky / Roblox สำหรับ demo (ไฟล์ใน public/images/mockups) */
const base = '/images/mockups';

export const heroMockup = `${base}/mockup-hero.png`;

/** พื้นหลังหน้า login / สมัครสมาชิก */
export const authMockup = `${base}/mockup-hero.png`;

/** @type {Record<string, string>} */
export const productMockupById = {
  'gp-mythic-blade': `${base}/mockup-gamepass-mythic.png`,
  'gp-speed-boost': `${base}/mockup-gamepass-speed.png`,
  'acc-level-50': `${base}/mockup-account-level50.png`,
  'acc-legend': `${base}/mockup-account-legend.png`,
  'item-aura-pack': `${base}/mockup-item-aura.png`,
  'bundle-starter-plus': `${base}/mockup-bundle-starter.png`,
};

/** @type {Record<string, string>} */
export const categoryMockupById = {
  gamepass: `${base}/mockup-cat-gamepass.png`,
  account: `${base}/mockup-cat-account.png`,
  item: `${base}/mockup-cat-item.png`,
  bundle: `${base}/mockup-cat-bundle.png`,
};

/** @param {{ id?: string; category?: string } | null | undefined} product */
export function getProductMockup(product) {
  if (!product) return '';
  if (product.id && productMockupById[product.id]) return productMockupById[product.id];
  if (product.category && categoryMockupById[product.category]) {
    return categoryMockupById[product.category];
  }
  return '';
}
