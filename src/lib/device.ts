export type DeviceKind = 'mobile' | 'tablet' | 'desktop';

export type DeviceInfo = {
  kind: DeviceKind;
  label: string;
};

/**
 * Turns a raw User-Agent into something a person can read:
 * «Chrome على Android», «Safari على iPhone», «Chrome على Windows».
 * Unknown strings fall back to a neutral label instead of showing the raw header.
 */
export function describeDevice(userAgent: string | null | undefined): DeviceInfo {
  const ua = (userAgent ?? '').trim();
  if (!ua || ua.length < 12) return { kind: 'desktop', label: 'جهاز غير معروف' };

  const browser =
    /Edg\//i.test(ua) ? 'Edge'
    : /OPR\/|Opera/i.test(ua) ? 'Opera'
    : /SamsungBrowser/i.test(ua) ? 'Samsung Internet'
    : /CriOS|Chrome\//i.test(ua) ? 'Chrome'
    : /FxiOS|Firefox\//i.test(ua) ? 'Firefox'
    : /Safari\//i.test(ua) ? 'Safari'
    : '';

  const os =
    /Android/i.test(ua) ? 'Android'
    : /iPhone/i.test(ua) ? 'iPhone'
    : /iPad/i.test(ua) ? 'iPad'
    : /Windows/i.test(ua) ? 'Windows'
    : /Mac OS X|Macintosh/i.test(ua) ? 'Mac'
    : /CrOS/i.test(ua) ? 'ChromeOS'
    : /Linux/i.test(ua) ? 'Linux'
    : '';

  const kind: DeviceKind = /iPad|Tablet/i.test(ua)
    ? 'tablet'
    : /Mobile|iPhone|iPod|Android/i.test(ua)
      ? 'mobile'
      : 'desktop';

  if (!browser && !os) return { kind, label: 'جهاز غير معروف' };
  if (browser && os) return { kind, label: `${browser} على ${os}` };
  return { kind, label: browser || os };
}
