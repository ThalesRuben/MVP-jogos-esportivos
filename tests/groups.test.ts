import { describe, expect, it } from 'vitest';
import { generateGroups } from '@/lib/schedule/groups';

describe('generateGroups', () => {
  it('8 times em grupos de 4 → 2 grupos, 6 jogos cada (12 no total)', () => {
    const teams = ['A1','A2','A3','A4','B1','B2','B3','B4'];
    const matches = generateGroups(teams, { groupSize: 4 });
    expect(matches).toHaveLength(12);

    const groupA = matches.filter((m) => m.groupLabel === 'A');
    const groupB = matches.filter((m) => m.groupLabel === 'B');
    expect(groupA).toHaveLength(6);
    expect(groupB).toHaveLength(6);

    // Grupo A só tem times do grupo A
    const teamsA = new Set(groupA.flatMap((m) => [m.teamAId, m.teamBId]));
    expect(teamsA).toEqual(new Set(['A1','A2','A3','A4']));
  });

  it('phase é group_stage em todos os jogos', () => {
    const matches = generateGroups(['T1','T2','T3','T4'], { groupSize: 4 });
    expect(matches.every((m) => m.phase === 'group_stage')).toBe(true);
  });

  it('ignora grupos incompletos (< 2 times no resto)', () => {
    const matches = generateGroups(['A','B','C','D','E'], { groupSize: 4 });
    // 1 grupo de 4 + sobra de 1 (descartada)
    expect(matches).toHaveLength(6);
  });

  it('lança erro com groupSize inválido', () => {
    expect(() => generateGroups(['A','B'], { groupSize: 1 })).toThrow();
  });
});
