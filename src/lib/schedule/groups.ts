import { generateRoundRobin } from './round-robin';
import type { ScheduledMatch } from './types';

/**
 * Divide os times em grupos sequenciais (A, B, C, ...) e gera round-robin em cada grupo.
 * Mantém a ordem recebida; o caller é responsável por embaralhar/semear se quiser.
 */
export function generateGroups(
  teamIds: readonly string[],
  opts: { groupSize?: number } = {},
): ScheduledMatch[] {
  const groupSize = opts.groupSize ?? 4;
  if (groupSize < 2) throw new Error('groupSize deve ser ≥ 2');
  if (teamIds.length < 2) return [];

  const matches: ScheduledMatch[] = [];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let groupIdx = 0;

  for (let i = 0; i < teamIds.length; i += groupSize) {
    const slice = teamIds.slice(i, i + groupSize);
    if (slice.length < 2) break; // grupo incompleto sem jogos
    const label = letters[groupIdx++] ?? `G${groupIdx}`;
    matches.push(
      ...generateRoundRobin(slice, { phase: 'group_stage', groupLabel: label }),
    );
  }

  return matches;
}
