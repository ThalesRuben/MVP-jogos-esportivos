import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signOut } from '../(auth)/actions';
import { getCurrentMembership } from '@/lib/auth';
import { ROLE_LABEL } from '@/lib/types/db';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const membership = await getCurrentMembership();
  if (!membership) redirect('/onboarding');

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-orange font-black text-navy">M</span>
            <div className="leading-tight">
              <p className="font-black tracking-wide">MVP</p>
              <p className="text-[11px] text-white/70">Jogos Escolares Pro</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 text-sm font-semibold md:flex">
            <Link href="/dashboard" className="rounded-full px-3 py-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white">
              Campeonatos
            </Link>
            {membership.role !== 'student' && (
              <Link href="/atletas" className="rounded-full px-3 py-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                Atletas
              </Link>
            )}
            {membership.role === 'school_admin' && (
              <Link href="/escola/membros" className="rounded-full px-3 py-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                Membros
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-4 text-sm">
            <div className="hidden text-right md:block">
              <p className="text-white/90">
                {membership.schoolName || 'Super admin'}
              </p>
              <p className="text-[11px] uppercase tracking-wide text-orange">
                {membership.isSuperAdmin ? 'Super admin' : ROLE_LABEL[membership.role]}
              </p>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/10"
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
