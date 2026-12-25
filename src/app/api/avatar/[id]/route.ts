import { one } from '../../../../lib/db';
import { renderAvatar } from '../../../../lib/avatar';

/**
 * The student's character, drawn from the options they chose. Nothing is stored
 * as an image: the same options always produce the same drawing.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await one<{ avatar_options: unknown }>(`select avatar_options from commerce.users where id = $1`, [id]).catch(() => null);
  const svg = renderAvatar(row?.avatar_options, id);
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}
