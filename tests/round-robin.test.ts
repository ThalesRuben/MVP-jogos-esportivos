import { describe, expect, it } from 'vitest';
import { generateRoundRobin } from '@/lib/schedule/round-robin';

describe('generateRoundRobin', () => {
  it('devolve [] quando há menos de 2 times', () => {
    expect(generateRoundRobin([])).toEqual([]);
    expect(generateRoundRobin(['A'])).toEqual([]);
  });

  it('com 4 times gera 6 jogos em 3 rodadas, cada par exatamente 1x', () => {
    const matches = generateRoundRobin(['A', 'B', 'C', 'D']);
    expect(matches).toHaveLength(6);

    const rounds = new Set(matches.map((m) => m.round));
    expect(rounds).toEqual(new Set([1, 2, 3]));

    const pairs = matches.map((m) => [m.teamAId, m.teamBId].sort().join('-'));
    expect(new Set(pairs).size).toBe(6); // todos os pares únicos

    // Cada rodada deve ter 2 jogos sem repetir time
    for (const round of [1, 2, 3]) {
      const inRound = matches.filter((m) => m.round === round);
      expect(inRound).toHaveLength(2);
      const teamsInRound = inRound.flatMap((m) => [m.teamAId, m.teamBId]);
      expect(new Set(teamsInRound).size).toBe(4);
    }
  });

  it('com 3 times (ímpar) usa bye → 3 jogos em 3 rodadas', () => {
    const matches = generateRoundRobin(['A', 'B', 'C']);
    expect(matches).toHaveLength(3);
    const rounds = new Set(matches.map((m) => m.round));
    expect(rounds).toEqual(new Set([1, 2, 3]));
  });

  it('com 6 times gera 15 jogos (n*(n-1)/2)', () => {
    const teams = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
    const matches = generateRoundRobin(teams);
    expect(matches).toHaveLength(15);

    const pairs = matches.map((m) => [m.teamAId, m.teamBId].sort().join('-'));
    expect(new Set(pairs).size).toBe(15);
  });

  it('respeita phase, groupLabel e startRound', () => {
    const matches = generateRoundRobin(['A', 'B'], {
      phase: 'group_stage',
      groupLabel: 'A',
      startRound: 5,
    });
    expect(matches[0]).toMatchObject({
      phase: 'group_stage',
      groupLabel: 'A',
      round: 5,
    });
  });
});
