const TZ = 'Africa/Cairo';
const dateFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ });
const dateTimeFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ,
});
const dateTimeFullFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: '2-digit', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: TZ,
});

/** Arabic day-period wording instead of the terse م / ص abbreviation. */
function arabicPeriod(parts: Intl.DateTimeFormatPart[]) {
  return parts
    .map((p) => (p.type === 'dayPeriod' ? (p.value.includes('ص') ? 'صباحًا' : 'مساءً') : p.value))
    .join('');
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return '—';
  return dateFmt.format(new Date(value));
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '—';
  return arabicPeriod(dateTimeFmt.formatToParts(new Date(value)));
}

/** Same instant with the year spelled out, for logs where the year matters. */
export function formatDateTimeFull(value: string | Date | null | undefined) {
  if (!value) return '—';
  return arabicPeriod(dateTimeFullFmt.formatToParts(new Date(value)));
}

export function formatBytes(bytes: number) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(seconds: number | null | undefined) {
  if (!seconds) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function greeting(date = new Date()) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Cairo' }).format(date));
  // night (00:00–05:00) is never a morning greeting
  if (h >= 5 && h < 12) return 'صباح الخير';
  if (h >= 12 && h < 17) return 'مساء الخير';
  return 'مساء النور';
}

export function percent(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

/** Common Latin spellings of Arabic given names, used only for display. */
const ARABIC_NAMES: Record<string, string> = {
  ahmed: 'أحمد', ahmad: 'أحمد', mohamed: 'محمد', mohammed: 'محمد', muhammad: 'محمد',
  mahmoud: 'محمود', mostafa: 'مصطفى', mustafa: 'مصطفى', ibrahim: 'إبراهيم', youssef: 'يوسف',
  yousef: 'يوسف', ali: 'علي', hassan: 'حسن', hussein: 'حسين', hussien: 'حسين', omar: 'عمر',
  khaled: 'خالد', khalid: 'خالد', karim: 'كريم', tarek: 'طارق', tarik: 'طارق', nour: 'نور',
  noor: 'نور', sara: 'سارة', sarah: 'سارة', mariam: 'مريم', maryam: 'مريم', fatma: 'فاطمة',
  fatima: 'فاطمة', aya: 'آية', salma: 'سلمى', hana: 'هنا', hoda: 'هدى', amr: 'عمرو',
  amir: 'أمير', adel: 'عادل', ashraf: 'أشرف', ehab: 'إيهاب', hany: 'هاني', walid: 'وليد',
  kewan: 'كيوان', kawan: 'كيوان', hassanein: 'حسنين', gamal: 'جمال', gamel: 'جمال',
};

/** True when the string contains Arabic letters. */
function hasArabic(value: string) {
  return /[\u0600-\u06FF]/.test(value);
}

/**
 * Name shown inside Arabic sentences. Arabic names pass through; a Latin name is
 * mapped to its Arabic spelling when it is a known given name, otherwise an empty
 * string is returned so the sentence stays clean.
 */
export function displayName(fullName: string) {
  const name = (fullName || '').trim();
  if (!name) return '';
  if (hasArabic(name)) return name.split(/\s+/)[0] ?? name;
  const mapped = name
    .split(/\s+/)
    .map((part) => ARABIC_NAMES[part.toLowerCase().replace(/[^a-z]/g, '')])
    .filter(Boolean);
  if (mapped.length) return mapped.join(' ');
  return '';
}

/** «منذ 5 دقائق» for recent activity, a readable date once it is older than a day. */
export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return '—';
  const then = new Date(value).getTime();
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 1) return 'الآن';
  if (minutes === 1) return 'منذ دقيقة';
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.round(minutes / 60);
  if (hours === 1) return 'منذ ساعة';
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'منذ يوم';
  if (days < 7) return `منذ ${days} أيام`;
  return formatDateTime(value);
}

/**
 * A title a student can read. Generated uploads carry a short hash and a
 * «3 من 1» fragment; the hash stays in the database, it just never shows.
 */
export function cleanMaterialTitle(title: string | null | undefined): string {
  const raw = String(title ?? '').trim();
  if (!raw) return 'ملخص';
  return raw
    .replace(/\b[0-9a-f]{8}\b/gi, ' ')
    .replace(/\b(\d+)\s*من\s*(\d+)\b/g, '· جزء $1 من $2')
    .replace(/\s*[·\-–—]+\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim() || 'ملخص';
}
