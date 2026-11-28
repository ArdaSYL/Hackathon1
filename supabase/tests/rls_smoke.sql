-- RLS smoke test: run as `authenticated` with a fake JWT subject.
\set ON_ERROR_STOP on
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- profiles are created by the 0004 trigger from sign-up metadata
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a','t@x','{"role":"teacher","full_name":"Öğretmen"}'),
  ('00000000-0000-0000-0000-00000000000b','s@x','{"role":"student","full_name":"Öğrenci"}'),
  ('00000000-0000-0000-0000-00000000000c','o@x','{"role":"hacker"}');
do $$ begin
  if (select role from public.profiles where id = '00000000-0000-0000-0000-00000000000c') <> 'student' then
    raise exception 'invalid role should fall back to student';
  end if;
  if (select count(*) from public.profiles) <> 3 then raise exception 'profile trigger failed'; end if;
end $$;
insert into public.classes (id, teacher_id, name, grade, section, term, join_code)
values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Fen',7,'A','2026','ABCDEF');
insert into public.class_members values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b',now());
insert into public.topics (id, class_id, title, difficulty) values ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Kuvvet','medium');
insert into public.questions (topic_id, text, options, correct_index, difficulty)
values ('20000000-0000-0000-0000-000000000001','Soru','["a","b","c","d","e"]',2,'easy');
insert into public.score_entries (class_id, student_id, source_type, source_id, points)
values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','session',gen_random_uuid(),80);

set role authenticated;

-- student b
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
do $$ begin
  if (select count(*) from public.questions) <> 0 then raise exception 'student can read questions'; end if;
  if (select count(*) from public.classes) <> 1 then raise exception 'student cannot read own class'; end if;
  if (select count(*) from public.topics) <> 1 then raise exception 'student cannot read topic'; end if;
  if (select count(*) from public.leaderboard_view) <> 1 then raise exception 'student cannot read leaderboard'; end if;
  if (select count(*) from public.attempts) <> 0 then raise exception 'student can read attempts'; end if;
end $$;

-- outsider c
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c',false);
do $$ begin
  if (select count(*) from public.classes) <> 0 then raise exception 'outsider reads class'; end if;
  if (select count(*) from public.score_entries) <> 0 then raise exception 'outsider reads scores'; end if;
end $$;

-- teacher a
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
do $$ begin
  if (select count(*) from public.questions) <> 1 then raise exception 'teacher cannot read questions'; end if;
  if (select count(*) from public.profiles) <> 2 then raise exception 'teacher should see self + own student'; end if;
end $$;
reset role;
select 'RLS smoke test passed' as result;
