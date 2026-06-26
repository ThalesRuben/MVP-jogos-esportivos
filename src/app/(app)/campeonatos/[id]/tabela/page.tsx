import { createSupabaseServerClient } from '@/lib/supabase/server';
import { generateScheduleAction, saveResult, updateMatchSchedule } from '../../actions';
import type { MatchPhase } from '@/lib/types/db';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

type MatchRow = {
  id: string;
  team_a_id: string | null;
  team_b_id: string | null;
  round: number;
  phase: MatchPhase;
  status: 'scheduled' | 'finished';
  match_date: string | null;
  location: string | null;
  results: { goals_team_a: number; goals_team_b: number } | null;
};

const PHASE_LABEL: Record<MatchPhase, string> = {
  round_robin:  'Pontos corridos',
  group_stage:  'Fase de grupos',
  round_of_16:  'Oitavas de final',
  quarterfinal: 'Quartas de final',
  semifinal:    'Semifinais',
  final:        'Final',
  third_place:  'Disputa de 3º lugar',
};

const KNOCKOUT_PHASE_ORDER: MatchPhase[] = [
  'round_of_16', 'quarterfinal', 'semifinal', 'third_place', 'final',
];

export default async function TabelaPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [{ data: champ }, { data: teams }, { data: matches }] = await Promise.all([
    supabase.from('championships').select('format').eq('id', id).single(),
    supabase.from('teams').select('id, name').eq('championship_id', id),
    supabase
      .from('matches')
      .select('id, team_a_id, team_b_id, round, phase, status, match_date, location, results(goals_team_a, goals_team_b)')
      .eq('championship_id', id)
      .order('round')
      .order('match_date', { ascending: true, nullsFirst: false })
      .order('created_at'),
  ]);

  const teamMap = new Map<string, string>((teams ?? []).map((t) => [t.id, t.name]));
  const rawMatches = (matches ?? []) as unknown as Array<Omit<MatchRow, 'results'> & { results: MatchRow['results'][] | MatchRow['results'] }>;
  const matchList: MatchRow[] = rawMatches.map((m) => ({
    ...m,
    results: Array.isArray(m.results) ? (m.results[0] ?? null) : (m.results ?? null),
  }));

  if (matchList.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-navy/15 bg-card p-8 text-center">
        <h2 className="text-lg font-black text-navy">Gerar tabela</h2>
        <p className="mt-2 text-sm text-muted">
          O formato do campeonato será usado para criar todos os confrontos automaticamente.
        </p>
        {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <form action={generateScheduleAction} className="mt-4">
          <input type="hidden" name="championship_id" value={id} />
          <button type="submit" className="rounded-full bg-orange px-6 py-2.5 font-semibold text-navy transition-colors hover:bg-orange-soft">
            Gerar tabela agora
          </button>
        </form>
      </div>
    );
  }

  const isKnockout = champ?.format === 'knockout';

  // Detecta empate em fase eliminatória (que bloqueia avanço automático).
  const drawInKnockout = isKnockout
    ? matchList.find((m) => m.status === 'finished'
        && m.results
        && m.results.goals_team_a === m.results.goals_team_b)
    : null;

  // Agrupa por fase (knockout) ou por rodada (demais formatos).
  type Section = { key: string; title: string; matches: MatchRow[] };
  const sections: Section[] = isKnockout
    ? KNOCKOUT_PHASE_ORDER
        .map((phase) => ({
          key: phase,
          title: PHASE_LABEL[phase],
          matches: matchList.filter((m) => m.phase === phase),
        }))
        .filter((s) => s.matches.length > 0)
    : [...new Map<number, MatchRow[]>(
        matchList.reduce<[number, MatchRow[]][]>((acc, m) => {
          const existing = acc.find(([r]) => r === m.round);
          if (existing) existing[1].push(m);
          else acc.push([m.round, [m]]);
          return acc;
        }, [])
      ).entries()]
        .sort(([a], [b]) => a - b)
        .map(([round, ms]) => ({ key: `r${round}`, title: `Rodada ${round}`, matches: ms }));

  return (
    <div className="space-y-6">
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {drawInKnockout && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          ⚠️ Há partida(s) de mata-mata terminadas em empate. Mata-mata simples não permite empate;
          ajuste o placar para liberar a próxima fase.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {matchList.length} jogos
          {isKnockout && ` · ${sections.length} fase${sections.length === 1 ? '' : 's'}`}
        </p>
        <form action={generateScheduleAction}>
          <input type="hidden" name="championship_id" value={id} />
          <button type="submit" className="rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">
            Regerar tabela (apaga resultados)
          </button>
        </form>
      </div>

      {sections.map((sec) => (
        <section key={sec.key} className="rounded-xl border border-navy/10 bg-card p-4 shadow-sm">
          <h2 className="text-sm font-black uppercase tracking-wide text-orange">{sec.title}</h2>
          <ul className="mt-3 divide-y divide-navy/5">
            {sec.matches.map((m) => {
              const teamA = teamMap.get(m.team_a_id ?? '') ?? '—';
              const teamB = teamMap.get(m.team_b_id ?? '') ?? '—';
              const ga = m.results?.goals_team_a ?? '';
              const gb = m.results?.goals_team_b ?? '';
              return (
                <li key={m.id} className="py-3">
                  <form action={saveResult} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[1fr_auto_1fr_auto] sm:gap-3">
                    <input type="hidden" name="match_id" value={m.id} />
                    <input type="hidden" name="championship_id" value={id} />
                    <p className="text-right font-semibold text-navy">{teamA}</p>
                    <div className="flex items-center gap-2">
                      <input
                        name="goals_team_a"
                        type="number"
                        min={0}
                        defaultValue={ga}
                        required
                        className="w-14 rounded-md border border-navy/15 bg-white px-2 py-1 text-center text-sm"
                      />
                      <span className="text-muted">×</span>
                      <input
                        name="goals_team_b"
                        type="number"
                        min={0}
                        defaultValue={gb}
                        required
                        className="w-14 rounded-md border border-navy/15 bg-white px-2 py-1 text-center text-sm"
                      />
                    </div>
                    <p className="font-semibold text-navy">{teamB}</p>
                    <button
                      type="submit"
                      className="col-span-3 rounded-full bg-orange/10 px-3 py-1 text-xs font-semibold text-navy transition-colors hover:bg-orange hover:text-white sm:col-span-1"
                    >
                      {m.status === 'finished' ? 'Atualizar' : 'Salvar'}
                    </button>
                  </form>

                  <ScheduleEditor matchId={m.id} championshipId={id} date={m.match_date} location={m.location} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ScheduleEditor({
  matchId, championshipId, date, location,
}: {
  matchId: string;
  championshipId: string;
  date: string | null;
  location: string | null;
}) {
  const formatted = formatScheduleSummary(date, location);
  const inputValue = toLocalInputValue(date);

  return (
    <details className="mt-1 group">
      <summary className="cursor-pointer list-none text-xs text-muted hover:text-navy">
        <span className="mr-1 text-orange">📅</span>
        {formatted}
        <span className="ml-2 text-[10px] uppercase tracking-wide text-orange group-open:hidden">editar</span>
      </summary>
      <form
        action={updateMatchSchedule}
        className="mt-2 grid gap-2 rounded-md border border-navy/10 bg-card p-3 sm:grid-cols-[1fr_1fr_auto]"
      >
        <input type="hidden" name="match_id" value={matchId} />
        <input type="hidden" name="championship_id" value={championshipId} />
        <label className="block">
          <span className="text-[11px] font-semibold text-navy">Data e hora</span>
          <input
            name="match_date"
            type="datetime-local"
            defaultValue={inputValue}
            className="mt-0.5 w-full rounded-md border border-navy/15 bg-white px-2 py-1 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-semibold text-navy">Local</span>
          <input
            name="location"
            type="text"
            maxLength={80}
            defaultValue={location ?? ''}
            className="mt-0.5 w-full rounded-md border border-navy/15 bg-white px-2 py-1 text-sm"
            placeholder="Quadra, ginásio…"
          />
        </label>
        <button
          type="submit"
          className="self-end rounded-full bg-orange/10 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-orange hover:text-white"
        >
          Atualizar agenda
        </button>
      </form>
    </details>
  );
}

function formatScheduleSummary(date: string | null, location: string | null): string {
  if (!date && !location) return 'Sem data ou local definidos';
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

function toLocalInputValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
