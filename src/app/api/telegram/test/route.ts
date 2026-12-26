import { BRAND } from '@/lib/brand';
import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { notifyOwner } from '../../../../lib/telegram';

/** Sends one owner message through the same path every publish event uses. */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const result = await notifyOwner(
    `<b>${BRAND.name}</b>\nاختبار مسار النشر: الرسالة دي اتبعتت من نفس الدالة اللي بتبعت لك إشعارات الملخصات والاختبارات والإعلانات.`,
  );
  return NextResponse.json(result);
}
