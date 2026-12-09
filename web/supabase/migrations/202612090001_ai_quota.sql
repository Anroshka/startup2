create table if not exists public.jobpilot_ai_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('free', 'pro'))
);
create table if not exists public.jobpilot_ai_usage (
  scope text not null,
  period date not null,
  requests integer not null check (requests >= 0),
  primary key (scope, period)
);
alter table public.jobpilot_ai_plans enable row level security;
alter table public.jobpilot_ai_usage enable row level security;
revoke all on public.jobpilot_ai_plans, public.jobpilot_ai_usage from anon, authenticated;

create or replace function public.jobpilot_reserve_ai()
returns table (allowed boolean, plan text, reason text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
  month_start date := date_trunc('month', timezone('UTC', now()))::date;
  current_plan text;
  global_count integer;
  account_count integer;
  account_cap integer;
begin
  if account is null then
    raise exception 'authentication required';
  end if;
  select p.plan into current_plan from public.jobpilot_ai_plans p where p.user_id = account;
  current_plan := coalesce(current_plan, 'free');
  account_cap := case current_plan when 'pro' then 24 else 3 end;
  insert into public.jobpilot_ai_usage values ('global', month_start, 0) on conflict do nothing;
  select u.requests into global_count from public.jobpilot_ai_usage u
    where u.scope = 'global' and u.period = month_start for update;
  if global_count >= 300 then
    return query select false, current_plan, 'budget'::text;
    return;
  end if;
  insert into public.jobpilot_ai_usage values (account::text, month_start, 0) on conflict do nothing;
  select u.requests into account_count from public.jobpilot_ai_usage u
    where u.scope = account::text and u.period = month_start for update;
  if account_count >= account_cap then
    return query select false, current_plan, 'plan'::text;
    return;
  end if;
  update public.jobpilot_ai_usage set requests = requests + 1
    where scope in ('global', account::text) and period = month_start;
  return query select true, current_plan, 'reserved'::text;
end;
$$;
revoke all on function public.jobpilot_reserve_ai() from public, anon;
grant execute on function public.jobpilot_reserve_ai() to authenticated;
