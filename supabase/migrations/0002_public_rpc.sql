-- Endurece o portal público: substitui as 6 policies *_public_read por uma
-- única RPC SECURITY DEFINER `get_public_championship(slug)`. Quem só tem a
-- anon key não consegue mais listar tudo; só lê o que tem o slug.

drop policy if exists championships_public_read on public.championships;
drop policy if exists teams_public_read         on public.teams;
drop policy if exists athletes_public_read      on public.athletes;
drop policy if exists matches_public_read       on public.matches;
drop policy if exists results_public_read       on public.results;
drop policy if exists goal_scorers_public_read  on public.goal_scorers;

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
      ), '[]'::jsonb)
    )
  end
$$;

revoke all on function public.get_public_championship(text) from public;
grant execute on function public.get_public_championship(text) to anon, authenticated;
