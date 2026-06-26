import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  computeStandings, computeScorers, groupStandings,
  type StandingsMatch, type StandingsResult, type StandingsRow,
} from '@/lib/standings';
import { AthleteCard } from '@/components/athlete-card';
import { SPORT_LABEL, FORMAT_LABEL, type SportKind, type FormatKind, type RankingEntry } from '@/lib/types/db';

type Props = { params: Promise<{ slug: string }> };

type PublicData = {
  championship: {
    id: string;
    name: string;
    sport: SportKind;
    category: string;
    location: string | null;
    start_date: string | null;
    end_date: string | null;
    format: FormatKind;
    status: string;
    public_slug: string;
  };
  teams: { id: string; name: string; coach_name: string | null; group_label: string | null }[];
  matches: {
    id: string;
    team_a_id: string | null;
    team_b_id: string | null;
    round: number;
    phase: string;
    status: 'scheduled' | 'finished';
    match_date: string | null;
    location: string | null;
    goals_team_a: number | null;
    goals_team_b: number | null;
  }[];
  scorers: { athlete_id: string; athlete_name: string; team_id: string; goals: number }[];
  ranking: RankingEntry[];
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('get_public_championship', { p_slug: slug });
  const champ = (data as PublicData | null)?.championship;
  return {
    title: champ?.name ? `${champ.name} — Portal público` : 'Portal público',
  };
}

export default async function PortalPublicoPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('get_public_championship', { p_slug: slug });
  const payload = data as PublicData | null;
  if (!payload) notFound();

  const { championship: c, teams, matches, scorers, ranking } = payload;
  const rankingList = (ranking ?? []).map((r) => ({ ...r, sport: c.sport }));
  const teamMap = new Map(teams.map((t) => [t.id, t.name]));
  const groupOf = new Map(teams.map((t) => [t.id, t.group_label ?? null]));
  const isGroups = c.format === 'groups';

  const standingsMatches: StandingsMatch[] = matches
    .filter((m) => m.team_a_id && m.team_b_id)
    .map((m) => ({
      id: m.id,
      teamAId: m.team_a_id!,
      teamBId: m.team_b_id!,
      groupLabel: isGroups ? (groupOf.get(m.team_a_id!) ?? null) : null,
    }));
  const standingsResults: StandingsResult[] = matches
    .filter((m) => m.goals_team_a != null && m.goals_team_b != null)
    .map((m) => ({ matchId: m.id, goalsTeamA: m.goals_team_a!, goalsTeamB: m.goals_team_b! }));

  const standings = computeStandings(teams.map((t) => t.id), standingsMatches, standingsResults);
  if (isGroups) {
    for (const row of standings) {
      if (!row.groupLabel) row.groupLabel = groupOf.get(row.teamId) ?? null;
    }
  }
  const standingsGroups = isGroups ? [...groupStandings(standings).entries()] : null;
  const scorerRanking = computeScorers(scorers.map((s) => ({ athleteId: s.athlete_id, goals: s.goals })));
  const scorerNameMap = new Map(scorers.map((s) => [s.athlete_id, s.athlete_name]));

  const roundsMap = new Map<number, typeof matches>();
  for (const m of matches) {
    const arr = roundsMap.get(m.round) ?? [];
    arr.push(m);
    roundsMap.set(m.round, arr);
  }
  const rounds = [...roundsMap.entries()].sort(([a], [b]) => a - b);

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-orange font-black text-navy">M</span>
            <div className="leading-tight">
              <p className="font-black tracking-wide">MVP</p>
              <p className="text-[11px] text-white/70">Jogos Escolares Pro</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href={`/c/${c.public_slug}/imprimir`}
              className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/10"
            >
              Imprimir / PDF
            </Link>
            <p className="hidden text-xs uppercase tracking-widest text-white/60 sm:block">Portal público</p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <section className="rounded-2xl bg-card p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-orange">
            {SPORT_LABEL[c.sport]} · {c.category} · {FORMAT_LABEL[c.format]}
          </p>
          <h1 className="mt-1 text-3xl font-black text-navy">{c.name}</h1>
          <p className="mt-1 text-xs text-muted">
            {c.location && <>📍 {c.location} · </>}
            {c.start_date && c.end_date ? `${c.start_date} → ${c.end_date}` : 'Datas a confirmar'}
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-black text-navy">Classificação</h2>
          {standings.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Tabela ainda não gerada.</p>
          ) : isGroups && standingsGroups ? (
            <div className="mt-2 space-y-4">
              {standingsGroups.map(([label, rows]) => (
                <PublicStandingsTable
                  key={label}
                  rows={rows}
                  teamMap={teamMap}
                  title={label === '-' ? 'Sem grupo' : `Grupo ${label}`}
                />
              ))}
            </div>
          ) : (
            <PublicStandingsTable rows={standings} teamMap={teamMap} />
          )}
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-black text-navy">Jogos</h2>
          {rounds.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Nenhum jogo agendado.</p>
          ) : (
            <div className="mt-2 space-y-4">
              {rounds.map(([round, list]) => (
                <div key={round} className="rounded-xl border border-navy/10 bg-card p-4 shadow-sm">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-orange">Rodada {round}</h3>
                  <ul className="mt-2 divide-y divide-navy/5">
                    {list.map((m) => (
                      <li key={m.id} className="py-2">
                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
                          <p className="text-right font-semibold text-navy">{teamMap.get(m.team_a_id ?? '') ?? '—'}</p>
                          <p className="font-mono text-base font-black text-navy">
                            {m.goals_team_a != null && m.goals_team_b != null
                              ? `${m.goals_team_a} × ${m.goals_team_b}`
                              : '— × —'}
                          </p>
                          <p className="font-semibold text-navy">{teamMap.get(m.team_b_id ?? '') ?? '—'}</p>
                        </div>
                        {(m.match_date || m.location) && (
                          <p className="mt-1 text-center text-[11px] text-muted">
                            {formatPublicSchedule(m.match_date, m.location)}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-black text-navy">Ranking de atletas</h2>
          {rankingList.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Sem avaliações de atleta ainda.</p>
          ) : (
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {rankingList.map((r, i) => (
                <AthleteCard key={r.athlete_id} rank={i + 1} entry={r} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-black text-navy">Artilharia</h2>
          {scorerRanking.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Sem gols registrados ainda.</p>
          ) : (
            <ol className="mt-2 divide-y divide-navy/5 rounded-xl border border-navy/10 bg-card">
              {scorerRanking.map((r, i) => (
                <li key={r.athleteId} className="flex items-center justify-between px-4 py-2 text-sm">
                  <span><strong className="text-navy">{i + 1}.</strong> {scorerNameMap.get(r.athleteId) ?? r.athleteId}</span>
                  <span className="font-bold text-orange">{r.goals} gol(s)</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>

      <footer className="border-t border-navy/10 py-6 text-center text-sm text-muted">
        MVP — Match, Victory &amp; Performance.
      </footer>
    </div>
  );
}

function formatPublicSchedule(date: string | null, location: string | null): string {
  const parts: string[] = [];
  if (date) {
    const d = new Date(date);
    if (!Number.isNaN(d.getTime())) {
      parts.push(d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }));
    }
  }
  if (location) parts.push(location);
  return parts.join(' · ');
}

function PublicStandingsTable({
  rows, teamMap, title,
}: {
  rows: StandingsRow[];
  teamMap: Map<string, string>;
  title?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-navy/10 bg-card shadow-sm">
      {title && (
        <p className="border-b border-navy/10 bg-navy/[0.04] px-4 py-2 text-sm font-black uppercase tracking-wide text-orange">
          {title}
        </p>
      )}
      <table className="w-full text-sm">
        <thead className="bg-navy text-white">
          <tr>
            <th className="w-10 px-3 py-2 text-left">#</th>
            <th className="px-3 py-2 text-left">Equipe</th>
            {['PJ','V','E','D','GP','GC','SG','PTS'].map((h) => (
              <th key={h} className="px-2 py-2 text-center">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/5">
          {rows.map((r, i) => (
            <tr key={r.teamId} className={i === 0 ? 'bg-orange/5' : ''}>
              <td className="px-3 py-2 font-bold text-navy">{i + 1}</td>
              <td className="px-3 py-2 font-semibold text-navy">{teamMap.get(r.teamId) ?? r.teamId}</td>
              <td className="px-2 py-2 text-center">{r.pj}</td>
              <td className="px-2 py-2 text-center">{r.v}</td>
              <td className="px-2 py-2 text-center">{r.e}</td>
              <td className="px-2 py-2 text-center">{r.d}</td>
              <td className="px-2 py-2 text-center">{r.gp}</td>
              <td className="px-2 py-2 text-center">{r.gc}</td>
              <td className="px-2 py-2 text-center">{r.sg}</td>
              <td className="px-2 py-2 text-center font-bold text-orange">{r.pts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
