-- ============================================================================
-- HoCo First-Home Navigator — Multi-User Progress Sync & Strict RLS Schema
-- Run this script once in the Supabase SQL Editor.
-- ============================================================================

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_step_ids text[] not null default '{}',
  active_step_id text not null default 'step-pull-credit-reports',
  household_income integer not null default 95000 check (household_income >= 0),
  applicant_mode text not null default 'joint_both_adults'
    check (applicant_mode in ('joint_both_adults', 'single_adult_1', 'single_adult_2')),
  household_inputs jsonb not null default '{}'::jsonb,
  checked_micro_steps jsonb not null default '{}'::jsonb,
  checked_documents jsonb not null default '{}'::jsonb,
  schema_version text not null default '1.0.0',
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.user_progress is
  'Per-user cross-device homebuyer roadmap progress and What-If household configuration for Howard County, MD.';

-- Automatically maintain UTC updated_at timestamp on every update
create or replace function public.set_user_progress_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_user_progress_updated_at on public.user_progress;
create trigger trg_user_progress_updated_at
before update on public.user_progress
for each row
execute function public.set_user_progress_updated_at();

-- ============================================================================
-- Strict Row-Level Security (RLS) Isolation
-- Users can ONLY read, insert, update, or delete their own row (auth.uid() = user_id).
-- ============================================================================

alter table public.user_progress enable row level security;
alter table public.user_progress force row level security;

revoke all on table public.user_progress from public;
revoke all on table public.user_progress from anon;
grant select, insert, update, delete on table public.user_progress to authenticated;

drop policy if exists "Users can read only their own progress" on public.user_progress;
create policy "Users can read only their own progress"
  on public.user_progress
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert only their own progress" on public.user_progress;
create policy "Users can insert only their own progress"
  on public.user_progress
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update only their own progress" on public.user_progress;
create policy "Users can update only their own progress"
  on public.user_progress
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete only their own progress" on public.user_progress;
create policy "Users can delete only their own progress"
  on public.user_progress
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
