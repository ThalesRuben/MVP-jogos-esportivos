import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SPORT_LABEL, STATUS_LABEL, type Championship } from '@/lib/types/db';

export const metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: championships } = await supabase
    .from('championships')
    .select('id, name, sport, category, status, start_date, end_date, public_slug')
    .order('created_at', { ascending: false });

  const list = (championships ?? []) as Pick<
    Championship,
    'id' | 'name' | 'sport' | 'category' | 'status' | 'start_date' | 'end_date' | 'public_slug'
  >[];

  const counts = {
    total:    list.length,
    active:   list.filter((c) => c.status === 'active').length,
    finished: list.filter((c) => c.status === 'finished').length,
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-navy">Meus campeonatos</h1>
          <p className="mt-1 text-sm text-muted">
            {counts.total === 0
              ? 'Você ainda não criou nenhum campeonato.'
              : `${counts.total} no total · ${counts.active} em andamento · ${counts.finished} encerrados.`}
          </p>
        </div>
        <Link
          href="/campeonatos/novo"
          className="rounded-full bg-orange px-5 py-2.5 font-semibold text-navy transition-colors hover:bg-orange-soft"
        >
          + Criar campeonato
        </Link>
      </div>

      {counts.total === 0 ? (
        <EmptyState />
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <li key={c.id}>
              <Link
                href={`/campeonatos/${c.id}`}
                className="block h-full rounded-xl border border-navy/10 bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <p className="text-xs font-bold uppercase tracking-wide text-orange">
                  {SPORT_LABEL[c.sport]} · {c.category}
                </p>
                <h2 className="mt-1 text-lg font-black text-navy">{c.name}</h2>
                <p className="mt-2 text-xs text-muted">{STATUS_LABEL[c.status]}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="mt-8 rounded-xl border-2 border-dashed border-navy/15 bg-card p-12 text-center">
      <p className="text-lg font-bold text-navy">Tudo começa com um campeonato.</p>
      <p className="mt-2 text-sm text-muted">
        Clique em <strong>+ Criar campeonato</strong> para definir o formato, cadastrar equipes
        e gerar a tabela automaticamente.
      </p>
    </div>
  );
}
