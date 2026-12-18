import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react';
import {
  FIELD_LIMITS,
  getTodayIsoDate,
  MovementInput,
  MovementType,
  Product,
  StockMovement,
} from '../types/inventory';

interface StockMovementsPageProps {
  products: Product[];
  movements: StockMovement[];
  isLoading: boolean;
  preselectedProductId: string | null;
  onSubmitMovement: (input: MovementInput) => Promise<void>;
  onGoToInventory: () => void;
}

export const StockMovementsPage: React.FC<StockMovementsPageProps> = ({
  products,
  movements,
  isLoading,
  preselectedProductId,
  onSubmitMovement,
  onGoToInventory,
}) => {
  const [movementType, setMovementType] = useState<MovementType>('IN');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [qty, setQty] = useState<number>(10);
  const [date, setDate] = useState<string>(getTodayIsoDate());
  const [note, setNote] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [historyFilter, setHistoryFilter] = useState<'ALL' | MovementType>('ALL');

  useEffect(() => {
    if (preselectedProductId && products.some((p) => p.id === preselectedProductId)) {
      setSelectedProductId(preselectedProductId);
      setMovementType('IN');
      setErrorMsg(null);
      return;
    }
    if ((!selectedProductId || !products.some((p) => p.id === selectedProductId)) && products.length > 0) {
      setSelectedProductId(products[0].id);
    }
  }, [preselectedProductId, products, selectedProductId]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const filteredMovements = useMemo(() => {
    if (historyFilter === 'ALL') return movements;
    return movements.filter((m) => m.type === historyFilter);
  }, [movements, historyFilter]);

  const handleTypeSwitch = (nextType: MovementType) => {
    setMovementType(nextType);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedProduct) {
      setErrorMsg('กรุณาเลือกสินค้าที่ต้องการทำรายการ');
      return;
    }

    const intQty = Math.trunc(Number(qty) || 0);
    if (intQty < 1) {
      setErrorMsg('จำนวนต้องมากกว่าหรือเท่ากับ 1');
      return;
    }

    if (movementType === 'OUT' && selectedProduct.stock - intQty < 0) {
      setErrorMsg(
        `ไม่สามารถเบิกออก ${intQty} ${selectedProduct.unit} ได้ เนื่องจากคงเหลือเพียง ${selectedProduct.stock} ${selectedProduct.unit}`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitMovement({
        productId: selectedProduct.id,
        type: movementType,
        qty: intQty,
        date,
        note,
      });
      setNote('');
      setSuccessMsg(
        movementType === 'IN'
          ? `บันทึกรับเข้า ${selectedProduct.name} จำนวน ${intQty} ${selectedProduct.unit} เรียบร้อยแล้ว`
          : `บันทึกเบิกออก ${selectedProduct.name} จำนวน ${intQty} ${selectedProduct.unit} เรียบร้อยแล้ว`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถบันทึกรายการได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* Left: Stock In / Out Form (5 cols) */}
      <section className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <header>
          <h2 className="font-title text-title-md text-light-on-surface">
            บันทึกรายการเคลื่อนไหว
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            เลือกประเภทและระบุจำนวนเพื่อปรับสต็อกทันที
          </p>
        </header>

        {/* Movement Type Toggle */}
        <div className="grid grid-cols-2 gap-gutter-sm p-1 bg-light-surface-container-low rounded border border-light-outline-variant">
          <button
            type="button"
            onClick={() => handleTypeSwitch('IN')}
            className={`py-gutter-sm px-gutter-md min-h-[42px] rounded font-label text-label-lg flex items-center justify-center gap-gutter-xs transition-colors duration-100 whitespace-nowrap ${
              movementType === 'IN'
                ? 'bg-success text-on-success'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4 shrink-0" />
            <span>รับเข้า (In)</span>
          </button>

          <button
            type="button"
            onClick={() => handleTypeSwitch('OUT')}
            className={`py-gutter-sm px-gutter-md min-h-[42px] rounded font-label text-label-lg flex items-center justify-center gap-gutter-xs transition-colors duration-100 whitespace-nowrap ${
              movementType === 'OUT'
                ? 'bg-light-error text-light-on-error'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <ArrowUpRight className="w-4 h-4 shrink-0" />
            <span>เบิกออก (Out)</span>
          </button>
        </div>

        {products.length === 0 && !isLoading ? (
          <div className="p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              ยังไม่มีสินค้าในคลัง กรุณาเพิ่มสินค้าก่อนบันทึกรับเข้า-เบิกออก
            </p>
            <button
              type="button"
              onClick={onGoToInventory}
              className="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
            >
              ไปที่หน้ารายการสินค้า
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">
                เลือกสินค้า *
              </span>
              <select
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                disabled={products.length === 0}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} (คงเหลือ {p.stock} {p.unit})
                  </option>
                ))}
              </select>
              {selectedProduct && (
                <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                  คงเหลือปัจจุบัน:{' '}
                  <strong
                    className={
                      selectedProduct.stock <= selectedProduct.minStock
                        ? 'text-light-error'
                        : 'text-light-on-surface'
                    }
                  >
                    {selectedProduct.stock.toLocaleString('en-US')} {selectedProduct.unit}
                  </strong>{' '}
                  (ขั้นต่ำ {selectedProduct.minStock.toLocaleString('en-US')} {selectedProduct.unit})
                </span>
              )}
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface">จำนวน *</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={qty}
                  onChange={(e) => {
                    setQty(Math.max(1, Math.trunc(Number(e.target.value) || 1)));
                    setErrorMsg(null);
                  }}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface">
                  วันที่ทำรายการ *
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">หมายเหตุ</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น รับเข้าจากซัพพลายเออร์ หรือ เบิกใช้แผนกบัญชี"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>

            {errorMsg && (
              <div
                role="alert"
                className="p-gutter-sm rounded bg-light-error-container text-light-on-error-container font-label text-label-sm"
              >
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-gutter-sm rounded bg-success-container text-on-success-container font-label text-label-sm flex items-center gap-gutter-xs"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !selectedProduct}
              className="w-full inline-flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-lg min-h-[44px] rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-lg transition-colors duration-100"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isSubmitting
                  ? 'กำลังบันทึก...'
                  : movementType === 'IN'
                  ? 'บันทึกรับสินค้าเข้า'
                  : 'บันทึกเบิกสินค้าออก'}
              </span>
            </button>
          </form>
        )}
      </section>

      {/* Right: Movement History Table (7 cols) */}
      <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col">
        <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-md text-light-on-surface">
              ประวัติการเคลื่อนไหวทั้งหมด
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              เรียงจากรายการล่าสุดไปเก่าสุด
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-light-surface-container-low rounded border border-light-outline-variant self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setHistoryFilter('ALL')}
              className={`px-gutter-sm py-1 rounded font-label text-label-sm transition-colors whitespace-nowrap ${
                historyFilter === 'ALL'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-xs'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              ทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter('IN')}
              className={`px-gutter-sm py-1 rounded font-label text-label-sm transition-colors whitespace-nowrap ${
                historyFilter === 'IN'
                  ? 'bg-success-container text-on-success-container'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              รับเข้า
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter('OUT')}
              className={`px-gutter-sm py-1 rounded font-label text-label-sm transition-colors whitespace-nowrap ${
                historyFilter === 'OUT'
                  ? 'bg-light-error-container text-light-on-error-container'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              เบิกออก
            </button>
          </div>
        </header>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  วันที่
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  ประเภท
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  สินค้า
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant text-right"
                >
                  จำนวน
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant text-right"
                >
                  คงเหลือ
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface-variant"
                >
                  หมายเหตุ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {isLoading ? (
                [1, 2, 3, 4].map((n) => (
                  <tr key={n}>
                    <td colSpan={6} className="px-gutter-md py-gutter-md">
                      <div className="h-6 rounded bg-light-surface-container animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredMovements.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    ยังไม่มีประวัติการเคลื่อนไหวในหมวดที่เลือก
                  </td>
                </tr>
              ) : (
                filteredMovements.map((m) => {
                  const isIn = m.type === 'IN';
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-light-surface-container-low transition-colors duration-100"
                    >
                      <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {m.date}
                      </td>
                      <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                        {isIn ? (
                          <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                            รับเข้า
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                            เบิกออก
                          </span>
                        )}
                      </td>
                      <td className="px-gutter-md py-gutter-md">
                        <div className="flex flex-col">
                          <span className="font-label text-label-lg text-light-on-surface">
                            {m.productName}
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            {m.sku}
                          </span>
                        </div>
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                        <span
                          className={`font-label text-label-lg tabular-nums ${
                            isIn ? 'text-success' : 'text-light-error'
                          }`}
                        >
                          {isIn ? `+${m.qty}` : `-${m.qty}`} {m.unit}
                        </span>
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right font-body text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">
                        {m.balanceAfter.toLocaleString('en-US')} {m.unit}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface-variant">
                        {m.note}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
