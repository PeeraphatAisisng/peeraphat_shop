/** ฟิลด์ฟอร์มเพิ่มสินค้าตามหมวด */
export const PRODUCT_CATEGORIES = [
  { id: 'gamepass', label: 'Game Pass', accent: 'gold' },
  { id: 'account', label: 'Account', accent: 'sky' },
  { id: 'item', label: 'Item', accent: 'rose' },
  { id: 'bundle', label: 'Bundle', accent: 'violet' },
];

/**
 * @typedef {{ name: string; label: string; type?: string; required?: boolean; optional?: boolean; placeholder?: string; defaultValue?: string|number; rows?: number }} FieldDef
 */

/** @type {Record<string, { fields: FieldDef[]; stockDefault?: number }>} */
export const categoryFieldSets = {
  gamepass: {
    stockDefault: 10,
    fields: [
      { name: 'title', label: 'ชื่อ Game Pass', required: true, placeholder: 'เช่น Speed Boost Pass' },
      { name: 'gameName', label: 'ชื่อเกม', placeholder: 'เช่น Blox Fruits' },
      { name: 'passCode', label: 'โค้ด / ลิงก์รับ', placeholder: 'ใส่หลังขายหรือเว้นว่าง' },
    ],
  },
  account: {
    stockDefault: 1,
    fields: [
      {
        name: 'accountUsername',
        label: 'Username บัญชี',
        required: true,
        placeholder: 'ชื่อที่แสดงในร้าน = username นี้',
      },
      { name: 'accountPassword', label: 'Password', type: 'password', required: true, placeholder: 'รหัสบัญชี' },
      {
        name: 'accountExtra',
        label: 'ข้อมูลเพิ่ม',
        placeholder: 'อีเมลสำรอง, 2FA, หมายเหตุ',
      },
    ],
  },
  item: {
    stockDefault: 10,
    fields: [
      { name: 'title', label: 'ชื่อไอเท็ม', required: true, placeholder: 'เช่น Limited Aura Pack' },
      { name: 'itemQty', label: 'จำนวนต่อชุด', type: 'number', defaultValue: '1', placeholder: '1' },
    ],
  },
  bundle: {
    stockDefault: 5,
    fields: [
      { name: 'title', label: 'ชื่อแพ็ก', required: true, placeholder: 'เช่น Starter Pack Plus' },
      {
        name: 'bundleIncludes',
        label: 'สินค้าในแพ็ก',
        type: 'textarea',
        rows: 3,
        placeholder: 'รายการสินค้าในแพ็ก คั่นด้วยบรรทัดใหม่',
      },
    ],
  },
};

export function getCategoryConfig(categoryId) {
  return PRODUCT_CATEGORIES.find(c => c.id === categoryId) ?? PRODUCT_CATEGORIES[0];
}

export function getCategoryFields(categoryId) {
  return categoryFieldSets[categoryId]?.fields ?? categoryFieldSets.item.fields;
}
