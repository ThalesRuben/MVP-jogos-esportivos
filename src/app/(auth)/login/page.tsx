import Link from 'next/link';
import { signIn } from '../actions';

type Props = {
  searchParams: Promise<{ error?: string; next?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { error, next } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-black text-navy">Entrar</h1>
      <p className="mt-1 text-sm text-muted">Acesse sua conta para gerenciar seus campeonatos.</p>

      <form action={signIn} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next ?? '/dashboard'} />

        <label className="block">
          <span className="text-sm font-semibold text-navy">E-mail</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-navy">Senha</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30"
          />
        </label>

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          type="submit"
          className="w-full rounded-full bg-orange py-3 font-semibold text-navy transition-colors hover:bg-orange-soft"
        >
          Entrar
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Ainda não tem conta?{' '}
        <Link href="/signup" className="font-semibold text-navy hover:text-orange">Criar conta</Link>
      </p>
    </>
  );
}
