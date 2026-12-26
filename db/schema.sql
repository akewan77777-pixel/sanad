-- سند · schema
-- Generated from the live database with pg_catalog on 2026-12-26
-- Restore with: psql "$DATABASE_URL" -f db/schema.sql

create schema if not exists commerce;
create table if not exists commerce.ai_messages (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  role text not null,
  content text not null,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists ai_messages_user_idx ON commerce.ai_messages USING btree (user_id, created_at);
create table if not exists commerce.announcements (
  id uuid default gen_random_uuid() not null,
  title text not null,
  body text not null,
  image_url text,
  subject_id uuid,
  audience text default 'all'::text not null,
  publish_at timestamp with time zone default now() not null,
  pinned boolean default false not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  image_data bytea,
  image_mime text,
  primary key (id)
);
create table if not exists commerce.answers (
  id uuid default gen_random_uuid() not null,
  attempt_id uuid not null,
  question_id uuid not null,
  option_id uuid,
  bool_answer boolean,
  essay_text text,
  is_correct boolean,
  points_awarded numeric,
  updated_at timestamp with time zone default now() not null,
  graded_by uuid,
  graded_at timestamp with time zone,
  grader_note text,
  ai_score numeric,
  ai_reason text,
  ai_note text,
  ai_at timestamp with time zone,
  primary key (id)
);
create unique index if not exists answers_attempt_id_question_id_key ON commerce.answers USING btree (attempt_id, question_id);
create table if not exists commerce.attempts (
  id uuid default gen_random_uuid() not null,
  exam_id uuid not null,
  user_id uuid not null,
  started_at timestamp with time zone default now() not null,
  submitted_at timestamp with time zone,
  score numeric,
  max_score numeric,
  status text default 'in_progress'::text not null,
  graded_by uuid,
  graded_at timestamp with time zone,
  primary key (id)
);
create index if not exists attempts_exam_user_idx ON commerce.attempts USING btree (exam_id, user_id);
create index if not exists attempts_user_idx ON commerce.attempts USING btree (user_id, exam_id);
create table if not exists commerce.audit_log (
  id bigint default nextval('commerce.audit_log_id_seq'::regclass) not null,
  actor_id uuid,
  actor_phone text,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb,
  ip text,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists audit_created_idx ON commerce.audit_log USING btree (created_at DESC);
create table if not exists commerce.client_errors (
  id uuid default gen_random_uuid() not null,
  message text not null,
  path text,
  user_agent text,
  user_id uuid,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists client_errors_recent ON commerce.client_errors USING btree (created_at DESC);
create table if not exists commerce.email_otps (
  id uuid default gen_random_uuid() not null,
  email text not null,
  full_name text,
  code_hash text not null,
  attempts integer default 0 not null,
  consumed_at timestamp with time zone,
  expires_at timestamp with time zone not null,
  ip text,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists email_otps_email_created_idx ON commerce.email_otps USING btree (email, created_at DESC);
create index if not exists email_otps_ip_created_idx ON commerce.email_otps USING btree (ip, created_at DESC);
create table if not exists commerce.exam_dates (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  subject_id uuid,
  title text not null,
  exam_at timestamp with time zone not null,
  remind_hours integer default 24 not null,
  notified_at timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists exam_dates_due ON commerce.exam_dates USING btree (user_id, exam_at);
create table if not exists commerce.exams (
  id uuid default gen_random_uuid() not null,
  subject_id uuid not null,
  title text not null,
  description text,
  kind text default 'mcq'::text not null,
  duration_minutes integer,
  pass_percent integer default 50 not null,
  attempts_allowed integer,
  publish_at timestamp with time zone,
  answers_visible_at timestamp with time zone,
  is_published boolean default true not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  shuffle_questions boolean default false not null,
  primary key (id)
);
create index if not exists exams_subject_idx ON commerce.exams USING btree (subject_id);
create index if not exists exams_subject_pub_idx ON commerce.exams USING btree (subject_id, is_published, created_at DESC);
create table if not exists commerce.favorites (
  user_id uuid not null,
  material_id uuid not null,
  created_at timestamp with time zone default now() not null,
  primary key (user_id, material_id)
);
create table if not exists commerce.lesson_notes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  lesson_id uuid not null,
  at_seconds integer not null,
  body text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  primary key (id)
);
create unique index if not exists lesson_notes_user_id_lesson_id_at_seconds_key ON commerce.lesson_notes USING btree (user_id, lesson_id, at_seconds);
create table if not exists commerce.lesson_progress (
  user_id uuid not null,
  lesson_id uuid not null,
  position_seconds integer default 0 not null,
  completed_at timestamp with time zone,
  notes text,
  updated_at timestamp with time zone default now() not null,
  watched_seconds integer default 0 not null,
  primary key (user_id, lesson_id)
);
create table if not exists commerce.lessons (
  id uuid default gen_random_uuid() not null,
  subject_id uuid not null,
  unit_id uuid,
  title text not null,
  description text,
  video_url text,
  provider text default 'youtube'::text not null,
  duration_seconds integer,
  sort_order integer default 0 not null,
  is_published boolean default true not null,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists lessons_subject_idx ON commerce.lessons USING btree (subject_id);
create table if not exists commerce.login_attempts (
  id bigint default nextval('commerce.login_attempts_id_seq'::regclass) not null,
  phone text,
  ip text,
  ok boolean default false not null,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists login_attempts_idx ON commerce.login_attempts USING btree (phone, created_at DESC);
create table if not exists commerce.material_done (
  user_id uuid not null,
  material_id uuid not null,
  done_at timestamp with time zone default now() not null,
  primary key (user_id, material_id)
);
create table if not exists commerce.material_highlights (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  material_id uuid not null,
  page integer not null,
  rects jsonb not null,
  body text,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists material_highlights_lookup ON commerce.material_highlights USING btree (user_id, material_id, page);
create table if not exists commerce.material_views (
  user_id uuid not null,
  material_id uuid not null,
  last_page integer default 1 not null,
  updated_at timestamp with time zone default now() not null,
  primary key (user_id, material_id)
);
create table if not exists commerce.materials (
  id uuid default gen_random_uuid() not null,
  subject_id uuid not null,
  unit_id uuid,
  title text not null,
  description text,
  file_name text not null,
  mime_type text not null,
  byte_size integer not null,
  blob_path text,
  page_count integer,
  download_allowed boolean default true not null,
  is_published boolean default true not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  file_data bytea,
  primary key (id)
);
create index if not exists materials_subject_idx ON commerce.materials USING btree (subject_id);
create index if not exists materials_subject_pub_idx ON commerce.materials USING btree (subject_id, is_published, created_at DESC);
create table if not exists commerce.notifications (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  title text not null,
  body text,
  read_at timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create table if not exists commerce.page_notes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  material_id uuid not null,
  page integer not null,
  body text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  primary key (id)
);
create unique index if not exists page_notes_user_id_material_id_page_key ON commerce.page_notes USING btree (user_id, material_id, page);
create table if not exists commerce.passkeys (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  credential_id text not null,
  public_key text not null,
  label text default 'جهاز'::text not null,
  sign_count bigint default 0 not null,
  transports text,
  created_at timestamp with time zone default now() not null,
  last_used_at timestamp with time zone,
  revoked_at timestamp with time zone,
  primary key (id)
);
create unique index if not exists passkeys_credential_id_key ON commerce.passkeys USING btree (credential_id);
create index if not exists passkeys_user_idx ON commerce.passkeys USING btree (user_id) WHERE (revoked_at IS NULL);
create table if not exists commerce.password_resets (
  id uuid default gen_random_uuid() not null,
  phone text not null,
  note text,
  status text default 'pending'::text not null,
  created_at timestamp with time zone default now() not null,
  handled_at timestamp with time zone,
  handled_by uuid,
  primary key (id)
);
create table if not exists commerce.push_subscriptions (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamp with time zone default now() not null,
  last_ok_at timestamp with time zone,
  failed_at timestamp with time zone,
  primary key (id)
);
create unique index if not exists push_subscriptions_endpoint_key ON commerce.push_subscriptions USING btree (endpoint);
create index if not exists push_subscriptions_user ON commerce.push_subscriptions USING btree (user_id);
create table if not exists commerce.question_options (
  id uuid default gen_random_uuid() not null,
  question_id uuid not null,
  label text not null,
  is_correct boolean default false not null,
  sort_order integer default 0 not null,
  primary key (id)
);
create index if not exists options_question_idx ON commerce.question_options USING btree (question_id);
create table if not exists commerce.questions (
  id uuid default gen_random_uuid() not null,
  exam_id uuid not null,
  kind text default 'mcq'::text not null,
  prompt text not null,
  explanation text,
  model_answer text,
  points numeric default 1 not null,
  sort_order integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists questions_exam_idx ON commerce.questions USING btree (exam_id);
create table if not exists commerce.sessions (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  token_hash text not null,
  user_agent text,
  ip text,
  created_at timestamp with time zone default now() not null,
  last_seen_at timestamp with time zone default now() not null,
  expires_at timestamp with time zone not null,
  revoked_at timestamp with time zone,
  primary key (id)
);
create unique index if not exists sessions_token_hash_key ON commerce.sessions USING btree (token_hash);
create index if not exists sessions_token_idx ON commerce.sessions USING btree (token_hash);
create index if not exists sessions_user_idx ON commerce.sessions USING btree (user_id);
create table if not exists commerce.settings (
  key text not null,
  value jsonb not null,
  updated_at timestamp with time zone default now() not null,
  primary key (key)
);
create table if not exists commerce.student_batches (
  id uuid default gen_random_uuid() not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  rows jsonb not null,
  primary key (id)
);
create table if not exists commerce.subjects (
  id uuid default gen_random_uuid() not null,
  name_ar text not null,
  name_en text,
  slug text not null,
  accent text default '#173D35'::text not null,
  icon text default 'book'::text not null,
  description text,
  intro text,
  sort_order integer default 0 not null,
  is_published boolean default true not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  primary key (id)
);
create unique index if not exists subjects_slug_key ON commerce.subjects USING btree (slug);
create table if not exists commerce.telegram_outbox (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  phone text not null,
  body text not null,
  created_at timestamp with time zone default now() not null,
  delivered_at timestamp with time zone,
  primary key (id)
);
create table if not exists commerce.trash (
  id uuid default gen_random_uuid() not null,
  kind text not null,
  label text,
  payload jsonb not null,
  created_at timestamp with time zone default now() not null,
  restored_at timestamp with time zone,
  primary key (id)
);
create table if not exists commerce.units (
  id uuid default gen_random_uuid() not null,
  subject_id uuid not null,
  title text not null,
  sort_order integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  primary key (id)
);
create index if not exists units_subject_idx ON commerce.units USING btree (subject_id);
create table if not exists commerce.upload_chunks (
  upload_id uuid not null,
  idx integer not null,
  data bytea not null,
  created_at timestamp with time zone default now() not null,
  primary key (upload_id, idx)
);
create table if not exists commerce.users (
  id uuid default gen_random_uuid() not null,
  phone text,
  full_name text not null,
  role text default 'student'::text not null,
  password_hash text,
  student_code text,
  section text,
  is_active boolean default true not null,
  must_change_password boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  last_login_at timestamp with time zone,
  avatar_data bytea,
  avatar_mime text,
  cover_data bytea,
  cover_mime text,
  is_test boolean default false not null,
  avatar_key text,
  avatar_options jsonb,
  admin_scope text,
  telegram_chat_id text,
  email text,
  email_verified_at timestamp with time zone,
  primary key (id)
);
create unique index if not exists users_phone_key ON commerce.users USING btree (phone);
create unique index if not exists users_student_code_key ON commerce.users USING btree (student_code);
create unique index if not exists users_email_unique ON commerce.users USING btree (lower(email)) WHERE (email IS NOT NULL);
create index if not exists users_phone_idx ON commerce.users USING btree (phone);
