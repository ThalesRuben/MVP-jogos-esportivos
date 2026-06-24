-- ============================================================
-- 0003_multi_tenant.sql
-- Multi-tenant: schools + memberships + papéis (school_admin/teacher/student).
-- Migra dados existentes: cada profile vira admin de uma escola "Minha Escola — <nome>".
-- thalesruben27@gmail.com vira super_admin.
-- ============================================================

begin;

-- ============================================================
-- 1. Tipos
-- ============================================================
create type public.member_role as enum ('school_admin', 'teacher', 'student');

-- ============================================================
-- 2. Tabelas novas
-- ============================================================
create table public.schools (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  join_code   text not null unique default upper(encode(gen_random_bytes(3), 'hex')),
  plan        text not null default 'free' check (plan in ('free', 'pro')),
  created_at  timestamptz not null default now()
);

create table public.memberships (
  id          uuid primary key default gen_random_uuid(),
  school_id   uuid not null references public.schools(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        public.member_role not null,
  created_at  timestamptz not null default now(),
  unique (school_id, user_id)
);
create index memberships_user_idx   on public.memberships(user_id);
create index memberships_school_idx on public.memberships(school_id);

create table public.student_athlete_links (
  membership_id  uuid primary key references public.memberships(id) on delete cascade,
  athlete_id     uuid not null unique references public.athletes(id) on delete cascade,
  created_at     timestamptz not null default now()
);

-- ============================================================
-- 3. profiles.is_super_admin
-- ============================================================
alter table public.profiles add column is_super_admin boolean not null default false;
update public.profiles set is_super_admin = true where email = 'thalesruben27@gmail.com';

-- ============================================================
-- 4. Backfill: cada profile vira admin de uma escola "Minha Escola — <nome>"
-- ============================================================
do $$
declare
  prof record;
  v_school_id uuid;
begin
  for prof in select id, name, email from public.profiles loop
    insert into public.schools (name)
    values ('Minha Escola — ' || coalesce(prof.name, prof.email))
    returning id into v_school_id;

    insert into public.memberships (school_id, user_id, role)
    values (v_school_id, prof.id, 'school_admin');
  end loop;
end $$;

-- ============================================================
-- 5. Remove policies/helpers antigos ANTES de mexer no schema
--    (policies dependem da coluna user_id; têm que sair primeiro)
-- ============================================================
drop policy if exists championships_owner_all on public.championships;
drop policy if exists teams_owner_all         on public.teams;
drop policy if exists athletes_owner_all      on public.athletes;
drop policy if exists matches_owner_all       on public.matches;
drop policy if exists results_owner_all       on public.results;
drop policy if exists goal_scorers_owner_all  on public.goal_scorers;

drop function if exists public.owns_championship(uuid);
drop function if exists public.owns_team(uuid);
drop function if exists public.owns_match(uuid);

-- ============================================================
-- 6. championships: troca user_id por school_id
-- ============================================================
alter table public.championships add column school_id uuid references public.schools(id) on delete cascade;

update public.championships c
set school_id = m.school_id
from public.memberships m
where m.user_id = c.user_id and m.role = 'school_admin';

drop index if exists championships_user_id_idx;
alter table public.championships drop column user_id;
alter table public.championships alter column school_id set not null;
create index championships_school_idx on public.championships(school_id);

-- ============================================================
-- 7. Helpers (SECURITY DEFINER pra evitar recursão de RLS)
-- ============================================================
create or replace function public.is_super_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select is_super_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_school_member(p_school_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where school_id = p_school_id and user_id = auth.uid()
  );
$$;

create or replace function public.can_manage_school(p_school_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where school_id = p_school_id
      and user_id = auth.uid()
      and role in ('school_admin', 'teacher')
  );
$$;

create or replace function public.school_of_championship(p_championship_id uuid)
returns uuid
language sql stable security definer set search_path = public
as $$
  select school_id from public.championships where id = p_championship_id;
$$;

create or replace function public.school_of_team(p_team_id uuid)
returns uuid
language sql stable security definer set search_path = public
as $$
  select c.school_id
  from public.teams t
  join public.championships c on c.id = t.championship_id
  where t.id = p_team_id;
$$;

create or replace function public.school_of_match(p_match_id uuid)
returns uuid
language sql stable security definer set search_path = public
as $$
  select c.school_id
  from public.matches m
  join public.championships c on c.id = m.championship_id
  where m.id = p_match_id;
$$;

-- ============================================================
-- 8. RLS nas novas tabelas
-- ============================================================
alter table public.schools                enable row level security;
alter table public.memberships            enable row level security;
alter table public.student_athlete_links  enable row level security;

create policy schools_member_read on public.schools
  for select using (is_school_member(id) or is_super_admin());
create policy schools_admin_update on public.schools
  for update using (
    exists (
      select 1 from public.memberships m
      where m.school_id = schools.id
        and m.user_id = auth.uid()
        and m.role = 'school_admin'
    ) or is_super_admin()
  );
-- INSERT direto bloqueado; use create_school()

create policy memberships_self_read on public.memberships
  for select using (user_id = auth.uid() or is_school_member(school_id) or is_super_admin());
create policy memberships_admin_write on public.memberships
  for all using (
    exists (
      select 1 from public.memberships m
      where m.school_id = memberships.school_id
        and m.user_id = auth.uid()
        and m.role = 'school_admin'
    ) or is_super_admin()
  )
  with check (
    exists (
      select 1 from public.memberships m
      where m.school_id = memberships.school_id
        and m.user_id = auth.uid()
        and m.role = 'school_admin'
    ) or is_super_admin()
  );
-- Usuário NÃO insere própria membership por aqui; use join_school_by_code()

create policy sal_read on public.student_athlete_links
  for select using (
    exists (
      select 1 from public.memberships m
      where m.id = student_athlete_links.membership_id
        and (m.user_id = auth.uid() or can_manage_school(m.school_id))
    ) or is_super_admin()
  );
create policy sal_manage on public.student_athlete_links
  for all using (
    exists (
      select 1 from public.memberships m
      where m.id = student_athlete_links.membership_id
        and can_manage_school(m.school_id)
    ) or is_super_admin()
  )
  with check (
    exists (
      select 1 from public.memberships m
      where m.id = student_athlete_links.membership_id
        and can_manage_school(m.school_id)
    ) or is_super_admin()
  );

-- ============================================================
-- 9. RLS nas tabelas existentes (reescrita)
-- ============================================================
create policy championships_school_read on public.championships
  for select using (is_school_member(school_id) or is_super_admin());
create policy championships_manage on public.championships
  for all using (can_manage_school(school_id) or is_super_admin())
  with check (can_manage_school(school_id) or is_super_admin());

create policy teams_school_read on public.teams
  for select using (is_school_member(school_of_championship(championship_id)) or is_super_admin());
create policy teams_manage on public.teams
  for all using (can_manage_school(school_of_championship(championship_id)) or is_super_admin())
  with check (can_manage_school(school_of_championship(championship_id)) or is_super_admin());

create policy athletes_school_read on public.athletes
  for select using (is_school_member(school_of_team(team_id)) or is_super_admin());
create policy athletes_manage on public.athletes
  for all using (can_manage_school(school_of_team(team_id)) or is_super_admin())
  with check (can_manage_school(school_of_team(team_id)) or is_super_admin());

create policy matches_school_read on public.matches
  for select using (is_school_member(school_of_championship(championship_id)) or is_super_admin());
create policy matches_manage on public.matches
  for all using (can_manage_school(school_of_championship(championship_id)) or is_super_admin())
  with check (can_manage_school(school_of_championship(championship_id)) or is_super_admin());

create policy results_school_read on public.results
  for select using (is_school_member(school_of_match(match_id)) or is_super_admin());
create policy results_manage on public.results
  for all using (can_manage_school(school_of_match(match_id)) or is_super_admin())
  with check (can_manage_school(school_of_match(match_id)) or is_super_admin());

create policy goal_scorers_school_read on public.goal_scorers
  for select using (is_school_member(school_of_match(match_id)) or is_super_admin());
create policy goal_scorers_manage on public.goal_scorers
  for all using (can_manage_school(school_of_match(match_id)) or is_super_admin())
  with check (can_manage_school(school_of_match(match_id)) or is_super_admin());

create policy profiles_super_admin_read on public.profiles
  for select using (is_super_admin());

-- ============================================================
-- 10. Funções para signup (criar escola / entrar com código)
-- ============================================================
create or replace function public.create_school(p_name text)
returns public.schools
language plpgsql security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_school public.schools;
begin
  if v_user is null then
    raise exception 'must be authenticated';
  end if;
  if length(coalesce(p_name, '')) < 2 then
    raise exception 'school name too short';
  end if;

  insert into public.schools (name) values (p_name) returning * into v_school;
  insert into public.memberships (school_id, user_id, role)
  values (v_school.id, v_user, 'school_admin');

  return v_school;
end;
$$;

create or replace function public.join_school_by_code(p_code text, p_role public.member_role)
returns public.schools
language plpgsql security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_school public.schools;
begin
  if v_user is null then
    raise exception 'must be authenticated';
  end if;
  if p_role not in ('teacher', 'student') then
    raise exception 'role must be teacher or student';
  end if;

  select * into v_school from public.schools where join_code = upper(p_code);
  if not found then
    raise exception 'invalid join code';
  end if;

  insert into public.memberships (school_id, user_id, role)
  values (v_school.id, v_user, p_role)
  on conflict (school_id, user_id) do nothing;

  return v_school;
end;
$$;

grant execute on function public.create_school(text)                            to authenticated;
grant execute on function public.join_school_by_code(text, public.member_role)  to authenticated;

commit;
