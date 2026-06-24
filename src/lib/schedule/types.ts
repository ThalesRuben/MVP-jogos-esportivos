export type MatchPhase =
  | 'round_robin'
  | 'group_stage'
  | 'round_of_16'
  | 'quarterfinal'
  | 'semifinal'
  | 'final'
  | 'third_place';

export type ScheduledMatch = {
  round: number;
  phase: MatchPhase;
  teamAId: string;
  teamBId: string;
  groupLabel?: string;
};

export type ScheduleFormat = 'round_robin' | 'groups' | 'knockout';
