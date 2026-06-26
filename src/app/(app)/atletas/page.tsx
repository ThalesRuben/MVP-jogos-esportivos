import { redirect } from 'next/navigation';
import { getCurrentMembership } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AthleteCard } from '@/components/athlete-card';
import { SPORT_LABEL, STAT_LABEL, type SportKind, type StatKey, type RankingEntry } from '@/lib/types/db';
import { updateAthleteStats } from './actions';

export const metadata = { title: 'Atletas — Avaliações' };

type Props = {
  searchParams: Promise<{ error?: string; saved?: string }>;
};

type AthleteRow = {
  id: string;
  name: string;
  shirt_number: number | null;
  team: { id: string; name: string; championship: { id: string; name: string; sport: SportKind } | null } | null;
};

export default async function AtletasPage({ searchParams }: Props) {
  const membership = await getCurrentMembership();
  if (!membership) redirect('/onboarding');
  if (membership.role === 'student') redirect('/dashboard');

  const { error, saved } = await searchParams;

  const supabase = await createSupabaseServerClient();

  const { data: athletesData } = await supabase
    .from('athletes')
    .select(`
      id, name, shirt_number,
      team:teams(id, name, championship:championships(id, name, sport))
    `)
    .order('name');

  const athletes = (athletesData ?? []) as unknown as AthleteRow[];
  const ids = athletes.map((a) => a.id);

  const { data: statsData } = ids.length
    ? await supabase
        .from('athlete_stats')
        .select('athlete_id, tecnica, fisico, disciplina, lideranca, mentalidade, overall')
        .in('athlete_id', ids)
    : { data: [] };

  const statsMap = new Map((statsData ?? []).map((s) => [s.athlete_id, s]));

  // Agrupa por campeonato pra organização visual
  const byChampionship = new Map<string, { name: string; sport: SportKind; athletes: AthleteRow[] }>();
  for (const a of athletes) {
    const c = a.team?.championship;
    if (!c) continue;
    if (!byChampionship.has(c.id)) {
      byChampionship.set(c.id, { name: c.name, sport: c.sport, athletes: [] });
    }
    byChampionship.get(c.id)!.athletes.push(a);
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <header>
        <h1 className="text-3xl font-black text-navy">Avaliações de atleta</h1>
        <p className="mt-1 text-sm text-muted">
          Defina os atributos de cada atleta (0–99). O <strong>Overall</strong> é a média.
          A carta aparece no portal público do campeonato, no ranking da escola e na página inicial.
        </p>
      </header>

      {error && <p className="mt-4 rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {byChampionship.size === 0 ? (
        <div className="mt-8 rounded-xl border-2 border-dashed border-navy/15 bg-card p-12 text-center">
          <p className="text-lg font-bold text-navy">Nenhum atleta cadastrado ainda.</p>
          <p className="mt-2 text-sm text-muted">Cadastre equipes e atletas dentro de um campeonato pra poder avaliá-los aqui.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {[...byChampionship.entries()].map(([cid, c]) => (
            <section key={cid}>
              <h2 className="text-lg font-black text-navy">
                {c.name} <span className="ml-1 text-xs font-bold uppercase tracking-wide text-orange">{SPORT_LABEL[c.sport]}</span>
              </h2>
              <ul className="mt-3 space-y-3">
                {c.athletes.map((a) => {
                  const s = statsMap.get(a.id) ?? {
                    athlete_id: a.id, tecnica: 50, fisico: 50, disciplina: 50, lideranca: 50, mentalidade: 50, overall: 50,
                  };
                  const justSaved = saved === a.id;
                  const entry: RankingEntry = {
                    athlete_id:  a.id,
                    athlete_name: a.name,
                    shirt_number: a.shirt_number,
                    team_name:   a.team?.name ?? '',
                    sport:       a.team?.championship?.sport,
                    tecnica:     s.tecnica,
                    fisico:      s.fisico,
                    disciplina:  s.disciplina,
                    lideranca:   s.lideranca,
                    mentalidade: s.mentalidade,
                    overall:     s.overall,
                  };
                  return (
                    <li
                      key={a.id}
                      className={`grid gap-6 rounded-xl border bg-card p-5 shadow-sm md:grid-cols-[260px_1fr] ${
                        justSaved ? 'border-emerald-300 ring-2 ring-emerald-200' : 'border-navy/10'
                      }`}
                    >
                      {/* Preview da carta atual */}
                      <div className="self-start">
                        <AthleteCard entry={entry} />
                        <a
                          href={`/api/cartas/${a.id}`}
                          download={`carta-${slugify(a.name)}.png`}
                          className="mt-3 block w-full rounded-full border border-navy/15 px-3 py-1.5 text-center text-xs font-semibold text-navy transition-colors hover:bg-navy/5"
                        >
                          ⬇ Baixar PNG
                        </a>
                      </div>

                      {/* Form de edição */}
                      <form action={updateAthleteStats} className="flex flex-col gap-3">
                        <input type="hidden" name="athlete_id" value={a.id} />
                        <div>
                          <p className="font-semibold text-navy">{a.name}</p>
                          <p className="text-xs text-muted">
                            {a.shirt_number != null && <>#{a.shirt_number} · </>}
                            {a.team?.name}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                          {(Object.keys(STAT_LABEL) as StatKey[]).map((key) => (
                            <label key={key} className="block">
                              <span className="text-[11px] font-bold uppercase tracking-wide text-navy/70">
                                {STAT_LABEL[key].long}
                              </span>
                              <input
                                name={key}
                                type="number"
                                min={0}
                                max={99}
                                required
                                defaultValue={s[key]}
                                className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-2 py-1.5 text-center text-sm font-bold focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30"
                              />
                            </label>
                          ))}
                        </div>

                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted">
                            {justSaved ? '✓ Salvo' : 'Atualize os valores e salve abaixo.'}
                          </p>
                          <button
                            type="submit"
                            className="rounded-full bg-orange px-5 py-1.5 text-sm font-semibold text-navy transition-colors hover:bg-orange-soft"
                          >
                            Salvar
                          </button>
                        </div>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
