import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCurrentMembership } from '@/lib/auth';
import { ROLE_LABEL, type MemberRole } from '@/lib/types/db';
import { removeSchoolMember, renameSchool } from './actions';
import { CopyJoinCode } from './copy-code';
import { RemoveMemberButton } from './remove-button';

export const metadata = { title: 'Membros da escola' };

type Props = { searchParams: Promise<{ error?: string }> };

type MemberRow = {
  membership_id: string;
  user_id: string;
  name: string;
  email: string;
  role: MemberRole;
  created_at: string;
};

export default async function MembrosPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const membership = await getCurrentMembership();
  if (!membership) notFound();
  if (membership.role !== 'school_admin') notFound();

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('list_school_members');
  const members = (data ?? []) as MemberRow[];

  const counts = {
    admin:   members.filter((m) => m.role === 'school_admin').length,
    teacher: members.filter((m) => m.role === 'teacher').length,
    student: members.filter((m) => m.role === 'student').length,
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link href="/dashboard" className="text-sm text-muted hover:text-navy">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-black text-navy">Membros da escola</h1>
      <p className="mt-1 text-sm text-muted">
        Quem está na sua escola e como entrar. Apenas administradores acessam esta página.
      </p>

      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <section className="mt-8 rounded-2xl border border-orange/30 bg-gradient-to-br from-navy to-navy/90 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-orange">Código da escola</p>
            <p className="mt-1 text-sm text-white/80">
              Professores e alunos usam este código no signup para entrar na <strong>{membership.schoolName}</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <code className="rounded-md bg-orange px-4 py-2 font-mono text-lg font-black tracking-widest text-navy">
              {membership.joinCode}
            </code>
            <CopyJoinCode code={membership.joinCode} />
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-black text-navy">Renomear escola</h2>
        <form action={renameSchool} className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-navy/10 bg-card p-4 shadow-sm">
          <label className="flex-1 min-w-[220px] block">
            <span className="text-xs font-semibold text-navy">Nome</span>
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={membership.schoolName}
              className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-1.5 text-sm focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30"
            />
          </label>
          <button
            type="submit"
            className="rounded-full bg-orange px-5 py-2 text-sm font-semibold text-navy transition-colors hover:bg-orange-soft"
          >
            Salvar
          </button>
        </form>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-black text-navy">Pessoas</h2>
          <p className="text-xs text-muted">
            {counts.admin} admin{counts.admin === 1 ? '' : 's'} ·{' '}
            {counts.teacher} professor{counts.teacher === 1 ? '' : 'es'} ·{' '}
            {counts.student} aluno{counts.student === 1 ? '' : 's'}
          </p>
        </div>

        {members.length === 0 ? (
          <p className="mt-4 rounded-md border border-dashed border-navy/15 bg-card p-6 text-center text-sm text-muted">
            Ninguém entrou ainda.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-navy/10 overflow-hidden rounded-xl border border-navy/10 bg-card shadow-sm">
            {members.map((m) => {
              const isSelf = m.user_id === membership.userId;
              return (
                <li key={m.membership_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold text-navy">
                      {m.name}
                      {isSelf && (
                        <span className="rounded-full bg-navy/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                          você
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted">{m.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${roleBadgeClass(m.role)}`}>
                      {ROLE_LABEL[m.role]}
                    </span>
                    <form action={removeSchoolMember}>
                      <input type="hidden" name="membership_id" value={m.membership_id} />
                      <RemoveMemberButton name={m.name} />
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function roleBadgeClass(role: MemberRole): string {
  switch (role) {
    case 'school_admin': return 'bg-orange/20 text-orange';
    case 'teacher':      return 'bg-navy/10 text-navy';
    case 'student':      return 'bg-navy/5 text-muted';
  }
}
