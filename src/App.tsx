/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { auth, googleProvider } from './lib/firebase';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { LoginPage } from './pages/LoginPage';
import { StockMovementsPage } from './pages/StockMovementsPage';
import {
  createProduct,
  deleteProduct,
  ensureWorkspaceSeeded,
  loadDemoMovements,
  loadDemoProducts,
  recordMovement,
  saveDemoMovements,
  saveDemoProducts,
  seedSampleProducts,
  subscribeMovements,
  subscribeProducts,
  updateProduct,
} from './services/inventoryService';
import {
  AppPage,
  AppUser,
  DataMode,
  DEFAULT_MOVEMENTS_SEED,
  DEFAULT_PRODUCTS_SEED,
  getTodayIsoDate,
  MovementInput,
  Product,
  ProductInput,
  sanitizeMovementInput,
  sanitizeProductInput,
  StockMovement,
} from './types/inventory';

const DEMO_SESSION_KEY = 'smartstock_demo_session_v1';

const DEMO_USER: AppUser = {
  uid: 'demo',
  displayName: 'ณัฐวุฒิ ใจดี',
  email: 'nattawut@stockpulse.co.th',
  photoURL: null,
  initials: 'ณจ',
};

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = (name || email || 'SS').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function toAppUser(fbUser: User): AppUser {
  const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'ผู้ใช้งาน SmartStock';
  const email = fbUser.email || '';
  return {
    uid: fbUser.uid,
    displayName,
    email,
    photoURL: fbUser.photoURL,
    initials: getInitials(fbUser.displayName, fbUser.email),
  };
}

function SmartStockApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [demoSessionActive, setDemoSessionActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DEMO_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [preselectedProductId, setPreselectedProductId] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  // Propagate Firestore listener errors to ErrorBoundary
  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const dataMode: DataMode | null = firebaseUser
    ? 'firebase'
    : demoSessionActive
    ? 'demo'
    : null;

  const currentUser: AppUser | null = useMemo(() => {
    if (firebaseUser) return toAppUser(firebaseUser);
    if (demoSessionActive) return DEMO_USER;
    return null;
  }, [firebaseUser, demoSessionActive]);

  // Subscribe to Firestore when signed in, or load Demo Mode localStorage
  useEffect(() => {
    if (!authReady) return;

    if (firebaseUser) {
      let unsubProducts: (() => void) | undefined;
      let unsubMovements: (() => void) | undefined;
      let cancelled = false;

      setDataLoading(true);
      ensureWorkspaceSeeded(firebaseUser.uid)
        .then(() => {
          if (cancelled) return;
          unsubProducts = subscribeProducts(
            firebaseUser.uid,
            (items) => {
              setProducts(items);
              setDataLoading(false);
            },
            (err) => setAsyncError(err)
          );
          unsubMovements = subscribeMovements(
            firebaseUser.uid,
            (items) => {
              setMovements(items);
            },
            (err) => setAsyncError(err)
          );
        })
        .catch((err) => {
          if (!cancelled) {
            setAsyncError(err instanceof Error ? err : new Error(String(err)));
          }
        });

      return () => {
        cancelled = true;
        unsubProducts?.();
        unsubMovements?.();
      };
    }

    if (demoSessionActive) {
      setProducts(loadDemoProducts());
      setMovements(loadDemoMovements());
      setDataLoading(false);
    } else {
      setProducts([]);
      setMovements([]);
    }
  }, [authReady, firebaseUser, demoSessionActive]);

  const lowStockCount = useMemo(
    () => products.filter((p) => Number(p.stock) <= Number(p.minStock)).length,
    [products]
  );

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      try {
        localStorage.removeItem(DEMO_SESSION_KEY);
      } catch {
        // ignore
      }
      setDemoSessionActive(false);
      setActivePage('dashboard');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('ยกเลิกการเข้าสู่ระบบด้วย Google กรุณาลองใหม่อีกครั้ง หรือเลือกโหมดทดลองใช้งาน');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาตป๊อปอัปหรือใช้งานในโหมดทดลอง');
      } else {
        setAuthError('ไม่สามารถเข้าสู่ระบบด้วย Google ได้ในขณะนี้ กรุณาลองใหม่หรือใช้งานในโหมด Demo');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleDemoLogin = () => {
    setAuthError(null);
    try {
      localStorage.setItem(DEMO_SESSION_KEY, 'true');
    } catch {
      // ignore
    }
    setDemoSessionActive(true);
    setActivePage('dashboard');
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem(DEMO_SESSION_KEY);
    } catch {
      // ignore
    }
    setDemoSessionActive(false);
    if (firebaseUser) {
      await signOut(auth);
    }
    setActivePage('dashboard');
    setPreselectedProductId(null);
  };

  // Unified CRUD Handlers
  const handleCreateProduct = async (input: ProductInput) => {
    if (dataMode === 'firebase' && firebaseUser) {
      await createProduct(firebaseUser.uid, input);
      return;
    }
    const clean = sanitizeProductInput(input);
    const newItem: Product = {
      id: `p_${Date.now()}`,
      ownerId: 'demo',
      ...clean,
    };
    const next = [newItem, ...products];
    setProducts(next);
    saveDemoProducts(next);
  };

  const handleUpdateProduct = async (productId: string, input: ProductInput) => {
    if (dataMode === 'firebase' && firebaseUser) {
      await updateProduct(firebaseUser.uid, productId, input);
      return;
    }
    const clean = sanitizeProductInput(input);
    const next = products.map((p) => (p.id === productId ? { ...p, ...clean } : p));
    setProducts(next);
    saveDemoProducts(next);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (dataMode === 'firebase' && firebaseUser) {
      await deleteProduct(firebaseUser.uid, productId);
      return;
    }
    const next = products.filter((p) => p.id !== productId);
    setProducts(next);
    saveDemoProducts(next);
  };

  const handleQuickAdjust = async (product: Product, delta: 1 | -1) => {
    const mvInput: MovementInput = {
      productId: product.id,
      type: delta > 0 ? 'IN' : 'OUT',
      qty: 1,
      date: getTodayIsoDate(),
      note: delta > 0 ? 'ปรับรับเข้าด่วน (+1)' : 'ปรับเบิกออกด่วน (-1)',
    };
    await handleRecordMovement(mvInput);
  };

  const handleRecordMovement = async (input: MovementInput) => {
    if (dataMode === 'firebase' && firebaseUser) {
      await recordMovement(firebaseUser.uid, input);
      return;
    }
    const clean = sanitizeMovementInput(input);
    const idx = products.findIndex((p) => p.id === clean.productId);
    if (idx === -1) throw new Error('ไม่พบสินค้าที่เลือก');

    const target = products[idx];
    const nextStock =
      clean.type === 'IN' ? target.stock + clean.qty : target.stock - clean.qty;
    if (nextStock < 0) {
      throw new Error(
        `ไม่สามารถเบิกออก ${clean.qty} ${target.unit} ได้ เนื่องจากคงเหลือเพียง ${target.stock} ${target.unit}`
      );
    }

    const nextProducts = products.map((p) =>
      p.id === target.id ? { ...p, stock: nextStock } : p
    );
    const newMovement: StockMovement = {
      id: `m_${Date.now()}`,
      ownerId: 'demo',
      productId: target.id,
      sku: target.sku,
      productName: target.name,
      type: clean.type,
      qty: clean.qty,
      unit: target.unit,
      balanceAfter: nextStock,
      date: clean.date,
      note:
        clean.note ||
        (clean.type === 'IN' ? 'รับเข้าคลังสินค้า' : 'เบิกออกจากคลังสินค้า'),
      createdAtMs: Date.now(),
    };
    const nextMovements = [newMovement, ...movements];

    setProducts(nextProducts);
    setMovements(nextMovements);
    saveDemoProducts(nextProducts);
    saveDemoMovements(nextMovements);
  };

  const handleLoadSampleData = async () => {
    if (dataMode === 'firebase' && firebaseUser) {
      await seedSampleProducts(firebaseUser.uid);
      return;
    }
    const seededProducts: Product[] = DEFAULT_PRODUCTS_SEED.map((p) => ({
      ...p,
      ownerId: 'demo',
    }));
    const seededMovements: StockMovement[] = DEFAULT_MOVEMENTS_SEED.map((m) => ({
      ...m,
      ownerId: 'demo',
    }));
    setProducts(seededProducts);
    setMovements(seededMovements);
    saveDemoProducts(seededProducts);
    saveDemoMovements(seededMovements);
  };

  const handleRestockFromDashboard = (productId: string) => {
    setPreselectedProductId(productId);
    setActivePage('movements');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-gutter-lg">
        <div className="flex flex-col items-center gap-gutter-sm text-light-on-surface-variant">
          <Loader2 className="w-7 h-7 animate-spin text-light-primary" />
          <span className="font-label text-label-sm">กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</span>
        </div>
      </div>
    );
  }

  if (!currentUser || !dataMode) {
    return (
      <LoginPage
        onGoogleLogin={handleGoogleLogin}
        onDemoLogin={handleDemoLogin}
        isSigningIn={isSigningIn}
        authError={authError}
      />
    );
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={(page) => {
        if (page !== 'movements') setPreselectedProductId(null);
        setActivePage(page);
      }}
      user={currentUser}
      dataMode={dataMode}
      lowStockCount={lowStockCount}
      onLogout={handleLogout}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          products={products}
          movements={movements}
          isLoading={dataLoading}
          onRestockProduct={handleRestockFromDashboard}
          onGoToMovements={() => setActivePage('movements')}
        />
      )}

      {activePage === 'inventory' && (
        <InventoryPage
          products={products}
          isLoading={dataLoading}
          onCreateProduct={handleCreateProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onQuickAdjust={handleQuickAdjust}
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {activePage === 'movements' && (
        <StockMovementsPage
          products={products}
          movements={movements}
          isLoading={dataLoading}
          preselectedProductId={preselectedProductId}
          onSubmitMovement={handleRecordMovement}
          onGoToInventory={() => setActivePage('inventory')}
        />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SmartStockApp />
    </ErrorBoundary>
  );
}
