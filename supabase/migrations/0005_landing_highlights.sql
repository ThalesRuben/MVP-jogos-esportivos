-- ============================================================
-- 0005_landing_highlights.sql
-- RPC pública pra alimentar a hero da landing page com dados reais
-- (último jogo encerrado em qualquer campeonato + tabela mini do
-- campeonato dele). Substitui placar/tabela hardcoded.
-- ============================================================

begin;

create or replace function public.get_landing_highlights()
returns jsonb
language sql stable security definer set search_path = public
as $$
  with last_match as (
    select
      m.id,
      m.championship_id,
      m.team_a_id, m.team_b_id,
      m.created_at,
      r.goals_team_a, r.goals_team_b
    from public.matches m
    join public.results r on r.match_id = m.id
    where m.status = 'finished'
    order by r.created_at desc
    limit 1
  ),
  champ as (
    select c.id, c.name, c.sport, c.category, c.public_slug
    from public.championships c
    where c.id = (select championship_id from last_match)
  ),
  teams_in_champ as (
    select t.id, t.name
    from public.teams t
    where t.championship_id = (select id from champ)
  ),
  match_results as (
    -- todos os resultados do campeonato em destaque, pra calcular a mini-tabela
    select m.id, m.team_a_id, m.team_b_id, r.goals_team_a, r.goals_team_b
    from public.matches m
    join public.results r on r.match_id = m.id
    where m.championship_id = (select id from champ)
  ),
  raw_standings as (
    -- expande resultado em duas linhas (A e B) e agrega por time
    select team_id,
           sum(pj) as pj,
           sum(v)  as v,
           sum(e)  as e,
           sum(d)  as d,
           sum(gp) as gp,
           sum(gc) as gc
    from (
      select team_a_id as team_id,
             1 as pj,
             case when goals_team_a > goals_team_b then 1 else 0 end as v,
             case when goals_team_a = goals_team_b then 1 else 0 end as e,
             case when goals_team_a < goals_team_b then 1 else 0 end as d,
             goals_team_a as gp,
             goals_team_b as gc
      from match_results
      union all
      select team_b_id as team_id,
             1 as pj,
             case when goals_team_b > goals_team_a then 1 else 0 end as v,
             case when goals_team_b = goals_team_a then 1 else 0 end as e,
             case when goals_team_b < goals_team_a then 1 else 0 end as d,
             goals_team_b as gp,
             goals_team_a as gc
      from match_results
    ) x
    group by team_id
  ),
  standings as (
    select
      t.id   as team_id,
      t.name as team_name,
      coalesce(rs.pj, 0) as pj,
      coalesce(rs.gp, 0) - coalesce(rs.gc, 0) as sg,
      coalesce(rs.v, 0) * 3 + coalesce(rs.e, 0) as pts
    from teams_in_champ t
    left join raw_standings rs on rs.team_id = t.id
    order by pts desc, sg desc, pj desc, t.name
    limit 4
  )
  select case
    when not exists (select 1 from last_match) then null::jsonb
    else jsonb_build_object(
      'match', (
        select jsonb_build_object(
          'team_a_name', (select name from public.teams where id = lm.team_a_id),
          'team_b_name', (select name from public.teams where id = lm.team_b_id),
          'goals_team_a', lm.goals_team_a,
          'goals_team_b', lm.goals_team_b
        )
        from last_match lm
      ),
      'championship', (select to_jsonb(c) from champ c),
      'standings', coalesce((
        select jsonb_agg(
          jsonb_build_object('team_name', team_name, 'pj', pj, 'sg', sg, 'pts', pts)
        )
        from standings
      ), '[]'::jsonb)
    )
  end
$$;

grant execute on function public.get_landing_highlights() to anon, authenticated;

commit;
