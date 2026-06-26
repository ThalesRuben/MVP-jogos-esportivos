import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ChampionshipForm } from '../../championship-form';
import { deleteChampionship, updateChampionship } from '../../actions';
import { getCurrentMembership } from '@/lib/auth';
import { DeleteChampionshipButton } from './delete-button';
import type { Championship } from '@/lib/types/db';

export const metadata = { title: 'Editar campeonato' };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function EditarCampeonatoPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;

  const membership = await getCurrentMembership();
  if (!membership || membership.role === 'student') notFound();

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('championships')
    .select('id, name, sport, category, location, start_date, end_date, format')
    .eq('id', id)
    .single();

  if (!data) notFound();
  const c = data as Pick<Championship, 'id' | 'name' | 'sport' | 'category' | 'location' | 'start_date' | 'end_date' | 'format'>;

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link href={`/campeonatos/${id}`} className="text-sm text-muted hover:text-navy">← Voltar ao campeonato</Link>
      <h1 className="mt-2 text-3xl font-black text-navy">Editar campeonato</h1>
      <p className="mt-1 text-sm text-muted">Atualize as informações básicas. Equipes, jogos e resultados continuam preservados.</p>

      <ChampionshipForm
        mode="edit"
        championship={c}
        action={updateChampionship}
        error={error}
        cancelHref={`/campeonatos/${id}`}
      />

      <section className="mt-10 rounded-2xl border border-red-200 bg-red-50/40 p-6">
        <h2 className="text-sm font-black uppercase tracking-wide text-red-700">Zona de risco</h2>
        <p className="mt-2 text-sm text-red-900/80">
          Excluir o campeonato apaga, em cascata, equipes, atletas, jogos, resultados e artilharia.
          Esta ação não pode ser desfeita.
        </p>
        <form action={deleteChampionship} className="mt-4">
          <input type="hidden" name="id" value={c.id} />
          <DeleteChampionshipButton name={c.name} />
        </form>
      </section>
    </div>
  );
}
