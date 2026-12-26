import { BRAND } from './brand';
/**
 * Arabic email templates. Plain, readable HTML that survives Gmail and Outlook,
 * right-to-left, no external images (they get blocked anyway).
 */

const shell = (title: string, body: string) => `<!doctype html>
<html lang="ar" dir="rtl">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
  <body style="margin:0;padding:0;background:#f4f1fb;font-family:'Segoe UI',Tahoma,Arial,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1fb;padding:24px 12px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
          <tr>
            <td bgcolor="#191430" style="background-color:#191430;background-image:linear-gradient(135deg,#191430 0%,#2b2352 55%,#123a35 100%);padding:26px 24px 22px;text-align:center">
              <img src="https://kewex.vercel.app/icons/icon-192-v7.png" width="52" height="52" alt="${BRAND.name}" style="display:inline-block;border:0;outline:none;text-decoration:none;border-radius:14px;vertical-align:middle">
              <span style="display:inline-block;vertical-align:middle;padding-inline-start:12px;font-family:Georgia,'Times New Roman',serif;font-size:27px;line-height:52px;letter-spacing:5px;color:#ffffff;font-weight:700">${BRAND.name}</span>
              <div style="margin-top:12px;font-size:12px;letter-spacing:.4px;color:#c3bce0">منصة ${BRAND.name}</div>
            </td>
          </tr>
          <tr><td style="height:4px;background-color:#7ff3e0;background-image:linear-gradient(90deg,#7ff3e0 0%,#8b7cf6 100%);line-height:4px;font-size:0">&nbsp;</td></tr>
          <tr><td style="text-align:right;padding:26px 24px 24px">
            ${body}
            <p style="margin:26px 0 0;font-size:12px;color:#9b95ad;line-height:1.9">
              منصة ${BRAND.name}<br>
              <a href="https://kewex.vercel.app" style="color:#6f66a8;text-decoration:none">kewex.vercel.app</a>
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

export function otpEmail(code: string, name?: string) {
  const hi = name ? `أهلًا ${name}،` : 'أهلًا،';
  const html = shell(
    'كود الدخول',
    `<p style="margin:0 0 10px;font-size:17px;font-weight:700;color:#1c1630">${hi}</p>
     <p style="margin:0 0 18px;font-size:14px;color:#4b4560;line-height:1.9">ده كود الدخول بتاعك على ${BRAND.name}. اكتبه في الصفحة عشان نكمّل.</p>
     <p style="margin:0 0 18px;text-align:center;font-size:34px;font-weight:800;letter-spacing:10px;color:#1c1630;direction:ltr">${code}</p>
     <p style="margin:0;font-size:13px;color:#6b6580;line-height:1.9">الكود صالح لمدة ١٠ دقايق. لو مش إنت اللي طلبت الكود، تجاهل الرسالة دي — مفيش أي حاجة هتحصل.</p>`,
  );
  const text = `${hi}\n\nكود الدخول بتاعك على ${BRAND.name}: ${code}\n\nالكود صالح لمدة ١٠ دقايق. لو مش إنت اللي طلبت الكود، تجاهل الرسالة دي.`;
  return { subject: `كود الدخول على ${BRAND.name}`, html, text };
}

export function publishedEmail(opts: { name?: string; subjectName: string; itemTitle: string; kind: 'lesson' | 'exam'; url: string }) {
  const { name, subjectName, itemTitle, kind, url } = opts;
  const hi = name ? `أهلًا ${name}،` : 'أهلًا،';
  const what = kind === 'exam' ? 'اختبار جديد' : 'ملخص جديد';
  const html = shell(
    what,
    `<p style="margin:0 0 10px;font-size:17px;font-weight:700;color:#1c1630">${hi}</p>
     <p style="margin:0 0 8px;font-size:14px;color:#4b4560;line-height:1.9">نزل ${what} في مادة <strong>${subjectName}</strong>:</p>
     <p style="margin:0 0 18px;font-size:16px;font-weight:700;color:#1c1630">${itemTitle}</p>
     <p style="margin:0 0 18px"><a href="${url}" style="display:inline-block;background:#2b5278;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:999px;font-size:14px;font-weight:700">افتحه من ${BRAND.name}</a></p>`,
  );
  const text = `${hi}\n\nنزل ${what} في مادة ${subjectName}: ${itemTitle}\n${url}`;
  return { subject: `${what} في ${subjectName}`, html, text };
}
