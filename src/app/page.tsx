import Link from "next/link";

const features = [
  { title: "Organize competições", body: "Crie campeonatos de futsal, vôlei, basquete ou handebol em menos de 5 minutos." },
  { title: "Gerencie jogos",       body: "Gere automaticamente tabelas em formato pontos corridos, grupos ou mata-mata." },
  { title: "Acompanhe resultados", body: "Classificação e artilharia atualizadas em tempo real a cada placar lançado." },
  { title: "Desenvolva atletas",   body: "Cadastro de atletas com camisa, data de nascimento e ranking de gols por aluno." },
  { title: "Transparência",        body: "Portal público com URL compartilhável — toda a comunidade escolar acompanha junto." },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-orange font-black text-navy">M</span>
            <div className="leading-tight">
              <p className="font-black tracking-wide">MVP</p>
              <p className="text-xs text-white/70">Jogos Escolares Pro</p>
            </div>
          </div>
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/login" className="rounded-full px-4 py-2 hover:bg-white/10">Entrar</Link>
            <Link
              href="/signup"
              className="rounded-full bg-orange px-4 py-2 font-semibold text-navy transition-colors hover:bg-orange-soft"
            >
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-2 md:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-orange">Match · Victory · Performance</p>
            <h1 className="mt-4 text-4xl font-black leading-tight text-navy md:text-5xl">
              A gestão inteligente do esporte escolar.
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted">
              Pare de depender de planilhas e grupos de WhatsApp. Crie um campeonato, cadastre as equipes,
              gere a tabela automaticamente e compartilhe a classificação ao vivo com toda a escola.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="rounded-full bg-orange px-6 py-3 font-semibold text-navy shadow-lg shadow-orange/20 transition-colors hover:bg-orange-soft"
              >
                Começar agora
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-navy/20 px-6 py-3 font-medium text-navy transition-colors hover:bg-navy/5"
              >
                Já tenho conta
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-navy/10 bg-card p-8 shadow-xl shadow-navy/5">
            <p className="text-sm text-muted">Próximos jogos · 7º A vs 7º B</p>
            <div className="mt-4 grid grid-cols-3 items-center gap-4 text-center">
              <div>
                <p className="font-semibold text-navy">7º A</p>
                <p className="text-3xl font-black text-orange">3</p>
              </div>
              <p className="text-sm font-medium text-muted">FINAL</p>
              <div>
                <p className="font-semibold text-navy">7º B</p>
                <p className="text-3xl font-black text-navy">2</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-4 gap-2 text-center text-xs font-semibold text-muted">
              <span>EQUIPE</span><span>PJ</span><span>SG</span><span>PTS</span>
            </div>
            <ul className="mt-1 divide-y divide-navy/5">
              {[
                ["7º A", 3, 5, 9],
                ["6º A", 3, 2, 6],
                ["7º B", 3, 0, 3],
                ["6º B", 3, -7, 0],
              ].map(([team, pj, sg, pts]) => (
                <li key={team as string} className="grid grid-cols-4 py-2 text-sm">
                  <span className="font-medium text-navy">{team}</span>
                  <span className="text-center text-muted">{pj}</span>
                  <span className="text-center text-muted">{sg}</span>
                  <span className="text-center font-bold text-orange">{pts}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-navy py-20 text-white">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-center text-3xl font-black">Tudo que um professor precisa, em um só lugar</h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {features.map((f) => (
                <div key={f.title} className="rounded-xl bg-white/5 p-5 ring-1 ring-white/10">
                  <p className="text-sm font-bold uppercase tracking-wide text-orange">{f.title}</p>
                  <p className="mt-2 text-sm text-white/80">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-navy/10 py-6 text-center text-sm text-muted">
        MVP — Match, Victory &amp; Performance.
      </footer>
    </div>
  );
}
