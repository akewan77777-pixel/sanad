'use client';

import { Component, type ReactNode } from 'react';

/** Keeps one broken card from turning the whole screen black. */
export class SafeCard extends Component<{ children: ReactNode; label?: string }, { failed: boolean; message: string }> {
  state = { failed: false, message: '' };

  static getDerivedStateFromError(error: unknown) {
    return { failed: true, message: error instanceof Error ? error.message : 'خطأ غير متوقع' };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="rounded-2xl bg-rose-500/10 px-3.5 py-3 text-[11.5px] leading-6 text-rose-200">
          حصل خطأ في {this.props.label ?? 'الجزء ده'}: {this.state.message}. جرّب تحديث الصفحة أو استخدم ملف أصغر.
        </div>
      );
    }
    return this.props.children;
  }
}
