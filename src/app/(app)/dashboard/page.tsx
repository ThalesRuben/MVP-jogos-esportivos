import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentMembership } from '@/lib/auth';
import { SPORT_LABEL, STATUS_LABEL, type Championship } from '@/lib/types/db';

export const metadata = { title: 'Dashboard' };

type UpcomingMatchRow = {
  id: string;
  championship_id: string;
  round: number;
  match_date: string | null;
  location: string | null;
  team_a: { name: string } | null;
  team_b: { name: string } | null;
  championship: { name: string } | null;
};

export default async function DashboardPage() {
  const membership = await getCurrentMembership();
  // Layout (app) já redireciona se não tiver — aqui é só safe guard.
  if (!membership) return null;

  const canManage = membership.role === 'school_admin' || membership.role === 'teacher';
  const isAdmin   = membership.role === 'school_admin';

  const supabase = await createSupabaseServerClient();
  const [{ data: championships }, { data: upcomingRaw }] = await Promise.all([
    supabase
      .from('championships')
      .select('id, name, sport, category, status, start_date, end_date, public_slug')
      .order('created_at', { ascending: false }),
    supabase
      .from('matches')
      .select(`
        id, championship_id, round, match_date, location,
        team_a:teams!matches_team_a_id_fkey(name),
        team_b:teams!matches_team_b_id_fkey(name),
        championship:championships!inner(name)
      `)
      .eq('status', 'scheduled')
      .order('match_date', { ascending: true, nullsFirst: false })
      .order('round',      { ascending: true })
      .limit(6),
  ]);

  const list = (championships ?? []) as Pick<
    Championship,
    'id' | 'name' | 'sport' | 'category' | 'status' | 'start_date' | 'end_date' | 'public_slug'
  >[];

  const upcoming = (upcomingRaw ?? []) as unknown as UpcomingMatchRow[];

  const counts = {
    total:    list.length,
    active:   list.filter((c) => c.status === 'active').length,
    finished: list.filter((c) => c.status === 'finished').length,
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-navy">
            {canManage ? 'Campeonatos da escola' : 'Campeonatos'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {counts.total === 0
              ? canManage
                ? 'Nenhum campeonato criado ainda.'
                : 'Sua escola ainda não tem campeonatos.'
              : `${counts.total} no total · ${counts.active} em andamento · ${counts.finished} encerrados.`}
          </p>
        </div>
        {canManage && (
          <Link
            href="/campeonatos/novo"
            className="rounded-full bg-orange px-5 py-2.5 font-semibold text-navy transition-colors hover:bg-orange-soft"
          >
            + Criar campeonato
          </Link>
        )}
      </div>

      {isAdmin && membership.joinCode && (
        <Link
          href="/escola/membros"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange/30 bg-orange/5 px-5 py-4 transition-colors hover:bg-orange/10"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-orange">
              Código da escola
            </p>
            <p className="mt-0.5 text-sm text-navy">
              Compartilhe este código com professores e alunos. <span className="font-semibold">Ver membros →</span>
            </p>
          </div>
          <code className="rounded-lg bg-navy px-4 py-2 font-mono text-lg font-black tracking-widest text-white">
            {membership.joinCode}
          </code>
        </Link>
      )}

      {counts.total === 0 ? (
        <EmptyState canManage={canManage} />
      ) : (
        <>
          {upcoming.length > 0 && <UpcomingMatches matches={upcoming} />}

          <h2 className="mt-10 text-sm font-black uppercase tracking-wide text-orange">
            Todos os campeonatos
          </h2>
          <ul className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
        </>
      )}
    </div>
  );
}

function UpcomingMatches({ matches }: { matches: UpcomingMatchRow[] }) {
  return (
    <section className="mt-8 rounded-2xl border border-navy/10 bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black uppercase tracking-wide text-orange">Próximos jogos</h2>
        <span className="text-xs text-muted">{matches.length} próximo(s)</span>
      </div>
      <ul className="mt-3 divide-y divide-navy/5">
        {matches.map((m) => (
          <li key={m.id}>
            <Link
              href={`/campeonatos/${m.championship_id}/tabela`}
              className="grid grid-cols-[1fr_auto] items-center gap-3 py-3 transition-colors hover:bg-navy/[0.02]"
            >
              <div>
                <p className="text-sm font-semibold text-navy">
                  {m.team_a?.name ?? '—'} <span className="text-muted">×</span> {m.team_b?.name ?? '—'}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {m.championship?.name ?? '—'} · Rodada {m.round}
                  {m.location && <> · {m.location}</>}
                </p>
              </div>
              <p className="text-right text-xs font-medium text-navy">
                {formatMatchDate(m.match_date)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function formatMatchDate(value: string | null): string {
  if (!value) return 'Sem data';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Sem data';
  return d.toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function EmptyState({ canManage }: { canManage: boolean }) {
  return (
    <div className="mt-8 rounded-xl border-2 border-dashed border-navy/15 bg-card p-12 text-center">
      <p className="text-lg font-bold text-navy">
        {canManage ? 'Tudo começa com um campeonato.' : 'Sua escola ainda não publicou campeonatos.'}
      </p>
      <p className="mt-2 text-sm text-muted">
        {canManage ? (
          <>Clique em <strong>+ Criar campeonato</strong> para definir o formato, cadastrar equipes e gerar a tabela automaticamente.</>
        ) : (
          'Volte mais tarde — quando o professor publicar um campeonato, ele aparecerá aqui.'
        )}
      </p>
    </div>
  );
}
