-- When an admin has turned on two-step login, a password alone no longer gives admin rights.
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
    and (coalesce((select auth.jwt())->>'aal', '') = 'aal2'
      or not exists (select 1 from auth.mfa_factors where user_id = (select auth.uid()) and status = 'verified'))
$$;
