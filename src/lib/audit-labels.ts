/** Arabic labels for the admin audit log. Codes stay in the database; only the UI is Arabic. */

const ACTIONS: Record<string, string> = {
  'admin.subject_created': 'أضاف مادة',
  'admin.subject_updated': 'عدّل مادة',
  'admin.subject_deleted': 'حذف مادة',
  'admin.unit_created': 'أضاف وحدة',
  'admin.unit_updated': 'عدّل وحدة',
  'admin.unit_deleted': 'حذف وحدة',
  'admin.unit_moved': 'رتّب وحدات',
  'admin.lesson_created': 'أضاف محاضرة',
  'admin.lesson_deleted': 'حذف محاضرة',
  'admin.material_uploaded': 'رفع ملخصًا',
  'admin.material_updated': 'عدّل ملخصًا',
  'admin.material_deleted': 'حذف ملخصًا',
  'admin.exam_created': 'أضاف اختبارًا',
  'admin.exam_updated': 'عدّل اختبارًا',
  'admin.exam_deleted': 'حذف اختبارًا',
  'admin.exam_duplicated': 'نسخ اختبارًا',
  'admin.exam_bulk_created': 'استورد اختبارًا كامل من ملف',
  'admin.question_added': 'أضاف سؤالًا',
  'admin.question_deleted': 'حذف سؤالًا',
  'admin.questions_imported': 'استورد أسئلة',
  'admin.answer_key_set': 'حدّد الإجابة الصحيحة',
  'admin.answer_graded': 'صحّح إجابة',
  'admin.attempt_graded': 'صحّح محاولة',
  'admin.student_created': 'أضاف طالبًا',
  'admin.students_bulk_created': 'أضاف طلبة بالجملة',
  'admin.student_updated': 'عدّل بيانات طالب',
  'admin.student_deleted': 'حذف طالبًا',
  'admin.student_password_reset': 'أعاد تعيين كلمة مرور طالب',
  'admin.student_toggled': 'فعّل أو أوقف حساب طالب',
  'admin.student_enabled': 'فعّل حساب طالب',
  'admin.student_disabled': 'أوقف حساب طالب',
  'admin.student_attempts_reset': 'صفّر محاولات طالب',
  'admin.announcement_created': 'أضاف إعلانًا',
  'admin.announcement_updated': 'عدّل إعلانًا',
  'admin.announcement_deleted': 'حذف إعلانًا',
  'admin.reset_handled': 'عالج طلب استعادة كلمة مرور',
  'admin.exam_defaults_saved': 'حفظ إعدادات الاختبارات الافتراضية',
  'admin.notification_on': 'شغّل نوع إشعار',
  'admin.notification_off': 'قفل نوع إشعار',
  'admin.backup_downloaded': 'نزّل نسخة احتياطية',
  'admin.backup_restored': 'استرجع نسخة احتياطية',
  'admin.staging_purged': 'نضّف الملفات المؤقتة',
  'admin.test_data_cleared': 'مسح البيانات التجريبية',
  'admin.password_changed': 'غيّر كلمة مروره',
  'admin.sessions_revoked': 'قفل كل جلساته',
  'admin.ai_enabled': 'شغّل الذكاء الاصطناعي',
  'admin.ai_disabled': 'قفل الذكاء الاصطناعي',
  'auth.login': 'تسجيل دخول',
  'auth.login_failed': 'محاولة دخول فاشلة',
  'auth.logout': 'تسجيل خروج',
  'auth.password_changed': 'غيّر كلمة المرور',
  'auth.reset_requested': 'طلب استعادة كلمة المرور',
  'auth.session_revoked': 'أنهى جلسة',
  'exam.started': 'بدأ اختبارًا',
  'exam.submitted': 'سلّم اختبارًا',
  'exam.question_reported': 'بلّغ عن سؤال',
  'profile.updated': 'حدّث ملفه الشخصي',
  'profile.avatar_updated': 'غيّر صورته الشخصية',
  'profile.cover_updated': 'غيّر صورة الغلاف',
  'profile.character_updated': 'غيّر شخصيته',
  'profile.character_picked': 'اختار شخصيته',
  'auth.signup_otp': 'سجّل حساب جديد بكود الإيميل',
  'auth.login_otp': 'دخل بكود الإيميل',
  'auth.passkey_login': 'دخل بالبصمة',
  'ai.enabled': 'شغّل الذكاء الاصطناعي',
  'ai.disabled': 'قفل الذكاء الاصطناعي',
};

const ENTITIES: Record<string, string> = {
  subject: 'مادة',
  unit: 'وحدة',
  lesson: 'محاضرة',
  material: 'ملخص',
  exam: 'اختبار',
  question: 'سؤال',
  answer: 'إجابة',
  attempt: 'محاولة',
  user: 'مستخدم',
  session: 'جلسة',
  announcement: 'إعلان',
  settings: 'إعدادات',
  file: 'ملف',
};

/** Unknown codes are shown as-is rather than hidden, so a new action is never invisible. */
export function actionLabel(action: string) {
  return ACTIONS[action] ?? action;
}

export function entityLabel(entity: string | null | undefined) {
  if (!entity) return '—';
  return ENTITIES[entity] ?? entity;
}

export type ActionKind = 'auth' | 'content' | 'exam' | 'people' | 'system' | 'danger';

const DANGER = /deleted|cleared|purged/;

/** Which family an action belongs to: colour and icon follow it, never the row. */
export function actionKind(action: string): ActionKind {
  if (DANGER.test(action)) return 'danger';
  if (action.startsWith('auth.') || action.startsWith('profile.')) return 'auth';
  if (action.startsWith('exam.') || action.includes('question') || action.includes('answer') || action.includes('attempt') || action.includes('exam_')) return 'exam';
  if (action.includes('student') || action.includes('reset_')) return 'people';
  if (action.includes('announcement') || action.includes('material') || action.includes('subject') || action.includes('unit') || action.includes('lesson')) return 'content';
  return 'system';
}

export const KIND_META: Record<ActionKind, { label: string; tone: string; dot: string }> = {
  auth: { label: 'دخول وحساب', tone: 'text-sky-200 bg-sky-400/10 border-sky-400/25', dot: 'bg-sky-300' },
  content: { label: 'محتوى ومناهج', tone: 'text-violet-200 bg-violet-400/10 border-violet-400/25', dot: 'bg-violet-300' },
  exam: { label: 'اختبارات وتصحيح', tone: 'text-lime-200 bg-lime/10 border-lime/30', dot: 'bg-lime' },
  people: { label: 'طلبة', tone: 'text-amber-200 bg-amber-400/10 border-amber-400/25', dot: 'bg-amber-300' },
  system: { label: 'النظام والإعدادات', tone: 'text-ivory/70 bg-tint/[0.06] border-ivory/15', dot: 'bg-ivory/40' },
  danger: { label: 'حذف ومسح', tone: 'text-red-200 bg-red-500/10 border-red-500/25', dot: 'bg-red-400' },
};

const META_LABELS: Record<string, string> = {
  title: 'العنوان',
  phone: 'رقم الهاتف',
  name: 'الاسم',
  fullName: 'الاسم',
  subject: 'المادة',
  subjectId: 'المادة',
  exam: 'الاختبار',
  examId: 'الاختبار',
  attempt: 'المحاولة',
  attemptId: 'المحاولة',
  question: 'السؤال',
  questionId: 'السؤال',
  score: 'الدرجة',
  maxScore: 'من',
  points: 'الدرجات',
  inserted: 'اتضاف',
  skipped: 'اتجاهل',
  written: 'اتكتب',
  counts: 'الأعداد',
  lines: 'عدد السطور',
  created: 'اتعمل',
  attempts: 'محاولات',
  answers: 'إجابات',
  removed: 'اتمسح',
  chunks: 'قطع مؤقتة',
  bytes: 'الحجم (بايت)',
  revoked: 'جلسات مقفولة',
  file_created_at: 'تاريخ ملف النسخة',
  kind: 'النوع',
  role: 'الدور',
  published: 'منشور',
  enabled: 'مفعّل',
  value: 'القيمة',
  before: 'قبل',
  after: 'بعد',
  pages: 'صفحات',
  size: 'الحجم',
  section: 'السكشن',
  code: 'الكود',
  url: 'الرابط',
  // tables inside a backup's counts
  users: 'المستخدمون',
  subjects: 'المواد',
  units: 'الوحدات',
  lessons: 'المحاضرات',
  materials: 'الملخصات',
  exams: 'الاختبارات',
  questions: 'الأسئلة',
  sessions: 'الجلسات',
  announcements: 'الإعلانات',
  audit_log: 'سجل الإجراءات',
  email_otps: 'أكواد الإيميل',
  passkeys: 'البصمات',
  login_attempts: 'محاولات الدخول',
  notifications: 'الإشعارات',
};

export function metaLabel(key: string) {
  return META_LABELS[key] ?? key;
}
