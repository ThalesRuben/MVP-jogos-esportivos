-- Jogos Escolares Pro / MVP
-- Schema inicial: profiles, championships, teams, athletes, matches, results, goal_scorers.
-- Autenticação via auth.users do Supabase. RLS habilitado em todas as tabelas.

create extension if not exists "pgcrypto";

-- ============================================================
-- profiles: 1:1 com auth.users (nome do professor, etc.)
-- ============================================================
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null unique,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- championships
-- ============================================================
create type public.sport_kind   as enum ('futsal', 'volei', 'basquete', 'handebol');
create type public.format_kind  as enum ('round_robin', 'groups', 'knockout');
create type public.champ_status as enum ('draft', 'active', 'finished');

create table public.championships (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  name         text not null,
  sport        public.sport_kind not null,
  category     text not null,
  location     text,
  start_date   date,
  end_date     date,
  format       public.format_kind not null default 'round_robin',
  status       public.champ_status not null default 'draft',
  public_slug  text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at   timestamptz not null default now()
);

create index championships_user_id_idx on public.championships(user_id);

-- ============================================================
-- teams
-- ============================================================
create table public.teams (
  id               uuid primary key default gen_random_uuid(),
  championship_id  uuid not null references public.championships(id) on delete cascade,
  name             text not null,
  coach_name       text,
  group_label      text,
  created_at       timestamptz not null default now(),
  unique (championship_id, name)
);

create index teams_championship_idx on public.teams(championship_id);

-- ============================================================
-- athletes
-- ============================================================
create table public.athletes (
  id             uuid primary key default gen_random_uuid(),
  team_id        uuid not null references public.teams(id) on delete cascade,
  name           text not null,
  birth_date     date,
  shirt_number   int,
  created_at     timestamptz not null default now(),
  unique (team_id, shirt_number)
);

create index athletes_team_idx on public.athletes(team_id);

-- ============================================================
-- matches
-- ============================================================
create type public.match_phase  as enum (
  'round_robin', 'group_stage',
  'round_of_16', 'quarterfinal', 'semifinal', 'final', 'third_place'
);
create type public.match_status as enum ('scheduled', 'finished');

create table public.matches (
  id               uuid primary key default gen_random_uuid(),
  championship_id  uuid not null references public.championships(id) on delete cascade,
  team_a_id        uuid references public.teams(id) on delete set null,
  team_b_id        uuid references public.teams(id) on delete set null,
  match_date       timestamptz,
  round            int not null,
  phase            public.match_phase not null default 'round_robin',
  location         text,
  status           public.match_status not null default 'scheduled',
  created_at       timestamptz not null default now(),
  check (team_a_id is null or team_b_id is null or team_a_id <> team_b_id)
);

create index matches_championship_idx on public.matches(championship_id);

-- ============================================================
-- results (1:1 com matches)
-- ============================================================
create table public.results (
  id            uuid primary key default gen_random_uuid(),
  match_id      uuid not null unique references public.matches(id) on delete cascade,
  goals_team_a  int  not null check (goals_team_a >= 0),
  goals_team_b  int  not null check (goals_team_b >= 0),
  created_at    timestamptz not null default now()
);

-- ============================================================
-- goal_scorers (artilharia)
-- ============================================================
create table public.goal_scorers (
  id          uuid primary key default gen_random_uuid(),
  match_id    uuid not null references public.matches(id) on delete cascade,
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  goals       int  not null check (goals > 0),
  created_at  timestamptz not null default now(),
  unique (match_id, athlete_id)
);

create index goal_scorers_athlete_idx on public.goal_scorers(athlete_id);

-- ============================================================
-- Trigger: criar profile ao confirmar signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email), new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Row-Level Security
-- ============================================================
alter table public.profiles      enable row level security;
alter table public.championships enable row level security;
alter table public.teams         enable row level security;
alter table public.athletes      enable row level security;
alter table public.matches       enable row level security;
alter table public.results       enable row level security;
alter table public.goal_scorers  enable row level security;

-- profiles: dono lê/atualiza próprio registro
create policy profiles_self_select on public.profiles
  for select using (auth.uid() = id);
create policy profiles_self_update on public.profiles
  for update using (auth.uid() = id);

-- championships: dono CRUD; público SELECT (portal)
create policy championships_owner_all on public.championships
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy championships_public_read on public.championships
  for select to anon using (true);

-- helper: usuário é dono do campeonato?
create or replace function public.owns_championship(c uuid)
returns boolean
language sql stable
as $$
  select exists (
    select 1 from public.championships where id = c and user_id = auth.uid()
  );
$$;

-- teams
create policy teams_owner_all on public.teams
  for all using (owns_championship(championship_id))
  with check (owns_championship(championship_id));
create policy teams_public_read on public.teams
  for select to anon using (true);

-- athletes (precisa subir até championship via team)
create or replace function public.owns_team(t uuid)
returns boolean
language sql stable
as $$
  select exists (
    select 1 from public.teams te
    join public.championships c on c.id = te.championship_id
    where te.id = t and c.user_id = auth.uid()
  );
$$;

create policy athletes_owner_all on public.athletes
  for all using (owns_team(team_id)) with check (owns_team(team_id));
create policy athletes_public_read on public.athletes
  for select to anon using (true);

-- matches
create policy matches_owner_all on public.matches
  for all using (owns_championship(championship_id))
  with check (owns_championship(championship_id));
create policy matches_public_read on public.matches
  for select to anon using (true);

-- results
create or replace function public.owns_match(m uuid)
returns boolean
language sql stable
as $$
  select exists (
    select 1 from public.matches ma
    join public.championships c on c.id = ma.championship_id
    where ma.id = m and c.user_id = auth.uid()
  );
$$;

create policy results_owner_all on public.results
  for all using (owns_match(match_id)) with check (owns_match(match_id));
create policy results_public_read on public.results
  for select to anon using (true);

create policy goal_scorers_owner_all on public.goal_scorers
  for all using (owns_match(match_id)) with check (owns_match(match_id));
create policy goal_scorers_public_read on public.goal_scorers
  for select to anon using (true);
