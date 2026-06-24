import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

type Props = { params: Promise<{ id: string }> };

export default async function CampeonatoOverviewPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [teamsRes, matchesRes] = await Promise.all([
    supabase.from('teams').select('id', { count: 'exact', head: true }).eq('championship_id', id),
    supabase.from('matches').select('id, status', { count: 'exact' }).eq('championship_id', id),
  ]);

  const teamCount = teamsRes.count ?? 0;
  const matchCount = matchesRes.count ?? 0;
  const playedCount = (matchesRes.data ?? []).filter((m) => m.status === 'finished').length;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Stat label="Equipes"  value={teamCount}  cta={teamCount === 0 ? 'Cadastrar' : 'Ver lista'} href={`/campeonatos/${id}/equipes`} />
      <Stat label="Jogos"    value={matchCount} cta={matchCount === 0 ? 'Gerar tabela' : 'Ver jogos'} href={`/campeonatos/${id}/tabela`} />
      <Stat label="Disputados" value={`${playedCount}/${matchCount}`} cta="Ver classificação" href={`/campeonatos/${id}/classificacao`} />
    </div>
  );
}

function Stat({ label, value, cta, href }: { label: string; value: string | number; cta: string; href: string }) {
  return (
    <div className="rounded-xl border border-navy/10 bg-card p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-2 text-4xl font-black text-navy">{value}</p>
      <Link href={href} className="mt-3 inline-block text-sm font-semibold text-orange hover:text-orange-soft">
        {cta} →
      </Link>
    </div>
  );
}
