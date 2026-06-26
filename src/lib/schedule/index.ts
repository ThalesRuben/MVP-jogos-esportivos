import { generateGroups } from './groups';
import { generateKnockoutFirstRound } from './knockout';
import { generateRoundRobin } from './round-robin';
import type { ScheduledMatch, ScheduleFormat } from './types';

export type { ScheduledMatch, ScheduleFormat, MatchPhase } from './types';
export { generateRoundRobin } from './round-robin';
export { generateGroups } from './groups';
export { generateKnockoutFirstRound } from './knockout';
export { planKnockoutAdvance, type FinishedKnockoutMatch, type AdvanceOutcome } from './advance';

export function generateSchedule(
  format: ScheduleFormat,
  teamIds: readonly string[],
  opts: { groupSize?: number; groupOf?: ReadonlyMap<string, string> } = {},
): ScheduledMatch[] {
  switch (format) {
    case 'round_robin': return generateRoundRobin(teamIds);
    case 'groups':      return generateGroups(teamIds, opts);
    case 'knockout':    return generateKnockoutFirstRound(teamIds);
  }
}
