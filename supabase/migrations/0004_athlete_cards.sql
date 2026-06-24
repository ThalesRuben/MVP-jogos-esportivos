-- ============================================================
-- 0004_athlete_cards.sql
-- Cartas de atleta (estilo FIFA): 5 atributos 0-99 + overall (média).
-- 3 RPCs públicas: ranking global, ranking de escola, ranking dentro do campeonato.
-- ============================================================

begin;

-- ============================================================
-- 1. Tabela athlete_stats (1:1 com athletes)
-- ============================================================
create table public.athlete_stats (
  athlete_id   uuid primary key references public.athletes(id) on delete cascade,
  tecnica      int not null default 50 check (tecnica     between 0 and 99),
  fisico       int not null default 50 check (fisico      between 0 and 99),
  disciplina   int not null default 50 check (disciplina  between 0 and 99),
  lideranca    int not null default 50 check (lideranca   between 0 and 99),
  mentalidade  int not null default 50 check (mentalidade between 0 and 99),
  overall      int generated always as (
                 (tecnica + fisico + disciplina + lideranca + mentalidade) / 5
               ) stored,
  updated_by   uuid references public.profiles(id) on delete set null,
  updated_at   timestamptz not null default now()
);

create index athlete_stats_overall_idx on public.athlete_stats(overall desc);

-- ============================================================
-- 2. Trigger: cria stats default quando atleta é cadastrado
-- ============================================================
create or replace function public.handle_new_athlete()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.athlete_stats (athlete_id) values (new.id)
  on conflict (athlete_id) do nothing;
  return new;
end;
$$;

create trigger on_athlete_created
  after insert on public.athletes
  for each row execute function public.handle_new_athlete();

-- ============================================================
-- 3. Backfill: stats default pros atletas existentes
-- ============================================================
insert into public.athlete_stats (athlete_id)
select id from public.athletes
on conflict (athlete_id) do nothing;

-- ============================================================
-- 4. RLS
-- ============================================================
alter table public.athlete_stats enable row level security;

create policy athlete_stats_school_read on public.athlete_stats
  for select using (
    is_school_member(school_of_team((select team_id from public.athletes where id = athlete_stats.athlete_id)))
    or is_super_admin()
  );

create policy athlete_stats_manage on public.athlete_stats
  for all using (
    can_manage_school(school_of_team((select team_id from public.athletes where id = athlete_stats.athlete_id)))
    or is_super_admin()
  )
  with check (
    can_manage_school(school_of_team((select team_id from public.athletes where id = athlete_stats.athlete_id)))
    or is_super_admin()
  );

-- ============================================================
-- 5. RPCs públicas pra ranking
-- ============================================================

-- Top N global (pra landing page)
create or replace function public.get_global_ranking(p_limit int default 10)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_agg(r), '[]'::jsonb)
  from (
    select
      a.id            as athlete_id,
      a.name          as athlete_name,
      a.shirt_number,
      t.name          as team_name,
      c.name          as championship_name,
      c.sport,
      s.name          as school_name,
      st.tecnica, st.fisico, st.disciplina, st.lideranca, st.mentalidade,
      st.overall
    from public.athlete_stats st
    join public.athletes      a on a.id = st.athlete_id
    join public.teams         t on t.id = a.team_id
    join public.championships c on c.id = t.championship_id
    join public.schools       s on s.id = c.school_id
    order by st.overall desc, a.name
    limit greatest(1, least(coalesce(p_limit, 10), 50))
  ) r
$$;

-- Ranking de toda a escola por código
create or replace function public.get_school_ranking(p_code text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  with sc as (
    select id, name, join_code from public.schools where join_code = upper(p_code) limit 1
  )
  select case
    when not exists (select 1 from sc) then null::jsonb
    else jsonb_build_object(
      'school', (select to_jsonb(s) from sc s),
      'athletes', coalesce((
        select jsonb_agg(r)
        from (
          select
            a.id            as athlete_id,
            a.name          as athlete_name,
            a.shirt_number,
            t.name          as team_name,
            c.name          as championship_name,
            c.sport,
            st.tecnica, st.fisico, st.disciplina, st.lideranca, st.mentalidade,
            st.overall
          from public.athlete_stats st
          join public.athletes      a on a.id = st.athlete_id
          join public.teams         t on t.id = a.team_id
          join public.championships c on c.id = t.championship_id
          where c.school_id = (select id from sc)
          order by st.overall desc, a.name
        ) r
      ), '[]'::jsonb)
    )
  end
$$;

-- Atualiza get_public_championship pra incluir o ranking do campeonato
create or replace function public.get_public_championship(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with champ as (
    select
      id, name, sport, category, location,
      start_date, end_date, format, status, public_slug, created_at
    from public.championships
    where public_slug = p_slug
    limit 1
  )
  select case
    when not exists (select 1 from champ) then null::jsonb
    else jsonb_build_object(
      'championship', (select to_jsonb(c) from champ c),
      'teams', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', t.id,
            'name', t.name,
            'coach_name', t.coach_name,
            'group_label', t.group_label
          )
          order by t.name
        )
        from public.teams t
        where t.championship_id = (select id from champ)
      ), '[]'::jsonb),
      'matches', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', m.id,
            'team_a_id', m.team_a_id,
            'team_b_id', m.team_b_id,
            'round', m.round,
            'phase', m.phase,
            'status', m.status,
            'match_date', m.match_date,
            'location', m.location,
            'goals_team_a', r.goals_team_a,
            'goals_team_b', r.goals_team_b
          )
          order by m.round, m.match_date nulls last
        )
        from public.matches m
        left join public.results r on r.match_id = m.id
        where m.championship_id = (select id from champ)
      ), '[]'::jsonb),
      'scorers', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'athlete_id', a.id,
            'athlete_name', a.name,
            'team_id', a.team_id,
            'goals', s.total
          )
          order by s.total desc, a.name
        )
        from (
          select gs.athlete_id, sum(gs.goals)::int as total
          from public.goal_scorers gs
          join public.matches m on m.id = gs.match_id
          where m.championship_id = (select id from champ)
          group by gs.athlete_id
        ) s
        join public.athletes a on a.id = s.athlete_id
      ), '[]'::jsonb),
      'ranking', coalesce((
        select jsonb_agg(rr)
        from (
          select
            a.id            as athlete_id,
            a.name          as athlete_name,
            a.shirt_number,
            t.name          as team_name,
            st.tecnica, st.fisico, st.disciplina, st.lideranca, st.mentalidade,
            st.overall
          from public.athlete_stats st
          join public.athletes a on a.id = st.athlete_id
          join public.teams    t on t.id = a.team_id
          where t.championship_id = (select id from champ)
          order by st.overall desc, a.name
        ) rr
      ), '[]'::jsonb)
    )
  end
$$;

grant execute on function public.get_global_ranking(int)            to anon, authenticated;
grant execute on function public.get_school_ranking(text)            to anon, authenticated;
grant execute on function public.get_public_championship(text)       to anon, authenticated;

commit;
