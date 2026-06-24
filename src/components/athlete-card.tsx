import { SPORT_LABEL, STAT_LABEL, type RankingEntry, type SportKind, type StatKey } from '@/lib/types/db';

type Props = {
  rank?: number;            // posição opcional no ranking
  entry: RankingEntry;
};

/**
 * Carta de atleta inspirada em FIFA Ultimate Team.
 * Vertical, 1:1.4. Combinada num grid pra mostrar ranking.
 */
export function AthleteCard({ rank, entry }: Props) {
  const overallColor = colorFor(entry.overall);
  const sportIcon    = sportIconFor(entry.sport);

  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-navy via-navy to-navy/80 p-4 text-white shadow-xl shadow-navy/20 ring-1 ring-white/10">
      {rank && (
        <span className="absolute right-3 top-3 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white/80">
          #{rank}
        </span>
      )}

      {/* Topo: OVR + esporte */}
      <header className="flex items-start gap-3">
        <div className={`flex h-16 w-16 flex-col items-center justify-center rounded-xl ${overallColor} font-black`}>
          <span className="text-[10px] uppercase tracking-wide opacity-75">OVR</span>
          <span className="text-3xl leading-none">{entry.overall}</span>
        </div>
        {entry.sport && (
          <div className="text-right">
            <p className="text-2xl leading-none">{sportIcon}</p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-orange">
              {SPORT_LABEL[entry.sport]}
            </p>
          </div>
        )}
      </header>

      {/* Nome + time */}
      <div className="mt-4 border-b border-white/10 pb-3">
        <h3 className="text-lg font-black leading-tight">{entry.athlete_name}</h3>
        <p className="mt-0.5 text-xs text-white/60">
          {entry.shirt_number != null && <>#{entry.shirt_number} · </>}
          {entry.team_name}
          {entry.school_name && <span className="block text-white/40">{entry.school_name}</span>}
        </p>
      </div>

      {/* Atributos */}
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {(Object.keys(STAT_LABEL) as StatKey[]).map((key) => (
          <li key={key} className="flex items-center justify-between font-mono">
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/60">
              {STAT_LABEL[key].short}
            </span>
            <span className={`font-black ${textColorFor(entry[key])}`}>
              {entry[key]}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}

function colorFor(value: number): string {
  if (value >= 85) return 'bg-gradient-to-br from-yellow-300 to-orange text-navy';
  if (value >= 70) return 'bg-gradient-to-br from-orange to-orange/80 text-navy';
  if (value >= 50) return 'bg-white/20 text-white';
  return 'bg-white/10 text-white/80';
}

function textColorFor(value: number): string {
  if (value >= 85) return 'text-yellow-300';
  if (value >= 70) return 'text-orange';
  if (value >= 50) return 'text-white';
  return 'text-white/50';
}

function sportIconFor(sport?: SportKind): string {
  switch (sport) {
    case 'futsal':   return '⚽';
    case 'volei':    return '🏐';
    case 'basquete': return '🏀';
    case 'handebol': return '🤾';
    default:         return '🏆';
  }
}
