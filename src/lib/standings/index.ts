export type StandingsMatch = {
  id: string;
  teamAId: string;
  teamBId: string;
  groupLabel?: string | null;
};

export type StandingsResult = {
  matchId: string;
  goalsTeamA: number;
  goalsTeamB: number;
};

export type StandingsRow = {
  teamId: string;
  groupLabel?: string | null;
  pj: number;
  v: number;
  e: number;
  d: number;
  gp: number;
  gc: number;
  sg: number;
  pts: number;
};

/**
 * Calcula a classificação a partir das partidas e seus resultados.
 *
 * Critérios de ordenação (regra do MVP): PTS → SG → GP.
 * Times sem jogos lançados aparecem zerados.
 * Partidas sem resultado registrado são ignoradas (jogos pendentes).
 */
export function computeStandings(
  teamIds: readonly string[],
  matches: readonly StandingsMatch[],
  results: readonly StandingsResult[],
): StandingsRow[] {
  const groupOf = new Map<string, string | null>();
  const rows = new Map<string, StandingsRow>();

  const ensure = (teamId: string, group?: string | null): StandingsRow => {
    let row = rows.get(teamId);
    if (!row) {
      row = {
        teamId,
        groupLabel: group ?? groupOf.get(teamId) ?? null,
        pj: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0, pts: 0,
      };
      rows.set(teamId, row);
    } else if (!row.groupLabel && group) {
      row.groupLabel = group;
    }
    return row;
  };

  for (const id of teamIds) ensure(id);

  const resultByMatch = new Map(results.map(r => [r.matchId, r]));

  for (const m of matches) {
    if (m.groupLabel) {
      groupOf.set(m.teamAId, m.groupLabel);
      groupOf.set(m.teamBId, m.groupLabel);
    }
    const r = resultByMatch.get(m.id);
    if (!r) continue;

    const a = ensure(m.teamAId, m.groupLabel ?? null);
    const b = ensure(m.teamBId, m.groupLabel ?? null);

    a.pj++; b.pj++;
    a.gp += r.goalsTeamA; a.gc += r.goalsTeamB;
    b.gp += r.goalsTeamB; b.gc += r.goalsTeamA;

    if (r.goalsTeamA > r.goalsTeamB) {
      a.v++; a.pts += 3; b.d++;
    } else if (r.goalsTeamA < r.goalsTeamB) {
      b.v++; b.pts += 3; a.d++;
    } else {
      a.e++; b.e++; a.pts++; b.pts++;
    }
  }

  // Calcula SG e ordena.
  for (const row of rows.values()) row.sg = row.gp - row.gc;

  return [...rows.values()].sort(compareRows);
}

function compareRows(x: StandingsRow, y: StandingsRow): number {
  if (y.pts !== x.pts) return y.pts - x.pts;
  if (y.sg  !== x.sg ) return y.sg  - x.sg;
  if (y.gp  !== x.gp ) return y.gp  - x.gp;
  return 0;
}

/**
 * Quando o formato é "grupos", separa a classificação por grupo (mantendo a ordem alfabética).
 */
export function groupStandings(rows: readonly StandingsRow[]): Map<string, StandingsRow[]> {
  const out = new Map<string, StandingsRow[]>();
  for (const row of rows) {
    const key = row.groupLabel ?? '-';
    const bucket = out.get(key) ?? [];
    bucket.push(row);
    out.set(key, bucket);
  }
  return new Map([...out.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

// =================== Artilharia (F010) ===================

export type ScorerEntry = { athleteId: string; goals: number };

export function computeScorers(
  raw: readonly { athleteId: string; goals: number }[],
): ScorerEntry[] {
  const map = new Map<string, number>();
  for (const r of raw) map.set(r.athleteId, (map.get(r.athleteId) ?? 0) + r.goals);
  return [...map.entries()]
    .map(([athleteId, goals]) => ({ athleteId, goals }))
    .sort((a, b) => b.goals - a.goals || a.athleteId.localeCompare(b.athleteId));
}
