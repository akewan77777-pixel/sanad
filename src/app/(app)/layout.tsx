import { requireUser } from '../../lib/session';
import { one } from '../../lib/db';
import { AppShell } from '../../components/app-shell';
import { isAiEnabled } from '../../lib/settings';
import { checkExamReminders } from '../../lib/reminders';
import { christmasSeason } from '../../lib/season';
import { EIGHT } from '../../lib/features';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (EIGHT) await checkExamReminders(user.id).catch(() => 0);
  const aiEnabled = await isAiEnabled().catch(() => true);
  const avatar = await one<{ has_avatar: boolean; version: string | null; has_character: boolean }>(
    `select (avatar_data is not null) as has_avatar,
            to_char(updated_at, 'YYYYMMDDHH24MISS') as version,
            (avatar_options is not null) as has_character
       from commerce.users where id = $1`,
    [user.id],
  ).catch(() => null);
  return (
    <AppShell
      user={{
        id: user.id,
        full_name: user.full_name,
        role: user.role,
        phone: user.phone,
        avatarUrl: avatar?.has_character
          ? `/api/avatar/${user.id}?v=${avatar.version ?? '1'}`
          : avatar?.has_avatar
            ? `/api/profile/${user.id}/avatar?v=${avatar.version ?? '1'}`
            : null,
      }}
      aiEnabled={aiEnabled}
      christmas={christmasSeason().active}
    >
      {children}
    </AppShell>
  );
}
