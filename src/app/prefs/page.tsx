import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { BRAND } from '@/lib/brand';
import { ChevronLeft } from 'lucide-react';
import { getSessionUser } from '@/lib/session';
import { one } from '@/lib/db';
import { IdentityForm, PasswordForm, ThemeForm, SignOutForm } from '@/components/sanad-prefs/forms';
import '../manage.css';

export const dynamic = 'force-dynamic';

/** إعدادات الطالب في سند: أربعة أشياء، وكل واحدة ليها شغل حقيقي على صفّه هو. */
export default async function Page() {
  const user = await getSessionUser();
  if (!user) redirect('/');

  const row = await one<{ full_name: string; has_photo: boolean }>(
    `select full_name, (avatar_data is not null) as has_photo from commerce.users where id = $1`,
    [user.id],
  ).catch(() => null);
  const theme = (await cookies()).get('c1_theme')?.value === 'light' ? 'light' : 'dark';

  return (
    <div className="sx" data-variant="b">
      <div className="sx-glow" aria-hidden />
      <div className="sx-wrap">
        <header className="sx-head">
          <a className="sx-brand" href="/home">
            <b>{BRAND.name}</b>
            <span>الإعدادات</span>
            <ChevronLeft size={15} strokeWidth={2} />
          </a>
        </header>

        <h1 className="sx-title">إعداداتك</h1>
        <p className="sx-sub">أربع حاجات بس: اسمك وصورتك، كلمة المرور، الوضع الليلي، والخروج.</p>

        <div className="sx-section">
          <IdentityForm name={row?.full_name ?? user.full_name} hasPhoto={!!row?.has_photo} photoUrl={`/api/profile/${user.id}/avatar`} />
        </div>

        <div className="sx-section">
          <PasswordForm />
        </div>

        <div className="sx-section">
          <div className="sx-panel">
            <ThemeForm theme={theme} />
            <SignOutForm />
          </div>
        </div>

        <div className="sx-spacer" />
      </div>
    </div>
  );
}
