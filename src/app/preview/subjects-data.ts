/* the seven subjects, each with the object it wears everywhere in the app.
   Fluent Emoji 3D, MIT, licence in public/icons/fluentui-emoji-LICENSE.txt.
   الرياضة is business mathematics: it wears a calculator, not a ball. */

export type Subject = { slug: string; name: string; icon: string };

export const SUBJECTS: Subject[] = [
  { slug: 'accounting', name: 'المحاسبة', icon: 'abacus' },
  { slug: 'business-math', name: 'الرياضة', icon: 'calculator' },
  { slug: 'law', name: 'القانون', icon: 'balance_scale' },
  { slug: 'management', name: 'الإدارة', icon: 'briefcase' },
  { slug: 'economics', name: 'الاقتصاد', icon: 'money_bag' },
  { slug: 'behavior', name: 'السلوك التنظيمي', icon: 'handshake' },
  { slug: 'computer', name: 'الحاسب الآلي', icon: 'laptop' },
];

export const bySlug = (slug: string) => SUBJECTS.find((s) => s.slug === slug);
