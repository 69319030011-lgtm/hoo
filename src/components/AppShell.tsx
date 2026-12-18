import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Boxes,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  X,
} from 'lucide-react';
import { AppPage, AppUser, DataMode } from '../types/inventory';

interface AppShellProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  user: AppUser;
  dataMode: DataMode;
  lowStockCount: number;
  onLogout: () => void;
  children: React.ReactNode;
}

const PAGE_META: Record<AppPage, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'แดชบอร์ดสรุปภาพรวม',
    subtitle: 'ภาพรวมสต็อกสินค้าและรายการเคลื่อนไหวล่าสุด',
  },
  inventory: {
    title: 'จัดการรายการสินค้า',
    subtitle: 'เพิ่ม แก้ไข ลบ และปรับยอดรับเข้า-เบิกออกได้ทันที',
  },
  movements: {
    title: 'บันทึกเข้า-ออกและประวัติ',
    subtitle: 'อัปเดตยอดคงเหลืออัตโนมัติ พร้อมตรวจสอบการเบิกเกินสต็อก',
  },
};

export const AppShell: React.FC<AppShellProps> = ({
  activePage,
  onNavigate,
  user,
  dataMode,
  lowStockCount,
  onLogout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const meta = PAGE_META[activePage];

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-light-inverse-surface/40 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Shared Sidebar */}
      <aside
        aria-label="แถบนำทางหลัก"
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-light-surface-container-lowest border-r border-light-outline-variant flex flex-col justify-between min-h-screen transform transition-transform duration-200 ease-out shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-lg">
          {/* Brand */}
          <div className="flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-gutter-sm text-left rounded focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Boxes className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-md text-light-on-surface whitespace-nowrap">
                  SmartStock
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  ระบบจัดการคลังสินค้า
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="ปิดเมนู"
              className="lg:hidden p-gutter-xs rounded text-light-on-surface-variant hover:bg-light-surface-container-low min-h-[40px] min-w-[40px] inline-flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="เมนูหลัก" className="flex flex-col gap-gutter-xs">
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              aria-current={activePage === 'dashboard' ? 'page' : undefined}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded transition-colors duration-100 whitespace-nowrap text-left ${
                activePage === 'dashboard'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span className="font-label text-label-lg">แดชบอร์ด</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('inventory')}
              aria-current={activePage === 'inventory' ? 'page' : undefined}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded transition-colors duration-100 whitespace-nowrap text-left ${
                activePage === 'inventory'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span className="font-label text-label-lg">รายการสินค้า</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('movements')}
              aria-current={activePage === 'movements' ? 'page' : undefined}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded transition-colors duration-100 whitespace-nowrap text-left ${
                activePage === 'movements'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              <span className="font-label text-label-lg">บันทึกเข้า-ออก</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-gutter-lg border-t border-light-outline-variant flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => handleNavClick('inventory')}
            className="flex items-center justify-between gap-gutter-sm text-left hover:opacity-85 transition-opacity"
          >
            <span className="font-label text-label-sm text-light-on-surface-variant">
              สินค้าใกล้หมด
            </span>
            <span className="inline-flex items-center justify-center min-w-6 h-6 px-gutter-xs rounded-full bg-light-error text-light-on-error font-label text-label-sm tabular-nums">
              {lowStockCount.toLocaleString('en-US')}
            </span>
          </button>

          <div className="flex items-center gap-gutter-xs text-light-on-surface-variant">
            <Database className="w-3.5 h-3.5 shrink-0 text-light-primary" />
            <span className="font-label text-label-sm">
              {dataMode === 'firebase'
                ? 'Firestore Sync: พร้อมใช้งาน'
                : 'Demo Mode: บันทึกในเครื่อง'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Shared Top Header */}
        <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนู"
              className="lg:hidden p-gutter-sm min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-headline-md text-light-on-surface truncate">
                {meta.title}
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant hidden sm:block truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          {/* User Profile & Logout (Top-Right) */}
          <div className="flex items-center gap-gutter-md shrink-0">
            <div className="flex items-center gap-gutter-sm">
              {user.photoURL && !avatarFailed ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-sm shrink-0">
                  {user.initials}
                </div>
              )}
              <div className="hidden sm:flex flex-col text-left max-w-[200px]">
                <span className="font-label text-label-lg text-light-on-surface truncate">
                  {user.displayName}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant truncate">
                  {user.email}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[40px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-error-container hover:text-light-on-error-container hover:border-light-error transition-colors duration-100 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="font-label text-label-sm hidden sm:inline">ออกจากระบบ</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        {children}
      </div>
    </div>
  );
};
