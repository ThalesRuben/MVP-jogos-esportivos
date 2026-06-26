'use client';

import { useState } from 'react';

export function CopyJoinCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // fallback silencioso — em browsers que bloqueiam o clipboard, o
          // próprio <code> renderizado já permite copiar manualmente.
        }
      }}
      className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-navy transition-colors hover:bg-white"
    >
      {copied ? 'Copiado!' : 'Copiar'}
    </button>
  );
}
