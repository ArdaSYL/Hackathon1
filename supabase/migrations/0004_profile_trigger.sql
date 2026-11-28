-- Create a profile row automatically when a user signs up (role + full_name come from
-- the sign-up metadata; the app validates them with zod before calling signUp).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  v_name text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
begin
  if v_role not in ('teacher', 'student') then
    v_role := 'student';
  end if;
  insert into public.profiles (id, role, full_name) values (new.id, v_role, v_name)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
