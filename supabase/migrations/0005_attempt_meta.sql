-- SEC (SPEC §12.4): record "fullscreen not supported" as attempt meta, not as a violation.
alter table public.attempts add column if not exists fullscreen_supported boolean;
