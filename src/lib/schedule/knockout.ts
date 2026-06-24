import type { MatchPhase, ScheduledMatch } from './types';

/**
 * Mata-mata simples. Recebe times já semeados (índice 0 = melhor seed).
 * Apoia 2, 4, 8 e 16 times. Cria apenas a 1ª fase do chaveamento;
 * fases seguintes são geradas após o resultado (e o spec do MVP cobre só "simples").
 *
 * Para 4 times: SF (1 vs 4) e (2 vs 3); a final é criada após as semis.
 */
export function generateKnockoutFirstRound(teamIds: readonly string[]): ScheduledMatch[] {
  const n = teamIds.length;
  if (n < 2) return [];
  if (!isPowerOfTwo(n) || n > 16) {
    throw new Error(`Mata-mata simples no MVP exige 2, 4, 8 ou 16 times (recebido: ${n})`);
  }

  const phase = phaseForBracketSize(n);
  const matches: ScheduledMatch[] = [];

  // Pareamento padrão de chaveamento: seed 1 vs seed n, seed 2 vs n-1, ...
  for (let i = 0; i < n / 2; i++) {
    matches.push({
      round: 1,
      phase,
      teamAId: teamIds[i],
      teamBId: teamIds[n - 1 - i],
    });
  }
  return matches;
}

function isPowerOfTwo(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

function phaseForBracketSize(n: number): MatchPhase {
  switch (n) {
    case 2: return 'final';
    case 4: return 'semifinal';
    case 8: return 'quarterfinal';
    case 16: return 'round_of_16';
    default: throw new Error(`Sem fase definida para tamanho ${n}`);
  }
}
