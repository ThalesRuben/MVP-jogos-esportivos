import Link from 'next/link';
import { FORMAT_LABEL, SPORT_LABEL, type Championship } from '@/lib/types/db';

type Mode =
  | { mode: 'create' }
  | { mode: 'edit'; championship: Pick<Championship,
      'id' | 'name' | 'sport' | 'category' | 'location' | 'start_date' | 'end_date' | 'format'> };

type Props = {
  action: (formData: FormData) => Promise<void>;
  error?: string;
  cancelHref: string;
} & Mode;

export function ChampionshipForm(props: Props) {
  const isEdit = props.mode === 'edit';
  const c = isEdit ? props.championship : null;

  return (
    <form
      action={props.action}
      className="mt-8 space-y-5 rounded-2xl border border-navy/10 bg-card p-6 shadow-sm"
    >
      {isEdit && <input type="hidden" name="id" value={c!.id} />}

      <Field label="Nome do campeonato" required>
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={c?.name ?? ''}
          className={inputClass}
          placeholder="Ex.: Copa Interclasses 2026"
        />
      </Field>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Modalidade" required>
          <select name="sport" required defaultValue={c?.sport ?? 'futsal'} className={inputClass}>
            {Object.entries(SPORT_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
        <Field label="Categoria" required>
          <input
            name="category"
            required
            maxLength={40}
            defaultValue={c?.category ?? ''}
            className={inputClass}
            placeholder="Ex.: Fundamental II, Sub-15"
          />
        </Field>
      </div>

      <Field label="Formato" required>
        <select name="format" required defaultValue={c?.format ?? 'round_robin'} className={inputClass}>
          {Object.entries(FORMAT_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <span className="mt-1 block text-xs text-muted">
          Mata-mata exige 2, 4, 8 ou 16 equipes.
          {isEdit && ' Trocar o formato exige regerar a tabela (apaga jogos e resultados).'}
        </span>
      </Field>

      <Field label="Local">
        <input
          name="location"
          maxLength={80}
          defaultValue={c?.location ?? ''}
          className={inputClass}
          placeholder="Quadra coberta, ginásio…"
        />
      </Field>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Data inicial">
          <input name="start_date" type="date" defaultValue={c?.start_date ?? ''} className={inputClass} />
        </Field>
        <Field label="Data final">
          <input name="end_date" type="date" defaultValue={c?.end_date ?? ''} className={inputClass} />
        </Field>
      </div>

      {props.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{props.error}</p>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Link href={props.cancelHref} className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-navy">
          Cancelar
        </Link>
        <button
          type="submit"
          className="rounded-full bg-orange px-6 py-2.5 font-semibold text-navy transition-colors hover:bg-orange-soft"
        >
          {isEdit ? 'Salvar alterações' : 'Criar campeonato'}
        </button>
      </div>
    </form>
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
