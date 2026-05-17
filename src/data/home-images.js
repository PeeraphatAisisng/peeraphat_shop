import { categoryMockupById } from './product-mockups.js';

/** รูป mockup หมวดหมู่หน้าแรก */
export const categoryMockups = [
  {
    id: 'gamepass',
    label: 'Game Pass',
    iconName: 'gamepad',
    image: categoryMockupById.gamepass,
  },
  {
    id: 'account',
    label: 'บัญชีเกม',
    iconName: 'user',
    image: categoryMockupById.account,
  },
  {
    id: 'item',
    label: 'ไอเท็ม',
    iconName: 'sparkles',
    image: categoryMockupById.item,
  },
  {
    id: 'bundle',
    label: 'แพ็กรวม',
    iconName: 'package',
    image: categoryMockupById.bundle,
  },
];
