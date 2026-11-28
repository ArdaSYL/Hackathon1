-- Birlikte — initial schema (docs/SPEC.md §6). Enums are text + check (ADR-004).
create extension if not exists pgcrypto;

-- roles & profiles -----------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('teacher','student')),
  full_name text not null,
  created_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  grade int not null check (grade between 5 and 12),
  section text not null,
  term text not null,
  join_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.class_members (
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, student_id)
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  key_concepts text[] not null default '{}',
  material_summary text,
  material_links jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  text text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 5),
  correct_index int not null check (correct_index between 0 and 4),
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  created_at timestamptz not null default now()
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  type text not null check (type in ('placement','post')),
  title text not null,
  duration_minutes int not null default 40 check (duration_minutes between 1 and 240),
  status text not null default 'draft' check (status in ('draft','published','live','closed')),
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.assessment_questions (
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  position int not null,
  primary key (assessment_id, question_id),
  unique (assessment_id, position)
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','auto_submitted')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  answered_count int not null default 0,
  violation_count int not null default 0,
  -- teacher-only columns (RLS + server DTO layer)
  raw_score int,
  weighted_score int,
  score_percent numeric(5,2),
  breakdown jsonb,
  created_at timestamptz not null default now(),
  unique (assessment_id, student_id)
);

create table public.answers (
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_index int check (selected_index between 0 and 4),
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

create table public.violations (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  type text not null check (type in ('visibility_hidden','window_blur','fullscreen_exit','copy','paste','context_menu')),
  occurred_at timestamptz not null default now(),
  duration_ms int,
  question_position int,
  created_at timestamptz not null default now()
);

create table public.student_tiers (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  tier text not null check (tier in ('high','mid','low')),
  weighted_score int not null,
  rank int not null,
  created_at timestamptz not null default now(),
  unique (assessment_id, student_id)
);

create table public.grouping_runs (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  source_assessment_id uuid references public.assessments(id) on delete set null,
  group_size int not null check (group_size between 2 and 5),
  seed int not null,
  balance_delta numeric(6,2) not null,
  warnings jsonb not null default '[]',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  grouping_run_id uuid not null references public.grouping_runs(id) on delete cascade,
  name text not null,
  avg_score numeric(6,2) not null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (group_id, student_id)
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  title text not null,
  status text not null default 'draft' check (status in
    ('draft','uploaded','transcribing','transcribed','evaluating','evaluated','approved','failed')),
  error text,
  group_insights jsonb, -- group_level output of the evaluation (SPEC §10.5 step 6, AI-10)
  created_at timestamptz not null default now()
);

create table public.recordings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete set null,
  original_filename text not null,
  storage_path text not null,
  offset_seconds numeric(8,2) not null default 0,
  ignored boolean not null default false,
  match_confidence numeric(4,3),
  status text not null default 'uploaded' check (status in ('uploaded','transcribing','transcribed','failed')),
  error text,
  created_at timestamptz not null default now()
);

create table public.transcript_segments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  recording_id uuid not null references public.recordings(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete set null,
  start_sec numeric(10,2) not null,
  end_sec numeric(10,2) not null,
  text text not null,
  created_at timestamptz not null default now()
);

create table public.speaking_stats (
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  speaking_seconds numeric(10,2) not null,
  share_percent numeric(5,2) not null,
  word_count int not null,
  primary key (session_id, student_id)
);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'suggested' check (status in ('suggested','approved','not_evaluable')),
  scores jsonb not null,
  score_rationale text,
  total_score int not null check (total_score between 0 and 100),
  misconceptions jsonb not null,
  missing_concepts jsonb not null,
  strengths jsonb not null default '[]',
  summary text not null,
  model text not null,
  prompt_version text not null,
  raw_output jsonb,
  teacher_edited boolean not null default false,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create table public.score_entries (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('session','post_test')),
  source_id uuid not null,
  points int not null,
  created_at timestamptz not null default now(),
  unique (source_type, source_id, student_id)
);

-- leaderboard (only approved sources ever write score_entries) ----------------
create view public.leaderboard_view
with (security_invoker = true) as
select
  se.class_id,
  se.student_id,
  p.full_name,
  sum(se.points)::int as total_points,
  count(*)::int as source_count,
  rank() over (partition by se.class_id order by sum(se.points) desc)::int as rank
from public.score_entries se
join public.profiles p on p.id = se.student_id
group by se.class_id, se.student_id, p.full_name;

-- indexes --------------------------------------------------------------------
create index on public.classes (teacher_id);
create index on public.class_members (student_id);
create index on public.topics (class_id);
create index on public.questions (topic_id);
create index on public.assessments (class_id);
create index on public.assessments (topic_id);
create index on public.assessment_questions (question_id);
create index on public.attempts (assessment_id);
create index on public.attempts (student_id);
create index on public.violations (attempt_id);
create index on public.student_tiers (topic_id);
create index on public.grouping_runs (topic_id);
create index on public.groups (grouping_run_id);
create index on public.group_members (student_id);
create index on public.sessions (group_id);
create index on public.sessions (topic_id);
create index on public.recordings (session_id);
create index on public.transcript_segments (session_id, start_sec);
create index on public.evaluations (session_id);
create index on public.score_entries (class_id);
