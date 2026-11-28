-- Birlikte — Storage bucket + policies, Realtime publication (docs/SPEC.md §7.2, §17).

-- Private bucket for per-participant Zoom audio. Path: {class_id}/{session_id}/{filename}
insert into storage.buckets (id, name, public, file_size_limit)
values ('recordings', 'recordings', false, 26214400) -- 25 MB, keep in sync with MAX_AUDIO_MB
on conflict (id) do nothing;

create policy recordings_teacher_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recordings'
    and public.is_class_teacher(((storage.foldername(name))[1])::uuid)
  );

create policy recordings_teacher_read on storage.objects for select to authenticated
  using (
    bucket_id = 'recordings'
    and public.is_class_teacher(((storage.foldername(name))[1])::uuid)
  );

create policy recordings_teacher_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'recordings'
    and public.is_class_teacher(((storage.foldername(name))[1])::uuid)
  );

-- Realtime for the live exam monitor (teacher RLS still applies to the stream).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.attempts;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.violations;
    exception when duplicate_object then null;
    end;
  end if;
end $$;
