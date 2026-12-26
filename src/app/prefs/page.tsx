import { BRAND } from '@/lib/brand';
import { ChevronLeft } from 'lucide-react';
import '../manage.css';

/** إعدادات الطالب في سند: أربعة أشياء، وكل واحدة ليها شغل حقيقي. */
export default function Page() {
  return (
    <div className="sx" data-variant="b">
      <div className="sx-glow" aria-hidden />
      <div className="sx-wrap">
        <header className="sx-head">
          <span className="sx-brand">
            <b>{BRAND.name}</b>
            <span>الإعدادات</span>
          </span>
        </header>

        <h1 className="sx-title">إعداداتك</h1>
        <p className="sx-sub">أربع حاجات بس: اسمك وصورتك، كلمة المرور، الوضع الليلي، والخروج.</p>

        <div className="sx-section">
          <div className="sx-panel">
            <div className="sx-row">
              <span className="sx-sk" style={{ width: 40, height: 40, borderRadius: 999 }} aria-hidden />
              <div className="grow">
                <p className="sx-name">الاسم والصورة</p>
                <p className="sx-meta">الاسم اللي بيظهر ليك في التطبيق</p>
              </div>
              <ChevronLeft className="sx-chev" size={16} strokeWidth={2} />
            </div>
            <div className="sx-row">
              <div className="grow">
                <p className="sx-name">كلمة المرور</p>
                <p className="sx-meta">تغييرها بيقفل أي جهاز تاني</p>
              </div>
              <ChevronLeft className="sx-chev" size={16} strokeWidth={2} />
            </div>
            <div className="sx-row">
              <div className="grow">
                <p className="sx-name">الوضع الليلي</p>
                <p className="sx-meta">سند غامق على طول، والتبديل للي يريحك</p>
              </div>
              <span className="sx-switch" data-on="1" role="switch" aria-checked="true" aria-label="الوضع الليلي"><i /></span>
            </div>
            <div className="sx-row">
              <div className="grow">
                <p className="sx-name" style={{ color: 'var(--sx-danger)' }}>تسجيل خروج</p>
                <p className="sx-meta">يخرج من الجهاز ده بس</p>
              </div>
            </div>
          </div>
        </div>

        <div className="sx-section">
          <p className="sx-label">مثال: تغيير الاسم</p>
          <div className="sx-panel mt-2" style={{ padding: 16 }}>
            <label className="sx-meta" htmlFor="p-name">الاسم</label>
            <div className="sx-field">
              <input id="p-name" className="sx-input" placeholder="اسمك زي ما تحب يظهر" />
            </div>
            <button className="sx-btn block mt-4" type="button">احفظ الاسم</button>
          </div>
        </div>
        <div className="sx-spacer" />
      </div>
    </div>
  );
}
