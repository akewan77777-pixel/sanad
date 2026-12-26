import { redirect } from 'next/navigation';
import { SetupOwner } from '@/components/setup-owner';
import { needsFirstOwner } from '@/lib/bootstrap';
import { BRAND } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata = { title: `أول حساب أدمن · ${BRAND.name}`, robots: { index: false, follow: false } };

/** Reachable only while the database has no admin; afterwards it redirects to the door. */
export default async function Page() {
  if (!(await needsFirstOwner())) redirect('/');
  return <SetupOwner />;
}
