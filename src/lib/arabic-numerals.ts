/**
 * Numerals, in one place.
 *
 * Everything a person reads is Arabic-Indic: ٠١٢٣٤٥٦٧٨٩. Everything that is
 * stored, submitted, compared or parsed stays Western. Convert at the edge, here,
 * so a display and a payload can never drift apart.
 */
const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** Display: 142 -> ١٤٢ */
export function ar(value: number | string): string {
  return String(value).replace(/\d/g, (d) => AR[Number(d)]);
}

/** Input: ١٤٢ -> 142, and Persian ۱۴۲ -> 142, so a code typed either way still gets in. */
export function western(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** A date a reader can parse at a glance: ٢٦ ديسمبر ٢٠٢٦ */
export function arDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

/** A time of day: ٩:٤٠ م */
export function arTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' }).format(d);
}
