'use client';

type Props = { name: string };

export function DeleteChampionshipButton({ name }: Props) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        const ok = window.confirm(
          `Excluir "${name}" definitivamente?\n\nIsso apaga equipes, atletas, jogos, resultados e artilharia. Não pode ser desfeito.`,
        );
        if (!ok) e.preventDefault();
      }}
      className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
    >
      Excluir campeonato
    </button>
  );
}
