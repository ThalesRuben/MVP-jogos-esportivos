import Link from 'next/link';
import { createChampionship } from '../actions';
import { FORMAT_LABEL, SPORT_LABEL } from '@/lib/types/db';

export const metadata = { title: 'Novo campeonato' };

type Props = { searchParams: Promise<{ error?: string }> };

export default async function NovoCampeonatoPage({ searchParams }: Props) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/dashboard" className="text-sm text-muted hover:text-navy">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-black text-navy">Novo campeonato</h1>
      <p className="mt-1 text-sm text-muted">Em menos de 5 minutos sua tabela está pronta.</p>

      <form action={createChampionship} className="mt-8 space-y-5 rounded-2xl border border-navy/10 bg-card p-6 shadow-sm">
        <Field label="Nome do campeonato" required>
          <input name="name" required maxLength={80} className={inputClass} placeholder="Ex.: Copa Interclasses 2026" />
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Modalidade" required>
            <select name="sport" required defaultValue="futsal" className={inputClass}>
              {Object.entries(SPORT_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <Field label="Categoria" required>
            <input name="category" required maxLength={40} className={inputClass} placeholder="Ex.: Fundamental II, Sub-15" />
          </Field>
        </div>

        <Field label="Formato" required>
          <select name="format" required defaultValue="round_robin" className={inputClass}>
            {Object.entries(FORMAT_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-muted">
            Mata-mata exige 2, 4, 8 ou 16 equipes.
          </span>
        </Field>

        <Field label="Local">
          <input name="location" maxLength={80} className={inputClass} placeholder="Quadra coberta, ginásio…" />
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Data inicial">
            <input name="start_date" type="date" className={inputClass} />
          </Field>
          <Field label="Data final">
            <input name="end_date" type="date" className={inputClass} />
          </Field>
        </div>

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/dashboard" className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-navy">Cancelar</Link>
          <button
            type="submit"
            className="rounded-full bg-orange px-6 py-2.5 font-semibold text-navy transition-colors hover:bg-orange-soft"
          >
            Criar campeonato
          </button>
        </div>
      </form>
    </div>
  );
}

const inputClass =
  'mt-1 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-ink focus:border-orange focus:outline-none focus:ring-2 focus:ring-orange/30';

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-navy">
        {label}{required && <span className="ml-0.5 text-orange">*</span>}
      </span>
      {children}
    </label>
  );
}
