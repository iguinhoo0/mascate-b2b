import Link from 'next/link';
import { Wordmark } from '@/components/Wordmark';
import { buscarProximosPregoes, formatarInicio } from '@/lib/api';

// Versão inicial da landing. O layout completo está em docs/mockups/LandingDesktop.html.
export default async function Home() {
  const pregoes = await buscarProximosPregoes();
  const proximo = pregoes[0];

  return (
    <>
      <div className="bg-preto px-4 py-2 text-center text-sm font-bold text-amarelo">
        {proximo ? `PRÓXIMO PREGÃO: ${formatarInicio(proximo.inicio).toUpperCase()}` : 'PREGÕES B2B AO VIVO'}
      </div>
      <header className="border-b-2 border-preto bg-amarelo px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Wordmark />
          <nav className="flex gap-3 text-sm font-bold">
            <Link href="/login" className="px-3 py-2">
              Entrar
            </Link>
            <Link href="/cadastro" className="rounded-lg bg-preto px-4 py-2 text-amarelo">
              Cadastrar empresa
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2">
        <section className="flex flex-col gap-6">
          <h1 className="text-4xl leading-tight md:text-5xl">
            Lotes de estoque ao vivo com os melhores preços de mercado.
          </h1>
          <p className="text-lg text-grafite">
            Um pregão por categoria. Cada lote fica poucos minutos no palco: se interessar, você avisa e o vendedor
            entra em contato.
          </p>
          <div>
            <Link
              href="/cadastro"
              className="inline-block rounded-xl border-2 border-preto bg-laranja px-6 py-4 font-display text-preto shadow-[6px_6px_0_#111]"
            >
              QUERO PARTICIPAR
            </Link>
          </div>
        </section>

        <section className="rounded-2xl bg-preto p-6 text-white">
          <h2 className="text-xl text-amarelo">Próximo pregão</h2>
          {proximo ? (
            <>
              <p className="mt-2 font-bold">
                {proximo.categoria} · {formatarInicio(proximo.inicio)}
              </p>
              <ul className="mt-4 flex flex-col gap-2">
                {proximo.itens.map((item) => (
                  <li key={item.nome} className="flex justify-between gap-4 border-b border-grafite pb-2 text-sm">
                    <span>{item.nome}</span>
                    <span className="text-cinza-claro/70">{item.subcategoria}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-cinza-claro">Nenhum pregão publicado ainda. Cadastre-se para ser avisado.</p>
          )}
        </section>
      </main>
    </>
  );
}
