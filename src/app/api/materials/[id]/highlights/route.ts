import { NextResponse } from 'next/server';
import { exec, q } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';

type Rect = { x: number; y: number; w: number; h: number };

function cleanRects(input: unknown): Rect[] {
  if (!Array.isArray(input)) return [];
  return input
    .slice(0, 200)
    .map((r) => {
      const o = r as Record<string, unknown>;
      return {
        x: Number(o.x),
        y: Number(o.y),
        w: Number(o.w),
        h: Number(o.h),
      };
    })
    .filter((r) => [r.x, r.y, r.w, r.h].every((n) => Number.isFinite(n)) && r.w > 0 && r.h > 0 && r.x >= -0.02 && r.y >= -0.02)
    .map((r) => ({ x: Math.max(0, r.x), y: Math.max(0, r.y), w: r.w, h: r.h }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const rows = await q<{ id: string; page: number; rects: Rect[]; body: string | null }>(
    `select id, page, rects, body from commerce.material_highlights
      where user_id = $1 and material_id = $2 order by created_at asc`,
    [user.id, id],
  );
  return NextResponse.json({ highlights: rows });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { page?: number; rects?: unknown; body?: string };
  const page = Math.max(1, Math.min(5000, Number(body.page ?? 1) || 1));
  const rects = cleanRects(body.rects);
  if (rects.length === 0) return NextResponse.json({ error: 'no rects' }, { status: 400 });
  const text = String(body.body ?? '').slice(0, 1000);

  const row = await q<{ id: string; page: number; rects: Rect[]; body: string | null }>(
    `insert into commerce.material_highlights (user_id, material_id, page, rects, body)
     values ($1,$2,$3,$4::jsonb,$5) returning id, page, rects, body`,
    [user.id, id, page, JSON.stringify(rects), text || null],
  );
  return NextResponse.json({ ok: true, highlight: row[0] });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const hid = new URL(req.url).searchParams.get('id');
  if (!hid) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  await exec(`delete from commerce.material_highlights where id = $1 and user_id = $2 and material_id = $3`, [hid, user.id, id]);
  return NextResponse.json({ ok: true });
}
