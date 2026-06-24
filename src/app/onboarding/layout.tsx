import Link from 'next/link';
import { signOut } from '../(auth)/actions';

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-orange font-black text-navy">M</span>
            <div className="leading-tight">
              <p className="font-black tracking-wide">MVP</p>
              <p className="text-xs text-white/70">Jogos Escolares Pro</p>
            </div>
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/10"
            >
              Sair
            </button>
          </form>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-navy/10 bg-card p-8 shadow-xl shadow-navy/5">
          {children}
        </div>
      </main>
    </div>
  );
}
