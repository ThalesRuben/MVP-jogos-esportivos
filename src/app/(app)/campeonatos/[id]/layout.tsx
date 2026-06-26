import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentMembership } from '@/lib/auth';
import {
  SPORT_LABEL, STATUS_LABEL, FORMAT_LABEL,
  type Championship,
} from '@/lib/types/db';

type Props = {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
};

export default async function CampeonatoLayout({ children, params }: Props) {
  const { id } = await params;
  const [supabase, membership] = await Promise.all([
    createSupabaseServerClient(),
    getCurrentMembership(),
  ]);
  const { data } = await supabase
    .from('championships')
    .select('id, name, sport, category, format, status, public_slug')
    .eq('id', id)
    .single();

  if (!data) notFound();
  const c = data as Pick<Championship, 'id' | 'name' | 'sport' | 'category' | 'format' | 'status' | 'public_slug'>;
  const canManage = membership?.role === 'school_admin' || membership?.role === 'teacher';

  const tabs = [
    { href: `/campeonatos/${id}`,                label: 'Visão geral' },
    { href: `/campeonatos/${id}/equipes`,        label: 'Equipes' },
    { href: `/campeonatos/${id}/atletas`,        label: 'Atletas' },
    { href: `/campeonatos/${id}/tabela`,         label: 'Tabela' },
    { href: `/campeonatos/${id}/classificacao`,  label: 'Classificação' },
    { href: `/campeonatos/${id}/artilharia`,     label: 'Artilharia' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <Link href="/dashboard" className="text-sm text-muted hover:text-navy">← Dashboard</Link>

      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-orange">
            {SPORT_LABEL[c.sport]} · {c.category} · {FORMAT_LABEL[c.format]}
          </p>
          <h1 className="mt-1 text-3xl font-black text-navy">{c.name}</h1>
          <p className="mt-1 text-xs text-muted">Status: {STATUS_LABEL[c.status]}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <Link
              href={`/campeonatos/${id}/editar`}
              className="rounded-full border border-navy/20 px-4 py-2 text-sm font-semibold text-navy transition-colors hover:bg-navy/5"
            >
              Editar
            </Link>
          )}
          <Link
            href={`/c/${c.public_slug}`}
            target="_blank"
            className="rounded-full border border-navy/20 px-4 py-2 text-sm font-semibold text-navy transition-colors hover:bg-navy/5"
          >
            Portal público ↗
          </Link>
        </div>
      </div>

      <nav className="mt-6 flex flex-wrap gap-1 border-b border-navy/10">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="rounded-t-md border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted hover:border-orange hover:text-navy"
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">{children}</div>
    </div>
  );
}
