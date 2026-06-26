import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  computeStandings, computeScorers, groupStandings,
  type StandingsMatch, type StandingsResult, type StandingsRow,
} from '@/lib/standings';
import {
  SPORT_LABEL, FORMAT_LABEL,
  type SportKind, type FormatKind,
} from '@/lib/types/db';
import { PrintButton } from './print-button';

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
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('get_public_championship', { p_slug: slug });
  const champ = (data as PublicData | null)?.championship;
  return { title: champ?.name ? `${champ.name} — Impressão` : 'Impressão' };
}

export default async function ImprimirPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('get_public_championship', { p_slug: slug });
  const payload = data as PublicData | null;
  if (!payload) notFound();

  const { championship: c, teams, matches, scorers } = payload;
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

  const scorerRanking = computeScorers(scorers.map((s) => ({ athleteId: s.athlete_id, goals: s.goals })));
  const scorerNameMap = new Map(scorers.map((s) => [s.athlete_id, s.athlete_name]));
  const scorerTeamMap = new Map(scorers.map((s) => [s.athlete_id, teamMap.get(s.team_id) ?? '—']));

  const roundsMap = new Map<number, typeof matches>();
  for (const m of matches) {
    const arr = roundsMap.get(m.round) ?? [];
    arr.push(m);
    roundsMap.set(m.round, arr);
  }
  const rounds = [...roundsMap.entries()].sort(([a], [b]) => a - b);

  return (
    <div className="mx-auto max-w-[800px] bg-white px-8 py-8 text-ink print:px-0 print:py-0">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <Link href={`/c/${slug}`} className="text-sm text-muted hover:text-navy">
          ← Voltar ao portal
        </Link>
        <PrintButton />
      </div>

      <header className="border-b-4 border-navy pb-4">
        <p className="text-[10px] font-bold uppercase tracking-widest text-orange">
          MVP — Jogos Escolares Pro
        </p>
        <h1 className="mt-1 text-2xl font-black text-navy">{c.name}</h1>
        <p className="mt-1 text-xs text-muted">
          {SPORT_LABEL[c.sport]} · {c.category} · {FORMAT_LABEL[c.format]}
          {c.location && <> · 📍 {c.location}</>}
        </p>
      </header>

      <section className="mt-6">
        <SectionTitle>Classificação</SectionTitle>
        {standings.length === 0 ? (
          <p className="mt-2 text-xs text-muted">Sem dados.</p>
        ) : isGroups ? (
          <div className="mt-2 space-y-4">
            {[...groupStandings(standings).entries()].map(([label, rows]) => (
              <StandingsTable
                key={label}
                rows={rows}
                teamMap={teamMap}
                title={label === '-' ? 'Sem grupo' : `Grupo ${label}`}
              />
            ))}
          </div>
        ) : (
          <StandingsTable rows={standings} teamMap={teamMap} />
        )}
      </section>

      <section className="mt-6 break-inside-avoid">
        <SectionTitle>Jogos</SectionTitle>
        {rounds.length === 0 ? (
          <p className="mt-2 text-xs text-muted">Nenhum jogo cadastrado.</p>
        ) : (
          <div className="mt-2 space-y-3">
            {rounds.map(([round, list]) => (
              <div key={round} className="border border-navy/15 print:break-inside-avoid">
                <p className="border-b border-navy/15 bg-navy/[0.04] px-3 py-1 text-[10px] font-black uppercase tracking-wide text-navy">
                  Rodada {round}
                </p>
                <ul className="divide-y divide-navy/10">
                  {list.map((m) => (
                    <li key={m.id} className="grid grid-cols-[1fr_70px_1fr_auto] items-center gap-2 px-3 py-1.5 text-[11px]">
                      <span className="truncate text-right font-semibold">{teamMap.get(m.team_a_id ?? '') ?? '—'}</span>
                      <span className="text-center font-mono font-black text-navy">
                        {m.goals_team_a != null && m.goals_team_b != null
                          ? `${m.goals_team_a} × ${m.goals_team_b}`
                          : '— × —'}
                      </span>
                      <span className="truncate font-semibold">{teamMap.get(m.team_b_id ?? '') ?? '—'}</span>
                      <span className="text-[9px] text-muted">
                        {formatPrintSchedule(m.match_date, m.location)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 break-inside-avoid">
        <SectionTitle>Artilharia</SectionTitle>
        {scorerRanking.length === 0 ? (
          <p className="mt-2 text-xs text-muted">Sem gols registrados.</p>
        ) : (
          <ol className="mt-2 divide-y divide-navy/10 border border-navy/15">
            {scorerRanking.slice(0, 20).map((r, i) => (
              <li key={r.athleteId} className="grid grid-cols-[24px_1fr_1fr_60px] items-center gap-2 px-3 py-1.5 text-[11px]">
                <span className="font-bold text-navy">{i + 1}.</span>
                <span className="truncate font-semibold">{scorerNameMap.get(r.athleteId) ?? r.athleteId}</span>
                <span className="truncate text-muted">{scorerTeamMap.get(r.athleteId)}</span>
                <span className="text-right font-bold text-orange">{r.goals} gol(s)</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <footer className="mt-8 border-t border-navy/15 pt-3 text-center text-[10px] text-muted">
        Gerado em {new Date().toLocaleString('pt-BR')} · jogosescolarespro · Portal: /c/{c.public_slug}
      </footer>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="border-b-2 border-orange pb-1 text-xs font-black uppercase tracking-widest text-navy">
      {children}
    </h2>
  );
}

function StandingsTable({
  rows, teamMap, title,
}: {
  rows: StandingsRow[];
  teamMap: Map<string, string>;
  title?: string;
}) {
  return (
    <div className="overflow-hidden border border-navy/15 print:break-inside-avoid">
      {title && (
        <p className="border-b border-navy/15 bg-navy/[0.04] px-3 py-1 text-[10px] font-black uppercase tracking-wide text-navy">
          {title}
        </p>
      )}
      <table className="w-full text-[11px]">
        <thead className="bg-navy text-white">
          <tr>
            <th className="w-8 px-2 py-1 text-left">#</th>
            <th className="px-2 py-1 text-left">Equipe</th>
            {['PJ','V','E','D','GP','GC','SG','PTS'].map((h) => (
              <th key={h} className="px-1.5 py-1 text-center">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/10">
          {rows.map((r, i) => (
            <tr key={r.teamId} className={i === 0 ? 'bg-orange/10' : ''}>
              <td className="px-2 py-1 font-bold text-navy">{i + 1}</td>
              <td className="px-2 py-1 font-semibold text-navy">{teamMap.get(r.teamId) ?? r.teamId}</td>
              <td className="px-1.5 py-1 text-center">{r.pj}</td>
              <td className="px-1.5 py-1 text-center">{r.v}</td>
              <td className="px-1.5 py-1 text-center">{r.e}</td>
              <td className="px-1.5 py-1 text-center">{r.d}</td>
              <td className="px-1.5 py-1 text-center">{r.gp}</td>
              <td className="px-1.5 py-1 text-center">{r.gc}</td>
              <td className="px-1.5 py-1 text-center">{r.sg}</td>
              <td className="px-1.5 py-1 text-center font-bold text-orange">{r.pts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatPrintSchedule(date: string | null, location: string | null): string {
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
