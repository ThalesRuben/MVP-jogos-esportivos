import { describe, expect, it } from 'vitest';
import {
  computeScorers,
  computeStandings,
  groupStandings,
  type StandingsMatch,
  type StandingsResult,
} from '@/lib/standings';

describe('computeStandings', () => {
  it('lista todos os times zerados quando não há jogos', () => {
    const rows = computeStandings(['A','B','C'], [], []);
    expect(rows).toHaveLength(3);
    for (const r of rows) {
      expect(r).toMatchObject({ pj: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0, pts: 0 });
    }
  });

  it('vitória vale 3, empate 1, derrota 0', () => {
    const matches: StandingsMatch[] = [
      { id: 'm1', teamAId: 'A', teamBId: 'B' },
      { id: 'm2', teamAId: 'A', teamBId: 'C' },
      { id: 'm3', teamAId: 'B', teamBId: 'C' },
    ];
    const results: StandingsResult[] = [
      { matchId: 'm1', goalsTeamA: 2, goalsTeamB: 1 }, // A vence B
      { matchId: 'm2', goalsTeamA: 1, goalsTeamB: 1 }, // A empata C
      { matchId: 'm3', goalsTeamA: 0, goalsTeamB: 3 }, // C vence B
    ];
    const rows = computeStandings(['A','B','C'], matches, results);
    const A = rows.find((r) => r.teamId === 'A')!;
    const B = rows.find((r) => r.teamId === 'B')!;
    const C = rows.find((r) => r.teamId === 'C')!;

    expect(A).toMatchObject({ pj: 2, v: 1, e: 1, d: 0, gp: 3, gc: 2, sg: 1, pts: 4 });
    expect(B).toMatchObject({ pj: 2, v: 0, e: 0, d: 2, gp: 1, gc: 5, sg: -4, pts: 0 });
    expect(C).toMatchObject({ pj: 2, v: 1, e: 1, d: 0, gp: 4, gc: 1, sg: 3, pts: 4 });
  });

  it('ordena por PTS → SG → GP', () => {
    const matches: StandingsMatch[] = [
      { id: 'm1', teamAId: 'A', teamBId: 'B' },
      { id: 'm2', teamAId: 'C', teamBId: 'D' },
    ];
    const results: StandingsResult[] = [
      { matchId: 'm1', goalsTeamA: 5, goalsTeamB: 0 }, // A vence 5x0 (SG +5)
      { matchId: 'm2', goalsTeamA: 1, goalsTeamB: 0 }, // C vence 1x0 (SG +1)
    ];
    const rows = computeStandings(['A','B','C','D'], matches, results);
    // A e C com 3 pts → A vem antes por SG.
    expect(rows[0].teamId).toBe('A');
    expect(rows[1].teamId).toBe('C');
  });

  it('desempate por GP quando PTS e SG iguais', () => {
    const matches: StandingsMatch[] = [
      { id: 'm1', teamAId: 'A', teamBId: 'X' },
      { id: 'm2', teamAId: 'B', teamBId: 'Y' },
    ];
    const results: StandingsResult[] = [
      { matchId: 'm1', goalsTeamA: 3, goalsTeamB: 1 }, // A: pts3 sg+2 gp3
      { matchId: 'm2', goalsTeamA: 2, goalsTeamB: 0 }, // B: pts3 sg+2 gp2
    ];
    const rows = computeStandings(['A','B','X','Y'], matches, results);
    expect(rows[0].teamId).toBe('A'); // mesmo PTS/SG, mais GP
    expect(rows[1].teamId).toBe('B');
  });

  it('ignora partidas sem resultado (pendentes)', () => {
    const matches: StandingsMatch[] = [
      { id: 'm1', teamAId: 'A', teamBId: 'B' },
      { id: 'm2', teamAId: 'A', teamBId: 'C' }, // sem resultado
    ];
    const results: StandingsResult[] = [
      { matchId: 'm1', goalsTeamA: 1, goalsTeamB: 0 },
    ];
    const rows = computeStandings(['A','B','C'], matches, results);
    expect(rows.find((r) => r.teamId === 'A')!.pj).toBe(1);
    expect(rows.find((r) => r.teamId === 'C')!.pj).toBe(0);
  });
});

describe('groupStandings', () => {
  it('agrupa por groupLabel preservando ordem alfabética', () => {
    const matches: StandingsMatch[] = [
      { id: 'm1', teamAId: 'A1', teamBId: 'A2', groupLabel: 'A' },
      { id: 'm2', teamAId: 'B1', teamBId: 'B2', groupLabel: 'B' },
    ];
    const results: StandingsResult[] = [
      { matchId: 'm1', goalsTeamA: 1, goalsTeamB: 0 },
      { matchId: 'm2', goalsTeamA: 2, goalsTeamB: 2 },
    ];
    const rows = computeStandings(['A1','A2','B1','B2'], matches, results);
    const groups = groupStandings(rows);
    expect([...groups.keys()]).toEqual(['A','B']);
    expect(groups.get('A')!.map((r) => r.teamId)).toEqual(['A1','A2']);
  });
});

describe('computeScorers', () => {
  it('agrega gols por atleta e ordena desc', () => {
    const ranking = computeScorers([
      { athleteId: 'p1', goals: 2 },
      { athleteId: 'p2', goals: 1 },
      { athleteId: 'p1', goals: 3 },
      { athleteId: 'p3', goals: 5 },
    ]);
    // Empate em gols → desempate alfabético por athleteId (p1 antes de p3).
    expect(ranking).toEqual([
      { athleteId: 'p1', goals: 5 },
      { athleteId: 'p3', goals: 5 },
      { athleteId: 'p2', goals: 1 },
    ]);
  });
});
