import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบ',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('SmartStock ErrorBoundary:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      let friendlyText = 'ไม่สามารถโหลดหรืออัปเดตข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText = 'บัญชีของคุณไม่มีสิทธิ์เข้าถึงข้อมูลส่วนนี้ หรือเซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendlyText = 'การใช้งานฐานข้อมูลเกินโควต้าประจำวันชั่วคราว กรุณาลองใหม่ในภายหลัง';
      }

      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-gutter-lg">
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-error rounded-lg p-gutter-xl flex flex-col items-center text-center gap-gutter-md shadow-sm">
            <div className="w-12 h-12 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                เกิดข้อผิดพลาดในระบบ
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {friendlyText}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>โหลดหน้าใหม่</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
