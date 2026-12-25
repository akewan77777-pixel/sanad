'use client';

import { Mark } from '../brand';

/** The calculator launcher carries the app mark. */
export function CalcMark({ size = 24, className }: { size?: number; className?: string }) {
  return <Mark size={size} className={className} breathe={false} />;
}
