/**
 * Route params for Arabic slugs can arrive still percent-encoded (the browser
 * sends %D8%A7… and the framework hands the segment through as-is), and the
 * links the app prints carry both forms separated by a comma. Split that list
 * first, then decode each part, so a link the app itself printed always
 * resolves — before this, «كويز ٦٠ ثانية» opened a 404 because the whole
 * segment (comma and all) was decoded as one slug.
 */
export function slugVariants(raw: string): string[] {
  const out = new Set<string>();
  const parts = raw.split(',');
  for (const part of parts) {
    const value = part.trim();
    if (!value) continue;
    out.add(value);
    try {
      const decoded = decodeURIComponent(value);
      if (decoded !== value) out.add(decoded);
    } catch {
      /* a malformed escape is just a slug that will not match */
    }
  }
  out.add(raw);
  return [...out];
}
