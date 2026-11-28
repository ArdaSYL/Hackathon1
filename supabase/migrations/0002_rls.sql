-- Birlikte — Row Level Security (docs/SPEC.md §7.2). Second line of defence:
-- the app server checks role + ownership before every query (src/lib/auth).
-- Default: deny everything. Student writes go through server routes only.

-- helper functions (security definer → no recursive RLS evaluation) ----------
create or replace function public.is_class_teacher(p_class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from classes c where c.id = p_class_id and c.teacher_id = auth.uid());
$$;

create or replace function public.is_class_member(p_class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from class_members m where m.class_id = p_class_id and m.student_id = auth.uid());
$$;

create or replace function public.teaches_topic(p_topic_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from topics t join classes c on c.id = t.class_id
                 where t.id = p_topic_id and c.teacher_id = auth.uid());
$$;

create or replace function public.teaches_assessment(p_assessment_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from assessments a join classes c on c.id = a.class_id
                 where a.id = p_assessment_id and c.teacher_id = auth.uid());
$$;

create or replace function public.teaches_attempt(p_attempt_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from attempts at join assessments a on a.id = at.assessment_id
                 join classes c on c.id = a.class_id
                 where at.id = p_attempt_id and c.teacher_id = auth.uid());
$$;

create or replace function public.teaches_grouping_run(p_run_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from grouping_runs r where r.id = p_run_id and public.teaches_topic(r.topic_id));
$$;

create or replace function public.teaches_group(p_group_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from groups g where g.id = p_group_id and public.teaches_grouping_run(g.grouping_run_id));
$$;

create or replace function public.teaches_session(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from sessions s where s.id = p_session_id and public.teaches_topic(s.topic_id));
$$;

create or replace function public.teaches_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from class_members m join classes c on c.id = m.class_id
                 where m.student_id = p_student_id and c.teacher_id = auth.uid());
$$;

-- enable RLS everywhere -----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.topics enable row level security;
alter table public.questions enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.attempts enable row level security;
alter table public.answers enable row level security;
alter table public.violations enable row level security;
alter table public.student_tiers enable row level security;
alter table public.grouping_runs enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.sessions enable row level security;
alter table public.recordings enable row level security;
alter table public.transcript_segments enable row level security;
alter table public.speaking_stats enable row level security;
alter table public.evaluations enable row level security;
alter table public.score_entries enable row level security;

-- profiles ------------------------------------------------------------------
create policy profiles_self_read on public.profiles for select using (id = auth.uid());
create policy profiles_teacher_read on public.profiles for select using (public.teaches_student(id));

-- classes -------------------------------------------------------------------
create policy classes_teacher_all on public.classes for all
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy classes_member_read on public.classes for select using (public.is_class_member(id));

-- class_members -------------------------------------------------------------
create policy members_teacher_read on public.class_members for select using (public.is_class_teacher(class_id));
create policy members_teacher_delete on public.class_members for delete using (public.is_class_teacher(class_id));
create policy members_self_read on public.class_members for select using (student_id = auth.uid());

-- topics --------------------------------------------------------------------
create policy topics_teacher_all on public.topics for all
  using (public.is_class_teacher(class_id)) with check (public.is_class_teacher(class_id));
create policy topics_member_read on public.topics for select using (public.is_class_member(class_id));

-- questions: TEACHER ONLY (answer key) ----------------------------------------
create policy questions_teacher_all on public.questions for all
  using (public.teaches_topic(topic_id)) with check (public.teaches_topic(topic_id));

-- assessments: teacher CRUD; students get a projection via the server only ----
create policy assessments_teacher_all on public.assessments for all
  using (public.is_class_teacher(class_id)) with check (public.is_class_teacher(class_id));
create policy assessment_questions_teacher_all on public.assessment_questions for all
  using (public.teaches_assessment(assessment_id)) with check (public.teaches_assessment(assessment_id));

-- teacher read-only (Realtime needs select); writes happen server-side --------
create policy attempts_teacher_read on public.attempts for select using (public.teaches_assessment(assessment_id));
create policy answers_teacher_read on public.answers for select using (public.teaches_attempt(attempt_id));
create policy violations_teacher_read on public.violations for select using (public.teaches_attempt(attempt_id));
create policy tiers_teacher_read on public.student_tiers for select using (public.teaches_topic(topic_id));
create policy runs_teacher_read on public.grouping_runs for select using (public.teaches_topic(topic_id));
create policy groups_teacher_read on public.groups for select using (public.teaches_grouping_run(grouping_run_id));
create policy group_members_teacher_read on public.group_members for select using (public.teaches_group(group_id));
create policy sessions_teacher_read on public.sessions for select using (public.teaches_topic(topic_id));
create policy recordings_teacher_read on public.recordings for select using (public.teaches_session(session_id));
create policy segments_teacher_read on public.transcript_segments for select using (public.teaches_session(session_id));
create policy speaking_teacher_read on public.speaking_stats for select using (public.teaches_session(session_id));
create policy evaluations_teacher_read on public.evaluations for select using (public.teaches_session(session_id));

-- score entries / leaderboard: class teacher and class members --------------
create policy scores_teacher_read on public.score_entries for select using (public.is_class_teacher(class_id));
create policy scores_member_read on public.score_entries for select using (public.is_class_member(class_id));
