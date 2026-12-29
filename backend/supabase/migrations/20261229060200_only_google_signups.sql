create function public.only_google_signups(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  if event -> 'user' -> 'app_metadata' ->> 'provider' is distinct from 'google' then
    return jsonb_build_object(
      'error', jsonb_build_object('http_code', 403, 'message', 'Sign in with Google to use this application.')
    );
  end if;
  return '{}'::jsonb;
end;
$$;

revoke execute on function public.only_google_signups(jsonb) from public, anon, authenticated;
grant execute on function public.only_google_signups(jsonb) to supabase_auth_admin;
