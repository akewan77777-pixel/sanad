'use client';

/**
 * Last-resort boundary. It must work with no JavaScript at all: the usual cause
 * of landing here is a bundle that never hydrated, so every control is a plain
 * link that does a hard navigation.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ background: '#08080D', color: '#F4F1FB', fontFamily: 'system-ui, sans-serif', margin: 0 }}>
        <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
          <div style={{ maxWidth: 420 }}>
            <p style={{ fontSize: 18, fontWeight: 800 }}>حدث خطأ غير متوقع</p>
            <p style={{ marginTop: 8, fontSize: 13, color: '#B9B3CE', lineHeight: 1.9 }}>
              أعد تحميل الصفحة. لو تكرر الخطأ، حدّث المتصفح أو جرّب متصفحًا آخر.
            </p>
            <a
              href="/"
              style={{
                display: 'inline-block',
                marginTop: 16,
                padding: '10px 22px',
                borderRadius: 999,
                background: 'linear-gradient(120deg,#244BFF,#7656DB)',
                color: '#fff',
                fontWeight: 700,
                fontSize: 13,
                textDecoration: 'none',
              }}
            >
              إعادة التحميل
            </a>
            <p style={{ marginTop: 14, fontSize: 11, color: '#6F6A82' }}>
              <a href="/" style={{ color: '#A99AF5', textDecoration: 'none' }}>الصفحة الرئيسية</a>
              {error.digest ? <span> · رمز الخطأ {error.digest}</span> : null}
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}
