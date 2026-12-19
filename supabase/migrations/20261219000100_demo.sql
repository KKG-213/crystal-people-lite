begin;
create table public.crystal_demo_sessions (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  workspace_hash text not null check (workspace_hash ~ '^[a-f0-9]{64}$'),
  role text not null check (role in ('manager','employee')),
  employee_id integer check (employee_id between 1 and 20),
  expires_at timestamptz not null,
  check ((role='manager' and employee_id is null) or (role='employee' and employee_id is not null))
);
create table public.crystal_demo_reviews (
  workspace_hash text not null check (workspace_hash ~ '^[a-f0-9]{64}$'),
  employee_id integer not null check (employee_id between 1 and 20),
  review_month date not null check (extract(day from review_month)=1),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  comment text not null check (char_length(btrim(comment)) between 1 and 1000),
  next_step text check (char_length(next_step)<=300),
  updated_at timestamptz not null default now(),
  primary key (workspace_hash,employee_id,review_month)
);
create table public.crystal_demo_ai_quota (
  workspace_hash text not null,
  minute_at timestamptz not null,
  primary key(workspace_hash,minute_at)
);
alter table public.crystal_demo_sessions enable row level security;
alter table public.crystal_demo_reviews enable row level security;
alter table public.crystal_demo_ai_quota enable row level security;
revoke all on public.crystal_demo_sessions,public.crystal_demo_reviews,public.crystal_demo_ai_quota from anon, authenticated;
grant select,insert,update,delete on public.crystal_demo_sessions,public.crystal_demo_reviews,public.crystal_demo_ai_quota to service_role;
commit;
