import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createAthlete, deleteAthlete } from '../../actions';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function AtletasPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: teams } = await supabase
    .from('teams')
    .select('id, name')
    .eq('championship_id', id)
    .order('name');

  const { data: athletes } = await supabase
    .from('athletes')
    .select('id, name, birth_date, shirt_number, team_id, teams!inner(championship_id, name)')
    .eq('teams.championship_id', id)
    .order('name');

  const teamList = (teams ?? []) as { id: string; name: string }[];
  type AthleteRow = { id: string; name: string; birth_date: string | null; shirt_number: number | null; team_id: string; teams: { championship_id: string; name: string } };
  const athleteList = (athletes ?? []) as unknown as AthleteRow[];

  const byTeam = new Map<string, AthleteRow[]>();
  for (const a of athleteList) {
    const arr = byTeam.get(a.team_id) ?? [];
    arr.push(a);
    byTeam.set(a.team_id, arr);
  }

  if (teamList.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-navy/15 bg-card p-6 text-center text-sm text-muted">
        Cadastre as equipes primeiro para depois adicionar atletas.
      </p>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_320px]">
      <section className="space-y-6">
        {teamList.map((t) => {
          const list = byTeam.get(t.id) ?? [];
          return (
            <div key={t.id} className="rounded-xl border border-navy/10 bg-card p-4 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-wide text-orange">{t.name}</h3>
              {list.length === 0 ? (
                <p className="mt-2 text-xs text-muted">Sem atletas cadastrados.</p>
              ) : (
                <ul className="mt-3 divide-y divide-navy/5">
                  {list.map((a) => (
                    <li key={a.id} className="flex items-center justify-between py-2 text-sm">
                      <div>
                        <span className="font-semibold text-navy">
                          {a.shirt_number != null && (
                            <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-navy text-[11px] font-black text-white">{a.shirt_number}</span>
                          )}
                          {a.name}
                        </span>
                        {a.birth_date && <span className="ml-2 text-xs text-muted">Nasc.: {a.birth_date}</span>}
                      </div>
                      <form action={deleteAthlete}>
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="championship_id" value={id} />
                        <button type="submit" className="text-xs text-red-600 hover:underline">Remover</button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      <aside>
        <h2 className="text-lg font-black text-navy">Novo atleta</h2>
        <form action={createAthlete} className="mt-3 space-y-3 rounded-xl border border-navy/10 bg-card p-4 shadow-sm">
          <input type="hidden" name="championship_id" value={id} />
          <label className="block">
            <span className="text-xs font-semibold text-navy">Equipe</span>
            <select name="team_id" required className={inputClass}>
              <option value="">Selecione…</option>
              {teamList.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-navy">Nome</span>
            <input name="name" required maxLength={80} className={inputClass} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-navy">Camisa</span>
              <input name="shirt_number" type="number" min={0} max={99} className={inputClass} />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-navy">Nascimento</span>
              <input name="birth_date" type="date" className={inputClass} />
            </label>
          </div>
          {error && <p className="rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-700">{error}</p>}
          <button type="submit" className="w-full rounded-full bg-orange py-2 text-sm font-semibold text-navy transition-colors hover:bg-orange-soft">
            Adicionar
          </button>
        </form>
      </aside>
    </div>
  );
}

const inputClass =
  'mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-1.5 text-sm text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30';
