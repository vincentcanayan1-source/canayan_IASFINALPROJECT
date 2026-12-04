-- Run in Supabase: SQL Editor > New query > paste > Run
-- Returns usernames + join date ONLY (never password_hash), and only if the caller's login is valid.

create or replace function public.list_users(p_username text, p_password text)
returns table (username text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not exists (
    select 1 from public.users u
    where u.username = p_username
      and u.password_hash = crypt(p_password, u.password_hash)
  ) then
    return;   -- bad login: return nothing
  end if;

  return query
    select u.username, u.created_at from public.users u order by u.created_at;
end;
$$;

grant execute on function public.list_users(text, text) to anon;
