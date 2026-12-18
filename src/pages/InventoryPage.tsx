import React, { useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  Minus,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  getStockStatus,
  Product,
  PRODUCT_CATEGORIES,
  ProductCategory,
  ProductInput,
  StockStatus,
} from '../types/inventory';

interface InventoryPageProps {
  products: Product[];
  isLoading: boolean;
  onCreateProduct: (input: ProductInput) => Promise<void>;
  onUpdateProduct: (productId: string, input: ProductInput) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onQuickAdjust: (product: Product, delta: 1 | -1) => Promise<void>;
  onLoadSampleData?: () => Promise<void>;
}

const EMPTY_FORM: ProductInput = {
  sku: '',
  name: '',
  category: PRODUCT_CATEGORIES[0],
  stock: 0,
  unit: 'ชิ้น',
  minStock: 5,
  note: '',
};

export const InventoryPage: React.FC<InventoryPageProps> = ({
  products,
  isLoading,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onQuickAdjust,
  onLoadSampleData,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ProductCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StockStatus>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formState, setFormState] = useState<ProductInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modalOpen && !isSubmitting) setModalOpen(false);
        if (confirmDeleteItem && !isDeleting) setConfirmDeleteItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, isSubmitting, confirmDeleteItem, isDeleting]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'ALL' || item.category === categoryFilter;
      const matchSt = statusFilter === 'ALL' || getStockStatus(item) === statusFilter;
      return matchQ && matchCat && matchSt;
    });
  }, [products, searchQuery, categoryFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormState(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: Product) => {
    setEditingProduct(item);
    setFormState({
      sku: item.sku,
      name: item.name,
      category: item.category,
      stock: item.stock,
      unit: item.unit,
      minStock: item.minStock,
      note: item.note,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, formState);
      } else {
        await onCreateProduct(formState);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลสินค้าได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAdjust = async (item: Product, delta: 1 | -1) => {
    if (delta === -1 && item.stock <= 0) return;
    setActionError(null);
    setAdjustingId(item.id);
    try {
      await onQuickAdjust(item, delta);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'ไม่สามารถปรับสต็อกได้');
    } finally {
      setAdjustingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await onDeleteProduct(confirmDeleteItem.id);
      setConfirmDeleteItem(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'ไม่สามารถลบสินค้าได้');
    } finally {
      setIsDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
  };

  return (
    <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Toolbar: Search + Filters + Add Button */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-gutter-md">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
          {/* Search */}
          <label className="relative block">
            <span className="sr-only">ค้นหาสินค้า</span>
            <span
              className="absolute inset-y-0 left-0 pl-gutter-md flex items-center pointer-events-none text-light-on-surface-variant"
              aria-hidden="true"
            >
              <Search className="w-4 h-4" />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า หรือรหัส SKU..."
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ProductCategory)}
            aria-label="กรองตามหมวดหมู่"
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="ALL">หมวดหมู่: ทั้งหมด</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | StockStatus)}
            aria-label="กรองตามสถานะ"
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="ALL">สถานะ: ทั้งหมด</option>
            <option value="NORMAL">ปกติ</option>
            <option value="LOW">ใกล้หมด</option>
            <option value="OUT">หมดสต็อก</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[42px] rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-100 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span className="font-label text-label-lg">เพิ่มสินค้าใหม่</span>
        </button>
      </section>

      {actionError && (
        <div
          role="alert"
          className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-error/30 font-label text-label-sm flex items-center justify-between gap-gutter-sm"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="p-1 rounded hover:bg-light-error/10"
            aria-label="ปิดข้อความแจ้งเตือน"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Inventory Data Table */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  รหัสสินค้า (SKU)
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  ชื่อสินค้า / หมายเหตุ
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  หมวดหมู่
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant text-right"
                >
                  คงเหลือ
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant text-right"
                >
                  จุดแจ้งเตือน (Min)
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  สถานะ
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant text-right"
                >
                  รับเข้า / เบิกออก / จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {isLoading ? (
                [1, 2, 3, 4, 5].map((n) => (
                  <tr key={n}>
                    <td colSpan={7} className="px-gutter-md py-gutter-md">
                      <div className="h-6 rounded bg-light-surface-container animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-gutter-lg py-gutter-xl text-center">
                    <div className="flex flex-col items-center gap-gutter-sm">
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {products.length === 0
                          ? 'ยังไม่มีรายการสินค้าในคลัง'
                          : 'ไม่พบสินค้าที่ค้นหา ลองเปลี่ยนคำค้นหรือตัวกรอง'}
                      </p>
                      <div className="flex items-center gap-gutter-sm flex-wrap justify-center">
                        {products.length > 0 ? (
                          <button
                            type="button"
                            onClick={clearFilters}
                            className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm"
                          >
                            ล้างตัวกรองทั้งหมด
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={openCreateModal}
                              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
                            >
                              <PackagePlus className="w-4 h-4" />
                              <span>เพิ่มสินค้าแรก</span>
                            </button>
                            {onLoadSampleData && (
                              <button
                                type="button"
                                onClick={onLoadSampleData}
                                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm"
                              >
                                โหลดสินค้าตัวอย่าง
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((item) => {
                  const status = getStockStatus(item);
                  const isBusy = adjustingId === item.id;
                  let rowBg = 'hover:bg-light-surface-container-low';
                  let badge = (
                    <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap">
                      ปกติ
                    </span>
                  );

                  if (status === 'LOW') {
                    rowBg = 'bg-light-error-container/25 hover:bg-light-error-container/40';
                    badge = (
                      <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm whitespace-nowrap">
                        ใกล้หมด
                      </span>
                    );
                  } else if (status === 'OUT') {
                    rowBg = 'bg-light-error-container/35 hover:bg-light-error-container/50';
                    badge = (
                      <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-error text-light-on-error font-label text-label-sm whitespace-nowrap">
                        หมดสต็อก
                      </span>
                    );
                  }

                  return (
                    <tr key={item.id} className={`${rowBg} transition-colors duration-100`}>
                      <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-gutter-md py-gutter-md">
                        <div className="flex flex-col">
                          <span className="font-label text-label-lg text-light-on-surface">
                            {item.name}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {item.note || '-'}
                          </span>
                        </div>
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right font-label text-label-lg text-light-on-surface tabular-nums whitespace-nowrap">
                        {item.stock.toLocaleString('en-US')} {item.unit}
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {item.minStock.toLocaleString('en-US')} {item.unit}
                      </td>
                      <td className="px-gutter-md py-gutter-md">{badge}</td>
                      <td className="px-gutter-md py-gutter-md">
                        <div className="flex items-center justify-end gap-gutter-xs">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickAdjust(item, 1)}
                            title="รับเข้า (+1)"
                            aria-label={`รับเข้า ${item.name}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded bg-success-container text-on-success-container hover:opacity-85 disabled:opacity-50 transition-opacity"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || item.stock <= 0}
                            onClick={() => handleQuickAdjust(item, -1)}
                            title="เบิกออก (-1)"
                            aria-label={`เบิกออก ${item.name}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded bg-warning-container text-on-warning-container hover:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="แก้ไข"
                            aria-label={`แก้ไข ${item.name}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteItem(item)}
                            title="ลบ"
                            aria-label={`ลบ ${item.name}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-error hover:border-light-error transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="px-gutter-md py-gutter-sm bg-light-surface-container-low border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
            แสดง {filteredProducts.length.toLocaleString('en-US')} จาก{' '}
            {products.length.toLocaleString('en-US')} รายการ
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            กดปุ่ม + หรือ - เพื่อปรับสต็อกทันที
          </span>
        </footer>
      </section>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-inverse-surface/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          onClick={() => {
            if (!isSubmitting) setModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
              <h2 id="product-modal-title" className="font-title text-title-md text-light-on-surface">
                {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่'}
              </h2>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setModalOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="p-gutter-xs rounded text-light-on-surface-variant hover:bg-light-surface-container-low min-h-[36px] min-w-[36px] inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <form onSubmit={handleSave} className="p-gutter-lg flex flex-col gap-gutter-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    รหัสสินค้า (SKU) *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.SKU_MAX}
                    value={formState.sku}
                    onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                    placeholder="เช่น SKU-1008"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    หมวดหมู่ *
                  </span>
                  <select
                    value={formState.category}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        category: e.target.value as ProductCategory,
                      })
                    }
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface">
                  ชื่อสินค้า *
                </span>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="ระบุชื่อสินค้า"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    จำนวนคงเหลือ *
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={formState.stock}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        stock: Math.max(0, Math.trunc(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    หน่วยนับ *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.UNIT_MAX}
                    value={formState.unit}
                    onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                    placeholder="ชิ้น / กล่อง"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    จุดแจ้งเตือน (Min) *
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={formState.minStock}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        minStock: Math.max(0, Math.trunc(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface">หมายเหตุ</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.NOTE_MAX}
                  value={formState.note}
                  onChange={(e) => setFormState({ ...formState, note: e.target.value })}
                  placeholder="เช่น ตำแหน่งชั้นวาง หรือชื่อซัพพลายเออร์"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>

              {formError && (
                <div
                  role="alert"
                  className="p-gutter-sm rounded bg-light-error-container text-light-on-error-container font-label text-label-sm"
                >
                  {formError}
                </div>
              )}

              <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm min-h-[40px] rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-[40px] rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSubmitting ? 'กำลังบันทึก...' : 'บันทึกสินค้า'}</span>
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-inverse-surface/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={() => {
            if (!isDeleting) setConfirmDeleteItem(null);
          }}
        >
          <div
            className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-lg p-gutter-lg flex flex-col gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-modal-title" className="font-title text-title-md text-light-on-surface">
              ยืนยันการลบสินค้า
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              ต้องการลบ{' '}
              <strong className="text-light-on-surface">
                {confirmDeleteItem.sku} — {confirmDeleteItem.name}
              </strong>{' '}
              ออกจากคลังสินค้าใช่หรือไม่?
            </p>
            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteItem(null)}
                className="px-gutter-md py-gutter-sm min-h-[40px] rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-error text-light-on-error hover:opacity-90 disabled:opacity-60 font-label text-label-lg"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isDeleting ? 'กำลังลบ...' : 'ลบสินค้า'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
