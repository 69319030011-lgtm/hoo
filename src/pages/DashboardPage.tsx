import React, { useMemo } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Layers,
  Package,
  Plus,
} from 'lucide-react';
import {
  formatThaiShortDate,
  getStockStatus,
  getTodayIsoDate,
  offsetIsoDate,
  Product,
  StockMovement,
} from '../types/inventory';

interface DashboardPageProps {
  products: Product[];
  movements: StockMovement[];
  isLoading: boolean;
  onRestockProduct: (productId: string) => void;
  onGoToMovements: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  products,
  movements,
  isLoading,
  onRestockProduct,
  onGoToMovements,
}) => {
  const todayIso = getTodayIsoDate();

  const stats = useMemo(() => {
    const totalItems = products.length;
    const totalUnits = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const lowItems = products
      .filter((p) => Number(p.stock) <= Number(p.minStock))
      .sort((a, b) => Number(a.stock) - Number(b.stock));

    const todayMovements = movements.filter((m) => m.date === todayIso);
    const todayInCount = todayMovements.filter((m) => m.type === 'IN').length;
    const todayOutCount = todayMovements.filter((m) => m.type === 'OUT').length;

    return {
      totalItems,
      totalUnits,
      lowItems,
      todayTotal: todayMovements.length,
      todayInCount,
      todayOutCount,
    };
  }, [products, movements, todayIso]);

  const chartDays = useMemo(() => {
    const days: Array<{ iso: string; label: string; inQty: number; outQty: number }> = [];
    for (let i = -6; i <= 0; i++) {
      const iso = offsetIsoDate(i);
      const dayMovements = movements.filter((m) => m.date === iso);
      const inQty = dayMovements
        .filter((m) => m.type === 'IN')
        .reduce((sum, m) => sum + Number(m.qty || 0), 0);
      const outQty = dayMovements
        .filter((m) => m.type === 'OUT')
        .reduce((sum, m) => sum + Number(m.qty || 0), 0);
      days.push({
        iso,
        label: formatThaiShortDate(iso),
        inQty,
        outQty,
      });
    }
    return days;
  }, [movements]);

  const maxChartVal = useMemo(() => {
    return Math.max(...chartDays.flatMap((d) => [d.inQty, d.outQty]), 10);
  }, [chartDays]);

  return (
    <main className="flex-1 p-gutter-md sm:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* 4 Summary Metric Cards */}
      <section
        aria-label="สรุปตัวเลขสำคัญ"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch"
      >
        {/* Card 1: Total Products */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-body text-body-sm text-light-on-surface-variant">
              รายการสินค้าทั้งหมด
            </h2>
            <span className="w-9 h-9 rounded bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </span>
          </header>
          <div>
            {isLoading ? (
              <div className="h-8 w-16 rounded bg-light-surface-container animate-pulse" />
            ) : (
              <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {stats.totalItems.toLocaleString('en-US')}
              </p>
            )}
            <p className="font-label text-label-sm text-light-on-surface-variant">
              รายการที่เปิดใช้งาน
            </p>
          </div>
        </article>

        {/* Card 2: Total Units in Stock */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-body text-body-sm text-light-on-surface-variant">
              จำนวนชิ้นรวมในคลัง
            </h2>
            <span className="w-9 h-9 rounded bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </span>
          </header>
          <div>
            {isLoading ? (
              <div className="h-8 w-20 rounded bg-light-surface-container animate-pulse" />
            ) : (
              <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {stats.totalUnits.toLocaleString('en-US')}
              </p>
            )}
            <p className="font-label text-label-sm text-light-on-surface-variant">
              หน่วยนับรวมทุกหมวดหมู่
            </p>
          </div>
        </article>

        {/* Card 3: Low Stock Alerts */}
        <article className="bg-light-error-container border border-light-error rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-lg text-light-on-error-container">
              สินค้าใกล้หมด (Low Stock)
            </h2>
            <span className="w-9 h-9 rounded bg-light-error text-light-on-error inline-flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </header>
          <div>
            {isLoading ? (
              <div className="h-8 w-12 rounded bg-light-error/20 animate-pulse" />
            ) : (
              <p className="font-headline text-headline-lg text-light-on-error-container tabular-nums">
                {stats.lowItems.length.toLocaleString('en-US')}
              </p>
            )}
            <p className="font-label text-label-sm text-light-on-error-container">
              รายการที่ต้องสั่งซื้อเพิ่ม
            </p>
          </div>
        </article>

        {/* Card 4: Today's Movements */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-body text-body-sm text-light-on-surface-variant">
              รายการเข้า-ออกวันนี้
            </h2>
            <span className="w-9 h-9 rounded bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </span>
          </header>
          <div>
            {isLoading ? (
              <div className="h-8 w-14 rounded bg-light-surface-container animate-pulse" />
            ) : (
              <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {stats.todayTotal.toLocaleString('en-US')}
              </p>
            )}
            <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              รับเข้า {stats.todayInCount} • เบิกออก {stats.todayOutCount}
            </p>
          </div>
        </article>
      </section>

      {/* Main Grid: 7-Day Chart + Low Stock Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* 7-Day Stock In vs Stock Out Bar Chart (7 cols) */}
        <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">
                ความเคลื่อนไหวสินค้าย้อนหลัง 7 วัน
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                เปรียบเทียบจำนวนสินค้าเข้า (Stock In) และเบิกออก (Stock Out)
              </p>
            </div>
            <div className="flex items-center gap-gutter-md shrink-0">
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-3 h-3 rounded-sm bg-light-primary inline-block" />
                <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                  รับเข้า (In)
                </span>
              </span>
              <span className="inline-flex items-center gap-gutter-xs">
                <span className="w-3 h-3 rounded-sm bg-warning inline-block" />
                <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                  เบิกออก (Out)
                </span>
              </span>
            </div>
          </header>

          <div className="w-full pt-gutter-md">
            <div className="grid grid-cols-7 gap-gutter-sm sm:gap-gutter-md items-end h-60 border-b border-light-outline-variant pb-gutter-sm">
              {chartDays.map((d) => {
                const inPct = d.inQty > 0 ? Math.max(Math.round((d.inQty / maxChartVal) * 100), 6) : 2;
                const outPct =
                  d.outQty > 0 ? Math.max(Math.round((d.outQty / maxChartVal) * 100), 6) : 2;

                return (
                  <div
                    key={d.iso}
                    className="flex items-end justify-center gap-1 h-full group relative"
                    title={`${d.label}: รับเข้า ${d.inQty} / เบิกออก ${d.outQty}`}
                  >
                    <div
                      className={`w-3 sm:w-5 rounded-t transition-opacity duration-100 group-hover:opacity-85 ${
                        d.inQty > 0 ? 'bg-light-primary' : 'bg-light-outline-variant/50'
                      }`}
                      style={{ height: `${inPct}%` }}
                      aria-label={`${d.label} รับเข้า ${d.inQty}`}
                    />
                    <div
                      className={`w-3 sm:w-5 rounded-t transition-opacity duration-100 group-hover:opacity-85 ${
                        d.outQty > 0 ? 'bg-warning' : 'bg-light-outline-variant/50'
                      }`}
                      style={{ height: `${outPct}%` }}
                      aria-label={`${d.label} เบิกออก ${d.outQty}`}
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-7 gap-gutter-sm sm:gap-gutter-md pt-gutter-xs text-center">
              {chartDays.map((d) => (
                <div key={d.iso} className="flex flex-col items-center">
                  <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                    {d.label}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface tabular-nums hidden sm:inline">
                    {d.inQty}/{d.outQty}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Low Stock Alerts Panel (5 cols) */}
        <article className="lg:col-span-5 bg-light-surface-container-lowest border border-light-error rounded-md overflow-hidden flex flex-col">
          <header className="bg-light-error-container px-gutter-lg py-gutter-md border-b border-light-error flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <AlertOctagon className="w-5 h-5 text-light-on-error-container shrink-0" />
              <div>
                <h2 className="font-title text-title-md text-light-on-error-container">
                  แจ้งเตือนสินค้าใกล้หมด
                </h2>
                <p className="font-label text-label-sm text-light-on-error-container">
                  จำนวนคงเหลือ &lt;= จุดสั่งซื้อขั้นต่ำ (Min Stock)
                </p>
              </div>
            </div>
          </header>

          {isLoading ? (
            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-14 rounded bg-light-surface-container animate-pulse" />
              ))}
            </div>
          ) : stats.lowItems.length === 0 ? (
            <div className="p-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
              ไม่มีสินค้าใกล้หมดในขณะนี้ สต็อกทุกรายการอยู่ในเกณฑ์ปกติ
            </div>
          ) : (
            <ul className="divide-y divide-light-outline-variant">
              {stats.lowItems.map((item) => {
                const status = getStockStatus(item);
                const isOut = status === 'OUT';
                return (
                  <li
                    key={item.id}
                    className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low transition-colors duration-100"
                  >
                    <div className="min-w-0 flex flex-col gap-gutter-xs">
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {item.sku}
                        </span>
                        <span
                          className={`inline-flex items-center px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                            isOut
                              ? 'bg-light-error text-light-on-error'
                              : 'bg-light-error-container text-light-on-error-container'
                          }`}
                        >
                          {isOut ? 'หมดสต็อก' : 'ใกล้หมด'}
                        </span>
                      </div>
                      <p className="font-label text-label-lg text-light-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                        คงเหลือ{' '}
                        <strong className="text-light-error">
                          {item.stock.toLocaleString('en-US')}
                        </strong>{' '}
                        / ขั้นต่ำ {item.minStock.toLocaleString('en-US')} {item.unit}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRestockProduct(item.id)}
                      className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-[36px] rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors duration-100 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>รับเข้า</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <footer className="p-gutter-md bg-light-surface-container-low border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              อัปเดตอัตโนมัติจากคลังสินค้า
            </span>
            <button
              type="button"
              onClick={onGoToMovements}
              className="inline-flex items-center gap-gutter-xs text-light-primary hover:underline font-label text-label-sm whitespace-nowrap"
            >
              <span>บันทึกรับเข้าทันที</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </footer>
        </article>
      </section>
    </main>
  );
};
