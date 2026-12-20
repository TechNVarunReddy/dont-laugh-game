-- One-time setup for the DON'T LAUGH global leaderboard.
-- Supabase dashboard > SQL Editor > paste this > Run.

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  name        text    not null check (char_length(name) between 1 and 24),
  survived_ms integer not null check (survived_ms between 0 and 1800000),
  duration    integer not null check (duration in (30, 60, 120)),
  difficulty  text    not null check (difficulty in ('easy', 'normal', 'extreme')),
  game_type   text    not null check (game_type in ('classic', 'endless', 'daily', 'versus')),
  won         boolean not null default false,
  points      integer not null check (points between 0 and 50000),
  day         text    check (day is null or day ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at  timestamptz not null default now(),
  -- a timed round can't last longer than its duration
  constraint timed_rounds_fit check (game_type = 'endless' or survived_ms <= duration * 1000)
);

create index if not exists scores_points_idx on public.scores (points desc);
create index if not exists scores_day_idx on public.scores (day) where day is not null;

-- Anyone may read and add scores, nobody may edit or delete them via the API.
alter table public.scores enable row level security;
create policy "read scores"   on public.scores for select using (true);
create policy "insert scores" on public.scores for insert with check (true);
