'use client';

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full bg-orange px-5 py-2 text-sm font-semibold text-navy transition-colors hover:bg-orange-soft no-print"
    >
      Imprimir / Salvar PDF
    </button>
  );
}
