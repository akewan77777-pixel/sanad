/**
 * Images stored before the bytea fix went in as a JSON envelope
 * (`{"type":"Buffer","data":[...]}`) instead of raw bytes. pg hands those back as
 * a Buffer whose contents are that JSON text, so a route that streams it writes a
 * broken image. This normalises every shape to real bytes.
 */
export function imageBytes(value: unknown): Buffer {
  if (!value) return Buffer.alloc(0);
  if (Buffer.isBuffer(value)) {
    if (value.subarray(0, 32).toString('latin1').trimStart().startsWith('{"type":"Buffer"')) {
      try {
        const parsed = JSON.parse(value.toString('utf8')) as { data?: number[] };
        if (Array.isArray(parsed?.data)) return Buffer.from(parsed.data);
      } catch {
        /* not an envelope: keep the bytes */
      }
    }
    return value;
  }
  const maybe = value as { type?: string; data?: number[] };
  if (maybe?.type === 'Buffer' && Array.isArray(maybe.data)) return Buffer.from(maybe.data);
  if (Array.isArray(maybe?.data)) return Buffer.from(maybe.data);
  if (value instanceof Uint8Array) return Buffer.from(value);
  return Buffer.alloc(0);
}
