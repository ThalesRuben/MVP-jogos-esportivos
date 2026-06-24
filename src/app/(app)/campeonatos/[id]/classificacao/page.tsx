import { createSupabaseServerClient } from '@/lib/supabase/server';
import { computeStandings, groupStandings, type StandingsMatch, type StandingsResult } from '@/lib/standings';

type Props = { params: Promise<{ id: string }> };

export default async function ClassificacaoPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [{ data: teams }, { data: matches }, { data: champ }] = await Promise.all([
    supabase.from('teams').select('id, name, group_label').eq('championship_id', id),
    supabase
      .from('matches')
      .select('id, team_a_id, team_b_id, phase, results(goals_team_a, goals_team_b)')
      .eq('championship_id', id),
    supabase.from('championships').select('format').eq('id', id).single(),
  ]);

  const teamMap = new Map<string, string>((teams ?? []).map((t) => [t.id, t.name]));
  const teamIds = (teams ?? []).map((t) => t.id);

  const standingsMatches: StandingsMatch[] = [];
  const standingsResults: StandingsResult[] = [];
  for (const m of (matches ?? []) as unknown as Array<{
    id: string; team_a_id: string | null; team_b_id: string | null; phase: string;
    results: { goals_team_a: number; goals_team_b: number }[] | { goals_team_a: number; goals_team_b: number } | null;
  }>) {
    if (!m.team_a_id || !m.team_b_id) continue;
    // teams join group_label não vem aqui; standings com grupos ainda funcionam por team_id
    standingsMatches.push({ id: m.id, teamAId: m.team_a_id, teamBId: m.team_b_id });
    const r = Array.isArray(m.results) ? m.results[0] : m.results;
    if (r) standingsResults.push({ matchId: m.id, goalsTeamA: r.goals_team_a, goalsTeamB: r.goals_team_b });
  }

  const rows = computeStandings(teamIds, standingsMatches, standingsResults);
  if (rows.length === 0) {
    return <p className="text-sm text-muted">Cadastre equipes e gere a tabela para ver a classificação.</p>;
  }

  // Para formato grupos seria preciso preencher groupLabel — fora do MVP base.
  void groupStandings;
  void champ;

  return (
    <div className="overflow-hidden rounded-xl border border-navy/10 bg-card shadow-sm">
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
