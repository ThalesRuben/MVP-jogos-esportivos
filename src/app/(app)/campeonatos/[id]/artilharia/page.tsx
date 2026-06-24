import { createSupabaseServerClient } from '@/lib/supabase/server';
import { computeScorers } from '@/lib/standings';
import { registerScorer, deleteScorer } from '../../actions';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function ArtilhariaPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [{ data: teams }, { data: athletes }, { data: matches }, { data: scorers }] = await Promise.all([
    supabase.from('teams').select('id, name').eq('championship_id', id),
    supabase
      .from('athletes')
      .select('id, name, team_id, teams!inner(championship_id, name)')
      .eq('teams.championship_id', id)
      .order('name'),
    supabase
      .from('matches')
      .select('id, round, team_a_id, team_b_id, status')
      .eq('championship_id', id)
      .eq('status', 'finished')
      .order('round'),
    supabase
      .from('goal_scorers')
      .select('id, goals, athlete_id, match_id, athletes!inner(name, team_id, teams!inner(championship_id, name))')
      .eq('athletes.teams.championship_id', id),
  ]);

  const teamMap = new Map<string, string>((teams ?? []).map((t) => [t.id, t.name]));
  const athleteMap = new Map<string, { name: string; team: string }>();
  type AthleteRow = { id: string; name: string; team_id: string; teams: { championship_id: string; name: string } };
  for (const a of (athletes ?? []) as unknown as AthleteRow[]) {
    athleteMap.set(a.id, { name: a.name, team: teamMap.get(a.team_id) ?? a.teams.name });
  }

  type ScorerRow = { id: string; goals: number; athlete_id: string; match_id: string };
  const scorerRows = (scorers ?? []) as unknown as ScorerRow[];

  const ranking = computeScorers(scorerRows.map((s) => ({ athleteId: s.athlete_id, goals: s.goals })));

  const matchOptions = (matches ?? []).map((m) => ({
    id: m.id,
    label: `R${m.round}: ${teamMap.get(m.team_a_id ?? '') ?? '—'} × ${teamMap.get(m.team_b_id ?? '') ?? '—'}`,
  }));

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_320px]">
      <section>
        <h2 className="text-lg font-black text-navy">Ranking de artilheiros</h2>
        {ranking.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed border-navy/15 bg-card p-6 text-center text-sm text-muted">
            Ainda não há gols registrados.
          </p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border border-navy/10 bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-navy text-white">
                <tr>
                  <th className="w-10 px-3 py-2 text-left">#</th>
                  <th className="px-3 py-2 text-left">Atleta</th>
                  <th className="px-3 py-2 text-left">Equipe</th>
                  <th className="px-3 py-2 text-center">Gols</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5">
                {ranking.map((r, i) => {
                  const info = athleteMap.get(r.athleteId);
                  return (
                    <tr key={r.athleteId}>
                      <td className="px-3 py-2 font-bold text-navy">{i + 1}</td>
                      <td className="px-3 py-2 font-semibold text-navy">{info?.name ?? r.athleteId}</td>
                      <td className="px-3 py-2 text-muted">{info?.team ?? '—'}</td>
                      <td className="px-3 py-2 text-center font-bold text-orange">{r.goals}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {scorerRows.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-bold text-navy">Lançamentos individuais</h3>
            <ul className="mt-2 divide-y divide-navy/10 rounded-md border border-navy/10 bg-card">
              {scorerRows.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span>{athleteMap.get(s.athlete_id)?.name ?? s.athlete_id} — <strong>{s.goals}</strong> gol(s)</span>
                  <form action={deleteScorer}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="championship_id" value={id} />
                    <button type="submit" className="text-xs text-red-600 hover:underline">Remover</button>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <aside>
        <h2 className="text-lg font-black text-navy">Registrar artilheiro</h2>
        {matchOptions.length === 0 ? (
          <p className="mt-3 rounded-md border border-dashed border-navy/15 bg-card p-4 text-xs text-muted">
            Encerre pelo menos uma partida (registrando o placar) para atribuir gols.
          </p>
        ) : (
          <form action={registerScorer} className="mt-3 space-y-3 rounded-xl border border-navy/10 bg-card p-4 shadow-sm">
            <input type="hidden" name="championship_id" value={id} />
            <label className="block">
              <span className="text-xs font-semibold text-navy">Partida</span>
              <select name="match_id" required className={inputClass}>
                <option value="">Selecione…</option>
                {matchOptions.map((m) => (<option key={m.id} value={m.id}>{m.label}</option>))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-navy">Atleta</span>
              <select name="athlete_id" required className={inputClass}>
                <option value="">Selecione…</option>
                {[...athleteMap.entries()].map(([aid, info]) => (
                  <option key={aid} value={aid}>{info.name} — {info.team}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-navy">Gols</span>
              <input name="goals" type="number" min={1} defaultValue={1} required className={inputClass} />
            </label>
            {error && <p className="rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-700">{error}</p>}
            <button type="submit" className="w-full rounded-full bg-orange py-2 text-sm font-semibold text-navy transition-colors hover:bg-orange-soft">
              Registrar
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}

const inputClass =
  'mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-1.5 text-sm text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30';
