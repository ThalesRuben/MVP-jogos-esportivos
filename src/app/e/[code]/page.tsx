import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AthleteCard } from '@/components/athlete-card';
import type { RankingEntry, SportKind } from '@/lib/types/db';

type Props = { params: Promise<{ code: string }> };

type Payload = {
  school: { id: string; name: string; join_code: string };
  athletes: (RankingEntry & { sport: SportKind })[];
};

export async function generateMetadata({ params }: Props) {
  const { code } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('get_school_ranking', { p_code: code });
  const school = (data as Payload | null)?.school;
  return {
    title: school?.name ? `${school.name} — Ranking de atletas` : 'Ranking da escola',
  };
}

export default async function SchoolRankingPage({ params }: Props) {
  const { code } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('get_school_ranking', { p_code: code });
  const payload = data as Payload | null;
  if (!payload) notFound();

  const { school, athletes } = payload;

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-orange font-black text-navy">M</span>
            <div className="leading-tight">
              <p className="font-black tracking-wide">MVP</p>
              <p className="text-[11px] text-white/70">Jogos Escolares Pro</p>
            </div>
          </Link>
          <p className="text-xs uppercase tracking-widest text-white/60">Ranking da escola</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <section className="rounded-2xl bg-card p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-orange">Escola</p>
          <h1 className="mt-1 text-3xl font-black text-navy">{school.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {athletes.length} atleta{athletes.length === 1 ? '' : 's'} avaliado{athletes.length === 1 ? '' : 's'}
            {athletes.length > 0 && <> · ordenados por <strong>Overall</strong></>}
          </p>
        </section>

        <section className="mt-8">
          {athletes.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-navy/15 bg-card p-12 text-center">
              <p className="text-lg font-bold text-navy">Esta escola ainda não tem atletas avaliados.</p>
              <p className="mt-2 text-sm text-muted">As cartas aparecem aqui assim que o professor preencher as notas.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {athletes.map((a, i) => (
                <AthleteCard key={a.athlete_id} rank={i + 1} entry={a} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-navy/10 py-6 text-center text-sm text-muted">
        MVP — Match, Victory &amp; Performance.
      </footer>
    </div>
  );
}
