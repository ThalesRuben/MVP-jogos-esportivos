import Link from 'next/link';
import { signUp } from '../actions';

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function SignupPage({ searchParams }: Props) {
  const { error } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-black text-navy">Criar conta</h1>
      <p className="mt-1 text-sm text-muted">Comece a organizar seu próximo campeonato em minutos.</p>

      <form action={signUp} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-sm font-semibold text-navy">Nome completo</span>
          <input
            name="name"
            type="text"
            required
            autoComplete="name"
            className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30"
          />
        </label>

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
            minLength={8}
            autoComplete="new-password"
            className="mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30"
          />
          <span className="mt-1 block text-xs text-muted">Mínimo 8 caracteres.</span>
        </label>

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          type="submit"
          className="w-full rounded-full bg-orange py-3 font-semibold text-navy transition-colors hover:bg-orange-soft"
        >
          Criar conta
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Já tem conta?{' '}
        <Link href="/login" className="font-semibold text-navy hover:text-orange">Entrar</Link>
      </p>
    </>
  );
}
