import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_MOVEMENTS_SEED,
  DEFAULT_PRODUCTS_SEED,
  getTodayIsoDate,
  MovementInput,
  Product,
  ProductInput,
  sanitizeMovementInput,
  sanitizeProductInput,
  StockMovement,
} from '../types/inventory';

const DEMO_PRODUCTS_KEY = 'smartstock_demo_products_v1';
const DEMO_MOVEMENTS_KEY = 'smartstock_demo_movements_v1';

export class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientStockError';
  }
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export async function ensureWorkspaceSeeded(uid: string): Promise<void> {
  const metaPath = `users/${uid}/meta/workspace`;
  const metaRef = doc(db, 'users', uid, 'meta', 'workspace');

  let snap;
  try {
    snap = await getDoc(metaRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, metaPath);
  }

  if (snap.exists()) return;

  try {
    const batch = writeBatch(db);
    batch.set(metaRef, {
      ownerId: uid,
      seeded: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const p of DEFAULT_PRODUCTS_SEED) {
      const pRef = doc(db, 'users', uid, 'products', p.id);
      batch.set(pRef, {
        ownerId: uid,
        sku: p.sku,
        name: p.name,
        category: p.category,
        stock: p.stock,
        unit: p.unit,
        minStock: p.minStock,
        note: p.note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const m of DEFAULT_MOVEMENTS_SEED) {
      const mRef = doc(db, 'users', uid, 'movements', m.id);
      batch.set(mRef, {
        ownerId: uid,
        productId: m.productId,
        sku: m.sku,
        productName: m.productName,
        type: m.type,
        qty: m.qty,
        unit: m.unit,
        balanceAfter: m.balanceAfter,
        date: m.date,
        note: m.note,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function seedSampleProducts(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const metaRef = doc(db, 'users', uid, 'meta', 'workspace');
    const metaSnap = await getDoc(metaRef);

    if (!metaSnap.exists()) {
      batch.set(metaRef, {
        ownerId: uid,
        seeded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(metaRef, {
        seeded: true,
        updatedAt: serverTimestamp(),
      });
    }

    for (const p of DEFAULT_PRODUCTS_SEED) {
      const pRef = doc(db, 'users', uid, 'products', p.id);
      batch.set(pRef, {
        ownerId: uid,
        sku: p.sku,
        name: p.name,
        category: p.category,
        stock: p.stock,
        unit: p.unit,
        minStock: p.minStock,
        note: p.note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const m of DEFAULT_MOVEMENTS_SEED) {
      const mRef = doc(db, 'users', uid, 'movements', m.id);
      batch.set(mRef, {
        ownerId: uid,
        productId: m.productId,
        sku: m.sku,
        productName: m.productName,
        type: m.type,
        qty: m.qty,
        unit: m.unit,
        balanceAfter: m.balanceAfter,
        date: m.date,
        note: m.note,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export function subscribeProducts(
  uid: string,
  onData: (items: Product[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/products`;
  const q = query(
    collection(db, 'users', uid, 'products'),
    where('ownerId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          sku: String(data.sku || ''),
          name: String(data.name || ''),
          category: data.category,
          stock: Number(data.stock ?? 0),
          unit: String(data.unit || 'ชิ้น'),
          minStock: Number(data.minStock ?? 0),
          note: String(data.note || ''),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      items.sort((a, b) => a.sku.localeCompare(b.sku, 'th'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeMovements(
  uid: string,
  onData: (items: StockMovement[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/movements`;
  const q = query(
    collection(db, 'users', uid, 'movements'),
    where('ownerId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: StockMovement[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          productId: String(data.productId || ''),
          sku: String(data.sku || ''),
          productName: String(data.productName || ''),
          type: data.type === 'OUT' ? 'OUT' : 'IN',
          qty: Number(data.qty ?? 0),
          unit: String(data.unit || 'ชิ้น'),
          balanceAfter: Number(data.balanceAfter ?? 0),
          date: String(data.date || getTodayIsoDate()),
          note: String(data.note || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createProduct(uid: string, rawInput: ProductInput): Promise<void> {
  const clean = sanitizeProductInput(rawInput);
  const colRef = collection(db, 'users', uid, 'products');
  const newRef = doc(colRef);
  const path = `users/${uid}/products/${newRef.id}`;

  try {
    await setDoc(newRef, {
      ownerId: uid,
      sku: clean.sku,
      name: clean.name,
      category: clean.category,
      stock: clean.stock,
      unit: clean.unit,
      minStock: clean.minStock,
      note: clean.note,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  uid: string,
  productId: string,
  rawInput: ProductInput
): Promise<void> {
  const clean = sanitizeProductInput(rawInput);
  const docRef = doc(db, 'users', uid, 'products', productId);
  const path = `users/${uid}/products/${productId}`;

  try {
    await updateDoc(docRef, {
      sku: clean.sku,
      name: clean.name,
      category: clean.category,
      stock: clean.stock,
      unit: clean.unit,
      minStock: clean.minStock,
      note: clean.note,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(uid: string, productId: string): Promise<void> {
  const docRef = doc(db, 'users', uid, 'products', productId);
  const path = `users/${uid}/products/${productId}`;
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordMovement(uid: string, rawInput: MovementInput): Promise<void> {
  const clean = sanitizeMovementInput(rawInput);
  const productRef = doc(db, 'users', uid, 'products', clean.productId);
  const movementRef = doc(collection(db, 'users', uid, 'movements'));
  const path = `users/${uid}/movements/${movementRef.id}`;

  try {
    await runTransaction(db, async (tx) => {
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists()) {
        throw new InsufficientStockError('ไม่พบรายการสินค้าที่เลือกในคลัง');
      }
      const pData = productSnap.data();
      const currentStock = Math.trunc(Number(pData.stock ?? 0));
      const unit = String(pData.unit || 'ชิ้น');
      const nextStock = clean.type === 'IN' ? currentStock + clean.qty : currentStock - clean.qty;

      if (nextStock < 0) {
        throw new InsufficientStockError(
          `ไม่สามารถเบิกออก ${clean.qty} ${unit} ได้ เนื่องจากคงเหลือเพียง ${currentStock} ${unit}`
        );
      }

      tx.update(productRef, {
        stock: nextStock,
        updatedAt: serverTimestamp(),
      });

      tx.set(movementRef, {
        ownerId: uid,
        productId: clean.productId,
        sku: String(pData.sku || ''),
        productName: String(pData.name || ''),
        type: clean.type,
        qty: clean.qty,
        unit,
        balanceAfter: nextStock,
        date: clean.date,
        note:
          clean.note ||
          (clean.type === 'IN' ? 'รับเข้าคลังสินค้า' : 'เบิกออกจากคลังสินค้า'),
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------- Demo Mode (LocalStorage) Helpers ----------------

export function loadDemoProducts(): Product[] {
  try {
    const raw = localStorage.getItem(DEMO_PRODUCTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const seeded: Product[] = DEFAULT_PRODUCTS_SEED.map((p) => ({
    ...p,
    ownerId: 'demo',
  }));
  saveDemoProducts(seeded);
  return seeded;
}

export function saveDemoProducts(items: Product[]): void {
  try {
    localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function loadDemoMovements(): StockMovement[] {
  try {
    const raw = localStorage.getItem(DEMO_MOVEMENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const seeded: StockMovement[] = DEFAULT_MOVEMENTS_SEED.map((m) => ({
    ...m,
    ownerId: 'demo',
  }));
  saveDemoMovements(seeded);
  return seeded;
}

export function saveDemoMovements(items: StockMovement[]): void {
  try {
    localStorage.setItem(DEMO_MOVEMENTS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}
