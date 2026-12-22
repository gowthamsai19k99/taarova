-- Contact number, a switch for new traveller accounts, and stricter phone checks.
alter table public.site_settings add column accounts_open boolean not null default false;
update public.site_settings set whatsapp = '917675983861' where id = 1;

alter table public.enquiries add constraint enquiries_phone_digits
  check (char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 8 and 15);

-- The hourly limit now compares digits, so adding spaces or dashes to a number doesn't get around it.
create or replace function private.limit_enquiries() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.enquiries
      where created_at > now() - interval '1 hour'
        and right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) = right(regexp_replace(new.phone, '[^0-9]', '', 'g'), 10)) >= 5
  or (select count(*) from public.enquiries where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many enquiries right now. Please try again later.';
  end if;
  return new;
end $$;
drop index public.enquiries_phone_idx;
