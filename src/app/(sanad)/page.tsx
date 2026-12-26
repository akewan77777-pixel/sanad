import type { Metadata } from 'next';
import { BRAND } from '../../lib/brand';
import { SanadAuth } from '@/components/sanad/auth';

export const metadata: Metadata = {
  title: { absolute: BRAND.fullName },
  description: `${BRAND.name} — محاضراتك وملخصاتك واختباراتك في مكان واحد.`,
};

/* The door. Prerendered like the old screen was, so the first paint is instant;
   an existing session is detected on the client and redirected from there. */
export default function Page() {
  return <SanadAuth />;
}
