import type { ScheduledMatch } from './types';

const BYE = '__bye__';

/**
 * Round-robin via circle method. N times → N-1 rounds, ⌊N/2⌋ jogos/rodada.
 * Com N ímpar, um time folga por rodada (bye omitido do output).
 */
export function generateRoundRobin(
  teamIds: readonly string[],
  opts: { phase?: 'round_robin' | 'group_stage'; groupLabel?: string; startRound?: number } = {},
): ScheduledMatch[] {
  const phase = opts.phase ?? 'round_robin';
  const startRound = opts.startRound ?? 1;

  if (teamIds.length < 2) return [];

  const list: string[] = [...teamIds];
  if (list.length % 2 === 1) list.push(BYE);

  const n = list.length;
  const rounds = n - 1;
  const half = n / 2;
  const matches: ScheduledMatch[] = [];

  // Primeira posição fica fixa; as outras rotacionam.
  const fixed = list[0];
  let rotating = list.slice(1);

  for (let r = 0; r < rounds; r++) {
    const arrangement = [fixed, ...rotating];
    for (let i = 0; i < half; i++) {
      const a = arrangement[i];
      const b = arrangement[n - 1 - i];
      if (a === BYE || b === BYE) continue;
      // Alterna mando para distribuir casa/visitante por rodada.
      const homeFirst = (r + i) % 2 === 0;
      matches.push({
        round: startRound + r,
        phase,
        teamAId: homeFirst ? a : b,
        teamBId: homeFirst ? b : a,
        groupLabel: opts.groupLabel,
      });
    }
    rotating = [rotating[rotating.length - 1], ...rotating.slice(0, -1)];
  }

  return matches;
}
