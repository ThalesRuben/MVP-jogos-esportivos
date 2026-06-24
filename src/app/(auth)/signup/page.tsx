import Link from 'next/link';
import { signUp } from '../actions';

type Props = {
  searchParams: Promise<{ error?: string; mode?: 'create' | 'join' }>;
};

export default async function SignupPage({ searchParams }: Props) {
  const { error, mode: rawMode } = await searchParams;
  const mode = rawMode === 'join' ? 'join' : 'create';

  return (
    <>
      <h1 className="text-2xl font-black text-navy">Criar conta</h1>
      <p className="mt-1 text-sm text-muted">
        {mode === 'create'
          ? 'Cadastre sua escola e comece a organizar campeonatos em minutos.'
          : 'Use o código fornecido pela sua escola para entrar como professor ou aluno.'}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-navy/5 p-1 text-sm font-semibold">
        <Link
          href="/signup?mode=create"
          className={`rounded-full py-2 text-center transition-colors ${
            mode === 'create' ? 'bg-orange text-navy shadow-sm' : 'text-navy/70 hover:bg-navy/10'
          }`}
        >
          Cadastrar escola
        </Link>
        <Link
          href="/signup?mode=join"
          className={`rounded-full py-2 text-center transition-colors ${
            mode === 'join' ? 'bg-orange text-navy shadow-sm' : 'text-navy/70 hover:bg-navy/10'
          }`}
        >
          Entrar com código
        </Link>
      </div>

      <form action={signUp} className="mt-6 space-y-4">
        <input type="hidden" name="mode" value={mode} />

        <label className="block">
          <span className="text-sm font-semibold text-navy">Nome completo</span>
          <input name="name" type="text" required autoComplete="name" className={inputClass} />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-navy">E-mail</span>
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-navy">Senha</span>
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
          <span className="mt-1 block text-xs text-muted">Mínimo 8 caracteres.</span>
        </label>

        {mode === 'create' ? (
          <label className="block">
            <span className="text-sm font-semibold text-navy">Nome da escola</span>
            <input name="school_name" type="text" required minLength={2} maxLength={80} className={inputClass} placeholder="Colégio Estadual…" />
          </label>
        ) : (
          <>
            <label className="block">
              <span className="text-sm font-semibold text-navy">Código da escola</span>
              <input
                name="join_code"
                type="text"
                required
                maxLength={12}
                className={`${inputClass} font-mono uppercase tracking-widest`}
                placeholder="A1B2C3"
              />
              <span className="mt-1 block text-xs text-muted">Peça ao administrador da escola.</span>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-navy">Eu sou</span>
              <select name="role" required defaultValue="" className={inputClass}>
                <option value="" disabled>Selecione…</option>
                <option value="teacher">Professor(a)</option>
                <option value="student">Aluno(a)</option>
              </select>
            </label>
          </>
        )}

        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          className="w-full rounded-full bg-orange py-3 font-semibold text-navy transition-colors hover:bg-orange-soft"
        >
          {mode === 'create' ? 'Criar conta e escola' : 'Entrar na escola'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Já tem conta?{' '}
        <Link href="/login" className="font-semibold text-navy hover:text-orange">Entrar</Link>
      </p>
    </>
  );
}

const inputClass =
  'mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30';
