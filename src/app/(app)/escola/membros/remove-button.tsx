'use client';

type Props = { name: string };

export function RemoveMemberButton({ name }: Props) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        const ok = window.confirm(
          `Remover ${name} da escola?\n\nO usuário perde acesso ao painel, mas a conta dele continua existindo.`,
        );
        if (!ok) e.preventDefault();
      }}
      className="rounded-full px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
    >
      Remover
    </button>
  );
}
