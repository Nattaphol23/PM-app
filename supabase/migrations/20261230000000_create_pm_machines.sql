create table public.pm_machines (
  id uuid primary key default gen_random_uuid(),
  code text not null check (char_length(code) between 1 and 40),
  emp_code text not null default '' check (char_length(emp_code) <= 40),
  user_name text not null default '' check (char_length(user_name) <= 200),
  job_title text not null default '' check (char_length(job_title) <= 200),
  department text not null default 'ไม่ระบุฝ่าย' check (char_length(department) between 1 and 120),
  location text not null default '' check (char_length(location) <= 200),
  service_date date,
  use_status text not null default '' check (use_status in ('', 'In use', 'Standby')),
  machine_type text not null default '' check (machine_type in ('', 'Laptop', 'PC')),
  brand text not null default '' check (char_length(brand) <= 100),
  monitor text not null default '' check (char_length(monitor) <= 200),
  ups text not null default '' check (char_length(ups) <= 200),
  dust_done boolean not null default false,
  software_done boolean not null default false,
  signed boolean not null default false,
  dust_from_excel_x boolean not null default false,
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
comment on column public.pm_machines.dust_from_excel_x is 'Dust cleaning was marked "x" in the source Excel file and read as done';
comment on column public.pm_machines.deleted_at is 'Soft delete: the app hides the row, the data stays recoverable';

create unique index pm_machines_code_live on public.pm_machines (code) where deleted_at is null;

-- The app needs no login, so the server identifies itself with a secret header.
-- Only the hash is stored here; the public API key alone reads nothing.
-- After running this file, add the hash of your own PM_APP_KEY (see README).
create schema pm_private;
revoke all on schema pm_private from public;
create table pm_private.app_key (key_hash text primary key);
alter table pm_private.app_key enable row level security;

create function pm_private.has_app_key() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from pm_private.app_key
    where key_hash = encode(sha256(convert_to(coalesce(
      nullif(current_setting('request.headers', true), '')::json ->> 'x-pm-key', ''), 'UTF8')), 'hex')
  )
$$;
revoke all on function pm_private.has_app_key() from public;
grant usage on schema pm_private to anon;
grant execute on function pm_private.has_app_key() to anon;

create function pm_private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger pm_machines_touch before update on public.pm_machines
  for each row execute function pm_private.touch_updated_at();

alter table public.pm_machines enable row level security;
revoke all on public.pm_machines from anon, authenticated;
grant select, insert, update on public.pm_machines to anon;

create policy "app server reads" on public.pm_machines for select to anon
  using ((select pm_private.has_app_key()));
create policy "app server adds" on public.pm_machines for insert to anon
  with check ((select pm_private.has_app_key()));
create policy "app server edits" on public.pm_machines for update to anon
  using ((select pm_private.has_app_key())) with check ((select pm_private.has_app_key()));
