import { redirect } from 'next/navigation';
import { who } from './perms';

/**
 * Every screen under /manage calls this before it reads a row. The layout also
 * redirects, but a layout cannot stop the page component from rendering, so the
 * check has to sit where the data is read. Anonymous: sent to the door.
 */
export async function guardManage() {
  const me = await who();
  if (!me) redirect('/');
  return me;
}
