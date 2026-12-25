'use client';

import { m } from '../../components/motion-lite';

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <m.div
      initial={false}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </m.div>
  );
}
