/** Client-safe half of the admin permissions: labels and shape, no database. */
export type AdminPerms = {
  materials: boolean;
  exams: boolean;
  students: boolean;
  reports: boolean;
  attempts: boolean;
};

export const ALL_PERMS: AdminPerms = { materials: true, exams: true, students: true, reports: true, attempts: true };
export const NO_PERMS: AdminPerms = { materials: false, exams: false, students: false, reports: false, attempts: false };

export const PERM_LABELS: { key: keyof AdminPerms; label: string; hint: string }[] = [
  { key: 'materials', label: 'المواد والملخصات', hint: 'يضيف محاضرات وملخصات PDF ويعدّل المواد.' },
  { key: 'exams', label: 'الاختبارات', hint: 'يعمل اختبارات ويضيف أسئلتها ويصحّح المحاولات.' },
  { key: 'students', label: 'الطلاب', hint: 'يشوف الطلاب ويضيفهم — مش بيمسح.' },
  { key: 'reports', label: 'التقارير والسجل', hint: 'يشوف سجل الإجراءات والتقارير.' },
  { key: 'attempts', label: 'محاولات الطلاب', hint: 'يفتح محاولات الطلاب وإجاباتهم. مقفول افتراضيًا — الأدمن الأعلى بس اللي بيفتحه.' },
];
