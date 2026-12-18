export const PRODUCT_CATEGORIES = [
  'เครื่องเขียนและสำนักงาน',
  'อุปกรณ์ไอที',
  'บรรจุภัณฑ์',
  'วัสดุสิ้นเปลือง',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type MovementType = 'IN' | 'OUT';

export type StockStatus = 'NORMAL' | 'LOW' | 'OUT';

export type AppPage = 'dashboard' | 'inventory' | 'movements';

export type DataMode = 'firebase' | 'demo';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  initials: string;
}

export interface Product {
  id: string;
  ownerId: string;
  sku: string;
  name: string;
  category: ProductCategory;
  stock: number;
  unit: string;
  minStock: number;
  note: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ProductInput {
  sku: string;
  name: string;
  category: ProductCategory;
  stock: number;
  unit: string;
  minStock: number;
  note: string;
}

export interface StockMovement {
  id: string;
  ownerId: string;
  productId: string;
  sku: string;
  productName: string;
  type: MovementType;
  qty: number;
  unit: string;
  balanceAfter: number;
  date: string; // YYYY-MM-DD
  note: string;
  createdAtMs?: number;
}

export interface MovementInput {
  productId: string;
  type: MovementType;
  qty: number;
  date: string;
  note: string;
}

export const FIELD_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  SKU_MAX: 40,
  NAME_MAX: 160,
  UNIT_MAX: 32,
  NOTE_MAX: 240,
} as const;

export function getStockStatus(item: Pick<Product, 'stock' | 'minStock'>): StockStatus {
  if (Number(item.stock) <= 0) return 'OUT';
  if (Number(item.stock) <= Number(item.minStock)) return 'LOW';
  return 'NORMAL';
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeProductInput(input: ProductInput): ProductInput {
  const sku = input.sku.trim().slice(0, FIELD_LIMITS.SKU_MAX);
  const name = input.name.trim().slice(0, FIELD_LIMITS.NAME_MAX);
  const category = PRODUCT_CATEGORIES.includes(input.category)
    ? input.category
    : PRODUCT_CATEGORIES[0];
  const stock = Math.max(0, Math.trunc(Number(input.stock) || 0));
  const unit = (input.unit.trim() || 'ชิ้น').slice(0, FIELD_LIMITS.UNIT_MAX);
  const minStock = Math.max(0, Math.trunc(Number(input.minStock) || 0));
  const note = input.note.trim().slice(0, FIELD_LIMITS.NOTE_MAX);

  if (!sku) throw new Error('กรุณาระบุรหัสสินค้า (SKU)');
  if (!name) throw new Error('กรุณาระบุชื่อสินค้า');
  if (!unit) throw new Error('กรุณาระบุหน่วยนับ');

  return { sku, name, category, stock, unit, minStock, note };
}

export function sanitizeMovementInput(input: MovementInput): MovementInput {
  const productId = input.productId.trim();
  if (!productId || !FIELD_LIMITS.ID_REGEX.test(productId)) {
    throw new Error('กรุณาเลือกสินค้าที่ถูกต้อง');
  }
  const type: MovementType = input.type === 'OUT' ? 'OUT' : 'IN';
  const qty = Math.trunc(Number(input.qty) || 0);
  if (qty < 1) {
    throw new Error('จำนวนต้องมากกว่าหรือเท่ากับ 1');
  }
  const date = FIELD_LIMITS.DATE_REGEX.test(input.date) ? input.date : getTodayIsoDate();
  const note = input.note.trim().slice(0, FIELD_LIMITS.NOTE_MAX);

  return { productId, type, qty, date, note };
}

export const DEFAULT_PRODUCTS_SEED: Array<Omit<Product, 'ownerId'>> = [
  {
    id: 'p1',
    sku: 'SKU-1001',
    name: 'กระดาษ A4 Double A 80 แกรม',
    category: 'เครื่องเขียนและสำนักงาน',
    stock: 45,
    unit: 'รีม',
    minStock: 15,
    note: 'ชั้นวาง A-02',
  },
  {
    id: 'p2',
    sku: 'SKU-1002',
    name: 'หมึกพิมพ์ HP 682 สีดำ',
    category: 'อุปกรณ์ไอที',
    stock: 3,
    unit: 'กล่อง',
    minStock: 8,
    note: 'ใกล้หมด สั่งเติมด่วน',
  },
  {
    id: 'p3',
    sku: 'SKU-1003',
    name: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา',
    category: 'บรรจุภัณฑ์',
    stock: 0,
    unit: 'ม้วน',
    minStock: 20,
    note: 'หมดสต็อกชั่วคราว',
  },
  {
    id: 'p4',
    sku: 'SKU-1004',
    name: 'กล่องพัสดุไปรษณีย์ เบอร์ C',
    category: 'บรรจุภัณฑ์',
    stock: 12,
    unit: 'แพ็ก',
    minStock: 15,
    note: 'โซน B-01',
  },
  {
    id: 'p5',
    sku: 'SKU-1005',
    name: 'เมาส์ไร้สาย Logitech M185',
    category: 'อุปกรณ์ไอที',
    stock: 19,
    unit: 'ชิ้น',
    minStock: 5,
    note: 'ตู้เก็บอุปกรณ์ IT',
  },
  {
    id: 'p6',
    sku: 'SKU-1006',
    name: 'เจลแอลกอฮอล์ล้างมือ 500 มล.',
    category: 'วัสดุสิ้นเปลือง',
    stock: 4,
    unit: 'ขวด',
    minStock: 10,
    note: 'วางหน้าออฟฟิศ',
  },
  {
    id: 'p7',
    sku: 'SKU-1007',
    name: 'แฟ้มสันกว้าง A4 ตราช้าง',
    category: 'เครื่องเขียนและสำนักงาน',
    stock: 38,
    unit: 'เล่ม',
    minStock: 10,
    note: 'ชั้นวาง A-04',
  },
];

export const DEFAULT_MOVEMENTS_SEED: Array<Omit<StockMovement, 'ownerId'>> = [
  {
    id: 'm1',
    productId: 'p1',
    date: getTodayIsoDate(),
    type: 'IN',
    sku: 'SKU-1001',
    productName: 'กระดาษ A4 Double A 80 แกรม',
    qty: 20,
    unit: 'รีม',
    balanceAfter: 45,
    note: 'รับเข้าจากซัพพลายเออร์รอบเช้า',
  },
  {
    id: 'm2',
    productId: 'p2',
    date: getTodayIsoDate(),
    type: 'OUT',
    sku: 'SKU-1002',
    productName: 'หมึกพิมพ์ HP 682 สีดำ',
    qty: 2,
    unit: 'กล่อง',
    balanceAfter: 3,
    note: 'เบิกใช้ฝ่ายบัญชี',
  },
  {
    id: 'm3',
    productId: 'p3',
    date: offsetIsoDate(-1),
    type: 'OUT',
    sku: 'SKU-1003',
    productName: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา',
    qty: 10,
    unit: 'ม้วน',
    balanceAfter: 0,
    note: 'เบิกแพ็กสินค้าส่งลูกค้า',
  },
  {
    id: 'm4',
    productId: 'p5',
    date: offsetIsoDate(-1),
    type: 'IN',
    sku: 'SKU-1005',
    productName: 'เมาส์ไร้สาย Logitech M185',
    qty: 15,
    unit: 'ชิ้น',
    balanceAfter: 19,
    note: 'เติมสต็อกอุปกรณ์ IT',
  },
  {
    id: 'm5',
    productId: 'p6',
    date: offsetIsoDate(-2),
    type: 'OUT',
    sku: 'SKU-1006',
    productName: 'เจลแอลกอฮอล์ล้างมือ 500 มล.',
    qty: 6,
    unit: 'ขวด',
    balanceAfter: 4,
    note: 'แจกจุดต้อนรับชั้น 1',
  },
];

export function offsetIsoDate(daysDelta: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysDelta);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

export function formatThaiShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const dayNum = Number(parts[2]);
  const monthLabel = THAI_MONTHS_SHORT[monthIdx] || parts[1];
  return `${dayNum} ${monthLabel}`;
}
