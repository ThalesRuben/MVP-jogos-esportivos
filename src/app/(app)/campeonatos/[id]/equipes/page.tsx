import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createTeam, deleteTeam } from '../../actions';
import type { Team } from '@/lib/types/db';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function EquipesPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;

  const supabase = await createSupabaseServerClient();
  const { data: teams } = await supabase
    .from('teams')
    .select('id, name, coach_name, group_label')
    .eq('championship_id', id)
    .order('name');

  const list = (teams ?? []) as Pick<Team, 'id' | 'name' | 'coach_name' | 'group_label'>[];

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_320px]">
      <section>
        <h2 className="text-lg font-black text-navy">Equipes cadastradas</h2>
        {list.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed border-navy/15 bg-card p-6 text-center text-sm text-muted">
            Nenhuma equipe ainda. Cadastre a primeira ao lado.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-navy/10 rounded-xl border border-navy/10 bg-card">
            {list.map((t) => (
              <li key={t.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="font-semibold text-navy">{t.name}</p>
                  {t.coach_name && <p className="text-xs text-muted">Prof. {t.coach_name}</p>}
                </div>
                <form action={deleteTeam}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="championship_id" value={id} />
                  <button
                    type="submit"
                    className="rounded-full px-3 py-1 text-xs text-red-600 hover:bg-red-50"
                  >
                    Remover
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside>
        <h2 className="text-lg font-black text-navy">Nova equipe</h2>
        <form action={createTeam} className="mt-3 space-y-3 rounded-xl border border-navy/10 bg-card p-4 shadow-sm">
          <input type="hidden" name="championship_id" value={id} />
          <label className="block">
            <span className="text-xs font-semibold text-navy">Nome</span>
            <input name="name" required maxLength={60} className={inputClass} placeholder="6º A, 7º B…" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-navy">Professor responsável</span>
            <input name="coach_name" maxLength={80} className={inputClass} placeholder="Opcional" />
          </label>
          {error && <p className="rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-700">{error}</p>}
          <button
            type="submit"
            className="w-full rounded-full bg-orange py-2 text-sm font-semibold text-navy transition-colors hover:bg-orange-soft"
          >
            Adicionar
          </button>
        </form>
      </aside>
    </div>
  );
}

const inputClass =
  'mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-1.5 text-sm text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30';
