import { generateRoundRobin } from './round-robin';
import type { ScheduledMatch } from './types';

/**
 * Divide os times em grupos e gera round-robin em cada grupo.
 *
 * Estratégias de agrupamento:
 *  - `groupOf` provido: respeita as labels existentes (ex.: definidas pelo professor).
 *    Cada label vira um grupo; times sem label são ignorados.
 *  - `groupOf` omitido: fatia os times sequencialmente em grupos de `groupSize`
 *    e rotula como A, B, C, ...
 */
export function generateGroups(
  teamIds: readonly string[],
  opts: { groupSize?: number; groupOf?: ReadonlyMap<string, string> } = {},
): ScheduledMatch[] {
  if (teamIds.length < 2) return [];

  const buckets = new Map<string, string[]>();

  if (opts.groupOf && opts.groupOf.size > 0) {
    for (const tid of teamIds) {
      const label = opts.groupOf.get(tid);
      if (!label) continue;
      const arr = buckets.get(label) ?? [];
      arr.push(tid);
      buckets.set(label, arr);
    }
  } else {
    const groupSize = opts.groupSize ?? 4;
    if (groupSize < 2) throw new Error('groupSize deve ser ≥ 2');
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let groupIdx = 0;
    for (let i = 0; i < teamIds.length; i += groupSize) {
      const slice = teamIds.slice(i, i + groupSize);
      if (slice.length < 2) break;
      const label = letters[groupIdx++] ?? `G${groupIdx}`;
      buckets.set(label, [...slice]);
    }
  }

  const matches: ScheduledMatch[] = [];
  for (const label of [...buckets.keys()].sort()) {
    const slice = buckets.get(label) ?? [];
    if (slice.length < 2) continue;
    matches.push(...generateRoundRobin(slice, { phase: 'group_stage', groupLabel: label }));
  }
  return matches;
}
