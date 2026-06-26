import Link from 'next/link';
import { createChampionship } from '../actions';
import { ChampionshipForm } from '../championship-form';

export const metadata = { title: 'Novo campeonato' };

type Props = { searchParams: Promise<{ error?: string }> };

export default async function NovoCampeonatoPage({ searchParams }: Props) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/dashboard" className="text-sm text-muted hover:text-navy">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-black text-navy">Novo campeonato</h1>
      <p className="mt-1 text-sm text-muted">Em menos de 5 minutos sua tabela está pronta.</p>

      <ChampionshipForm
        mode="create"
        action={createChampionship}
        error={error}
        cancelHref="/dashboard"
      />
    </div>
  );
}
