import type { Metadata } from 'next';
import { SanadAuth } from '@/components/sanad/auth';

export const metadata: Metadata = {
  title: 'سند',
  description: 'منصة سند — محاضراتك وملخصاتك واختباراتك في مكان واحد.',
};

/* The door. Prerendered like the old screen was, so the first paint is instant;
   an existing session is detected on the client and redirected from there. */
export default function Page() {
  return <SanadAuth />;
}
