import { redirect } from 'next/navigation';
import { who } from '@/lib/manage/perms';
import '../manage.css';

export const metadata = { title: 'الإدارة · سند' };
export const dynamic = 'force-dynamic';

/**
 * The panel is for admins only, and the check is here so every screen under
 * /manage inherits it. Before this, /manage answered 200 to a visitor with no
 * session and rendered the shell and the empty states: on an empty database that
 * showed nothing, but with real rows it would have shown them to anyone with the
 * URL. A permission on the buttons is not a permission on the page.
 */
export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  const me = await who();
  if (!me) redirect('/');
  return children;
}
