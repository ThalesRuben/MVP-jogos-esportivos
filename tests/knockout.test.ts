import { describe, expect, it } from 'vitest';
import { generateKnockoutFirstRound } from '@/lib/schedule/knockout';

describe('generateKnockoutFirstRound', () => {
  it('4 times → semifinal (1v4) e (2v3)', () => {
    const matches = generateKnockoutFirstRound(['T1','T2','T3','T4']);
    expect(matches).toHaveLength(2);
    expect(matches.every((m) => m.phase === 'semifinal')).toBe(true);
    expect(matches[0]).toMatchObject({ teamAId: 'T1', teamBId: 'T4' });
    expect(matches[1]).toMatchObject({ teamAId: 'T2', teamBId: 'T3' });
  });

  it('8 times → 4 quartas', () => {
    const teams = ['T1','T2','T3','T4','T5','T6','T7','T8'];
    const matches = generateKnockoutFirstRound(teams);
    expect(matches).toHaveLength(4);
    expect(matches.every((m) => m.phase === 'quarterfinal')).toBe(true);
  });

  it('2 times → final', () => {
    const matches = generateKnockoutFirstRound(['A','B']);
    expect(matches).toHaveLength(1);
    expect(matches[0].phase).toBe('final');
  });

  it('rejeita quantidade que não é potência de 2 (ou > 16)', () => {
    expect(() => generateKnockoutFirstRound(['A','B','C'])).toThrow();
    expect(() => generateKnockoutFirstRound(['A','B','C','D','E','E','F'])).toThrow();
  });
});
