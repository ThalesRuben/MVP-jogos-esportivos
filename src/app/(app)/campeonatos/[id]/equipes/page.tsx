import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createTeam, deleteTeam, updateTeamGroup } from '../../actions';
import type { Team } from '@/lib/types/db';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

const GROUP_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default async function EquipesPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;

  const supabase = await createSupabaseServerClient();
  const [{ data: teams }, { data: champ }] = await Promise.all([
    supabase
      .from('teams')
      .select('id, name, coach_name, group_label')
      .eq('championship_id', id)
      .order('group_label', { ascending: true, nullsFirst: false })
      .order('name'),
    supabase.from('championships').select('format').eq('id', id).single(),
  ]);

  const list = (teams ?? []) as Pick<Team, 'id' | 'name' | 'coach_name' | 'group_label'>[];
  const isGroups = champ?.format === 'groups';

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_320px]">
      <section>
        <h2 className="text-lg font-black text-navy">Equipes cadastradas</h2>
        {isGroups && (
          <p className="mt-2 rounded-md bg-orange/10 px-3 py-2 text-xs text-navy">
            Formato <strong>fase de grupos</strong>: defina o grupo (A, B, C…) de cada equipe.
            Equipes sem grupo são ignoradas na geração da tabela. Se preferir, deixe em branco
            e o sistema sorteia em grupos de 4 ao gerar a tabela.
          </p>
        )}
        {list.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed border-navy/15 bg-card p-6 text-center text-sm text-muted">
            Nenhuma equipe ainda. Cadastre a primeira ao lado.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-navy/10 rounded-xl border border-navy/10 bg-card">
            {list.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy">
                    {isGroups && t.group_label && (
                      <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded bg-navy text-[11px] font-black text-white">
                        {t.group_label}
                      </span>
                    )}
                    {t.name}
                  </p>
                  {t.coach_name && <p className="text-xs text-muted">Prof. {t.coach_name}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isGroups && (
                    <form action={updateTeamGroup} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="championship_id" value={id} />
                      <select
                        name="group_label"
                        defaultValue={t.group_label ?? ''}
                        className="rounded-md border border-navy/15 bg-white px-2 py-1 text-xs"
                      >
                        <option value="">— sem grupo —</option>
                        {GROUP_OPTIONS.map((g) => (<option key={g} value={g}>Grupo {g}</option>))}
                      </select>
                      <button
                        type="submit"
                        className="rounded-full bg-orange/10 px-2 py-1 text-[11px] font-semibold text-navy hover:bg-orange hover:text-white"
                      >
                        Salvar
                      </button>
                    </form>
                  )}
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
                </div>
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
