import type { MatchPhase, ScheduledMatch } from './types';

export type FinishedKnockoutMatch = {
  id: string;
  phase: MatchPhase;
  teamAId: string | null;
  teamBId: string | null;
  goalsTeamA: number;
  goalsTeamB: number;
  createdAt: string;
};

const PROGRESSION: Partial<Record<MatchPhase, MatchPhase>> = {
  round_of_16:  'quarterfinal',
  quarterfinal: 'semifinal',
  semifinal:    'final',
};

const ROUND_BY_PHASE: Record<MatchPhase, number> = {
  round_robin:  1,
  group_stage:  1,
  round_of_16:  1,
  quarterfinal: 2,
  semifinal:    3,
  final:        4,
  third_place:  4,
};

export type AdvanceOutcome =
  | { kind: 'none'; reason: 'no_knockout_matches' | 'already_advanced' | 'phase_complete_terminal' }
  | { kind: 'pending'; reason: 'incomplete' | 'draw'; phase: MatchPhase }
  | { kind: 'advance'; phase: MatchPhase; matches: ScheduledMatch[] };

/**
 * Decide o que fazer com a próxima fase do chaveamento.
 *
 * Recebe TODAS as partidas knockout do campeonato (finalizadas ou não)
 * mais a lista de fases que já existem em scheduled/finished. Retorna
 * uma lista de novas partidas a inserir (sem duplicar fases existentes).
 *
 * Empate em partida de mata-mata bloqueia o avanço (sinaliza `draw`)
 * — o professor precisa ajustar o placar antes.
 */
export function planKnockoutAdvance(
  finishedMatches: readonly FinishedKnockoutMatch[],
  scheduledPhasesExisting: ReadonlySet<MatchPhase>,
): AdvanceOutcome {
  // Identifica a fase "atual" do bracket: a mais avançada com matches finalizadas.
  const phasesPresent = new Set(finishedMatches.map((m) => m.phase));
  const order: MatchPhase[] = ['round_of_16', 'quarterfinal', 'semifinal', 'final', 'third_place'];
  const currentPhase = [...order].reverse().find((p) => phasesPresent.has(p));

  if (!currentPhase) return { kind: 'none', reason: 'no_knockout_matches' };

  const phaseMatches = [...finishedMatches]
    .filter((m) => m.phase === currentPhase)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // Empate em fase eliminatória? bloqueia avanço.
  if (phaseMatches.some((m) => m.goalsTeamA === m.goalsTeamB)) {
    return { kind: 'pending', reason: 'draw', phase: currentPhase };
  }

  // Fases terminais (final e disputa de 3º) não geram próxima.
  if (currentPhase === 'final' || currentPhase === 'third_place') {
    return { kind: 'none', reason: 'phase_complete_terminal' };
  }

  const nextPhase = PROGRESSION[currentPhase];
  if (!nextPhase) return { kind: 'none', reason: 'phase_complete_terminal' };

  if (scheduledPhasesExisting.has(nextPhase)) {
    return { kind: 'none', reason: 'already_advanced' };
  }

  const winners = phaseMatches.map((m) => winnerId(m));
  const newMatches: ScheduledMatch[] = [];

  // Vencedores se enfrentam em pares conforme a ordem do bracket.
  for (let i = 0; i < winners.length; i += 2) {
    const a = winners[i];
    const b = winners[i + 1];
    if (!a || !b) continue;
    newMatches.push({
      round: ROUND_BY_PHASE[nextPhase],
      phase: nextPhase,
      teamAId: a,
      teamBId: b,
    });
  }

  // Se a próxima fase é a final e estamos vindo das semis: gera também o 3º lugar.
  if (nextPhase === 'final' && currentPhase === 'semifinal' && !scheduledPhasesExisting.has('third_place')) {
    const losers = phaseMatches.map(loserId).filter((id): id is string => id !== null);
    for (let i = 0; i < losers.length; i += 2) {
      const a = losers[i];
      const b = losers[i + 1];
      if (!a || !b) continue;
      newMatches.push({
        round: ROUND_BY_PHASE.third_place,
        phase: 'third_place',
        teamAId: a,
        teamBId: b,
      });
    }
  }

  return { kind: 'advance', phase: nextPhase, matches: newMatches };
}

function winnerId(m: FinishedKnockoutMatch): string | null {
  if (m.goalsTeamA > m.goalsTeamB) return m.teamAId;
  if (m.goalsTeamB > m.goalsTeamA) return m.teamBId;
  return null;
}

function loserId(m: FinishedKnockoutMatch): string | null {
  if (m.goalsTeamA > m.goalsTeamB) return m.teamBId;
  if (m.goalsTeamB > m.goalsTeamA) return m.teamAId;
  return null;
}
