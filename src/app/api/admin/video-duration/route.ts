import { NextRequest } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { adminCan } from '../../../../lib/admin-perms';

export const dynamic = 'force-dynamic';

/** Pulls the length out of a YouTube id. Free, no API key, no quota. */
function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}

async function fromWatchPage(id: string): Promise<number | null> {
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36',
        'accept-language': 'en-US,en;q=0.9',
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/"lengthSeconds":"(\d+)"/) ?? html.match(/"approxDurationMs":"(\d+)"/);
    if (!m) return null;
    const value = Number(m[1]);
    if (!Number.isFinite(value) || value <= 0) return null;
    // approxDurationMs is milliseconds
    return html.includes('"approxDurationMs"') && m[1].length > 6 ? Math.round(value / 1000) : Math.round(value);
  } catch {
    return null;
  }
}

/**
 * Resolves a lecture's real length so nobody types it.
 * Reports which route answered, so the admin side can say when it could not.
 */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return Response.json({ error: 'unauthorized' }, { status: 401 });
  // مدة الفيديو بتتسخدم في المواد والاختبارات — صلاحية واحدة منهم على الأقل
  if (!(await adminCan(user, 'materials')) && !(await adminCan(user, 'exams'))) return Response.json({ error: 'forbidden' }, { status: 403 });

  const url = (req.nextUrl.searchParams.get('url') ?? '').trim();
  if (!url) return Response.json({ seconds: null, route: 'none' });

  const id = youtubeId(url);
  if (id) {
    const seconds = await fromWatchPage(id);
    return Response.json({ seconds, route: seconds ? 'youtube-watch-page' : 'youtube-failed' });
  }

  // A direct file: the browser reads its own file, the server cannot.
  if (/\.(mp4|webm|m4v|mov)(\?|$)/i.test(url)) {
    return Response.json({ seconds: null, route: 'direct-file' });
  }

  return Response.json({ seconds: null, route: 'unsupported' });
}
