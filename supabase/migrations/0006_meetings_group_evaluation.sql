-- Birlikte — meeting times, post-meeting tests per group, group-level evaluation (ADR-020..022).

-- ADR-020: each group has a scheduled meeting time (shown to the group's students).
alter table public.groups add column if not exists meeting_at timestamptz;

-- ADR-021: a post-meeting test is copied once per group and opens by itself at
-- meeting_at + 40 minutes (scheduled_start_at). group_id null = whole class (placement).
alter table public.assessments
  add column if not exists group_id uuid references public.groups(id) on delete cascade;
alter table public.assessments add column if not exists scheduled_start_at timestamptz;
create index if not exists assessments_group_id_idx on public.assessments (group_id);

-- ADR-022: one recording per meeting, evaluated as a whole. One row per session; on approval
-- every group member receives total_score as a 'session' score entry.
create table if not exists public.group_evaluations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.sessions(id) on delete cascade,
  status text not null default 'suggested' check (status in ('suggested','approved')),
  scores jsonb not null,
  score_rationale text,
  total_score int not null check (total_score between 0 and 100),
  misconceptions jsonb not null default '[]',
  missing_concepts jsonb not null default '[]',
  strengths jsonb not null default '[]',
  summary text not null,
  discussion_note text,
  model text not null,
  prompt_version text not null,
  raw_output jsonb,
  teacher_edited boolean not null default false,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.group_evaluations enable row level security;
drop policy if exists group_evaluations_teacher_read on public.group_evaluations;
create policy group_evaluations_teacher_read on public.group_evaluations
  for select using (public.teaches_session(session_id));

-- A whole-meeting recording is larger than one participant's file: 50 MB (Supabase free
-- plan maximum). Keep in sync with MAX_AUDIO_MB.
update storage.buckets set file_size_limit = 52428800 where id = 'recordings';
