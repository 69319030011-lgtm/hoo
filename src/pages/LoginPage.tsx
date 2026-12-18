import React from 'react';
import {
  BellRing,
  Boxes,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';

interface LoginPageProps {
  onGoogleLogin: () => Promise<void>;
  onDemoLogin: () => void;
  isSigningIn: boolean;
  authError: string | null;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onGoogleLogin,
  onDemoLogin,
  isSigningIn,
  authError,
}) => {
  return (
    <div className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col justify-between p-gutter-md sm:p-gutter-lg">
      <main className="flex-1 flex items-center justify-center">
        <section className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          {/* Brand Header */}
          <header className="flex flex-col items-center text-center gap-gutter-md">
            <div className="w-14 h-14 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
              <Boxes className="w-7 h-7" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                SmartStock
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                ระบบเช็กสต็อกสินค้าและติดตามการรับเข้า-เบิกออกแบบเรียลไทม์
              </p>
            </div>
          </header>

          {/* Value Highlights */}
          <ul className="bg-light-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-sm border border-light-outline-variant">
            <li className="flex items-center gap-gutter-sm">
              <ShieldCheck className="w-4 h-4 text-light-primary shrink-0" />
              <span className="font-body text-body-sm text-light-on-surface">
                ยืนยันตัวตนปลอดภัยด้วยบัญชี Google (Firebase Auth)
              </span>
            </li>
            <li className="flex items-center gap-gutter-sm">
              <BellRing className="w-4 h-4 text-light-error shrink-0" />
              <span className="font-body text-body-sm text-light-on-surface">
                แจ้งเตือนสินค้าใกล้หมดอัตโนมัติทันทีที่ต่ำกว่าจุดสั่งซื้อ
              </span>
            </li>
            <li className="flex items-center gap-gutter-sm">
              <RefreshCw className="w-4 h-4 text-success shrink-0" />
              <span className="font-body text-body-sm text-light-on-surface">
                อัปเดตยอดคงเหลือในคลังและประวัติย้อนหลังแบบเรียลไทม์
              </span>
            </li>
          </ul>

          {/* Error Banner */}
          {authError && (
            <div
              role="alert"
              className="p-gutter-sm rounded bg-light-error-container text-light-on-error-container font-label text-label-sm border border-light-error/30"
            >
              {authError}
            </div>
          )}

          {/* Google Login Action */}
          <div className="flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={onGoogleLogin}
              disabled={isSigningIn}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-65 disabled:cursor-wait transition-colors duration-100 shadow-sm whitespace-nowrap"
            >
              {isSigningIn ? (
                <Loader2 className="w-5 h-5 animate-spin shrink-0" />
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#FFFFFF"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
              )}
              <span className="font-label text-label-lg">
                {isSigningIn
                  ? 'กำลังเข้าสู่ระบบ...'
                  : 'เข้าสู่ระบบด้วย Google Account'}
              </span>
            </button>

            <button
              type="button"
              onClick={onDemoLogin}
              disabled={isSigningIn}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[42px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-100 font-label text-label-sm whitespace-nowrap"
            >
              <span>ทดลองใช้งานทันที (โหมด Demo ไม่ต้องล็อกอิน)</span>
            </button>

            <p className="font-body text-body-sm text-light-on-surface-variant text-center mt-1">
              รองรับบัญชี Gmail และ Google Workspace ขององค์กร
            </p>
          </div>

          {/* Firebase Config Status */}
          <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              สถานะการเชื่อมต่อ
            </span>
            {isFirebaseConfigured ? (
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="font-label text-label-sm">เชื่อมต่อ Firebase แล้ว</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
                <Database className="w-3.5 h-3.5 shrink-0" />
                <span className="font-label text-label-sm">โหมดทดลองใช้งาน (Demo)</span>
              </span>
            )}
          </div>
        </section>
      </main>

      <footer className="text-center py-gutter-md">
        <p className="font-label text-label-sm text-light-on-surface-variant">
          SmartStock Inventory System • เชื่อมต่อ Firebase Firestore &amp; Authentication
        </p>
      </footer>
    </div>
  );
};
