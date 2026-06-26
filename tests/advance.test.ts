import { describe, expect, it } from 'vitest';
import { planKnockoutAdvance, type FinishedKnockoutMatch } from '@/lib/schedule/advance';
import type { MatchPhase } from '@/lib/schedule/types';

const mk = (
  i: number,
  phase: MatchPhase,
  a: string,
  b: string,
  ga: number,
  gb: number,
): FinishedKnockoutMatch => ({
  id: `m${i}`,
  phase,
  teamAId: a,
  teamBId: b,
  goalsTeamA: ga,
  goalsTeamB: gb,
  createdAt: `2026-01-${String(i).padStart(2, '0')}T00:00:00Z`,
});

describe('planKnockoutAdvance', () => {
  it('semifinais terminadas → gera final + 3º lugar', () => {
    const finished = [
      mk(1, 'semifinal', 'T1', 'T4', 3, 1), // vencedor T1, perdedor T4
      mk(2, 'semifinal', 'T2', 'T3', 0, 2), // vencedor T3, perdedor T2
    ];
    const plan = planKnockoutAdvance(finished, new Set(['semifinal']));
    expect(plan.kind).toBe('advance');
    if (plan.kind !== 'advance') return;
    expect(plan.phase).toBe('final');
    expect(plan.matches).toHaveLength(2); // final + 3º
    const final = plan.matches.find((m) => m.phase === 'final');
    const third = plan.matches.find((m) => m.phase === 'third_place');
    expect(final).toMatchObject({ teamAId: 'T1', teamBId: 'T3' });
    expect(third).toMatchObject({ teamAId: 'T4', teamBId: 'T2' });
  });

  it('quartas terminadas → gera semifinais (sem 3º)', () => {
    const finished = [
      mk(1, 'quarterfinal', 'A', 'B', 2, 0),
      mk(2, 'quarterfinal', 'C', 'D', 1, 3),
      mk(3, 'quarterfinal', 'E', 'F', 4, 2),
      mk(4, 'quarterfinal', 'G', 'H', 0, 5),
    ];
    const plan = planKnockoutAdvance(finished, new Set(['quarterfinal']));
    if (plan.kind !== 'advance') throw new Error('expected advance');
    expect(plan.phase).toBe('semifinal');
    expect(plan.matches).toHaveLength(2);
    expect(plan.matches.every((m) => m.phase === 'semifinal')).toBe(true);
    expect(plan.matches[0]).toMatchObject({ teamAId: 'A', teamBId: 'D' });
    expect(plan.matches[1]).toMatchObject({ teamAId: 'E', teamBId: 'H' });
  });

  it('não duplica fase já existente', () => {
    const finished = [
      mk(1, 'semifinal', 'T1', 'T4', 3, 1),
      mk(2, 'semifinal', 'T2', 'T3', 0, 2),
    ];
    const plan = planKnockoutAdvance(finished, new Set(['semifinal', 'final', 'third_place']));
    expect(plan.kind).toBe('none');
  });

  it('empate bloqueia avanço', () => {
    const finished = [
      mk(1, 'semifinal', 'T1', 'T4', 2, 2),
      mk(2, 'semifinal', 'T2', 'T3', 0, 2),
    ];
    const plan = planKnockoutAdvance(finished, new Set(['semifinal']));
    expect(plan.kind).toBe('pending');
    if (plan.kind !== 'pending') return;
    expect(plan.reason).toBe('draw');
  });

  it('final terminada → não há próxima fase', () => {
    const finished = [mk(1, 'final', 'T1', 'T3', 3, 0)];
    const plan = planKnockoutAdvance(finished, new Set(['final']));
    expect(plan.kind).toBe('none');
  });

  it('sem matches knockout → none', () => {
    const plan = planKnockoutAdvance([], new Set());
    expect(plan.kind).toBe('none');
  });
});
