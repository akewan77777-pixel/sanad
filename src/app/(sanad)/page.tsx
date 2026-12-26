import type { Metadata } from 'next';
import { BRAND } from '../../lib/brand';
import { SanadAuth } from '@/components/sanad/auth';
import { needsFirstOwner } from '@/lib/bootstrap';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: { absolute: BRAND.fullName },
  description: `${BRAND.name} — محاضراتك وملخصاتك واختباراتك في مكان واحد.`,
};

/* The door. Prerendered like the old screen was, so the first paint is instant;
   an existing session is detected on the client and redirected from there. */
export const dynamic = 'force-dynamic';

export default async function Page() {
  // An install with no admin has nobody who can run it, so the door sends the
  // first visitor to create the owner instead of offering a student sign-up.
  if (await needsFirstOwner()) redirect('/setup');
  return <SanadAuth />;
}
