import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AviseMe } from '@/components/AviseMe';
import { Contagem } from '@/components/Contagem';
import { Wordmark } from '@/components/Wordmark';
import { buscarPregaoPublico } from '@/lib/api';
import { dia, diaFixo, hora } from '@/lib/tempo';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await buscarPregaoPublico((await params).id);
  if (!p) return { title: 'Pregão não encontrado · Mascate B2B' };
  const titulo = `Pregão de ${p.categoria} · ${diaFixo(p.inicio)}, ${hora(p.inicio)}`;
  const itens = p.itens.slice(0, 6).map((i) => i.nome).join(', ');
  const descricao = `${p.itens.length} lotes de estoque ao vivo, para empresas com CNPJ. ${itens}${p.itens.length > 6 ? '…' : '.'}`;
  return {
    title: `${titulo} · Mascate B2B`,
    description: descricao,
    openGraph: { title: titulo, description: descricao, type: 'website', locale: 'pt_BR', siteName: 'Mascate B2B' },
  };
}

/**
 * Página pública do pregão: o link que vai nos grupos, anúncios e convites.
 * Mostra só a lista prévia (nome e subcategoria, em ordem alfabética). Preço e condições, só ao vivo.
 */
export default async function PregaoPublico({ params }: Props) {
  const p = await buscarPregaoPublico((await params).id);
  if (!p) notFound();

  const aoVivo = p.status === 'ao_vivo' || p.status === 'repescagem';
  const encerrado = p.status === 'encerrado';

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-2 border-preto bg-amarelo">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-4 md:px-8">
          <Wordmark />
          <nav className="flex items-center gap-5 text-[15px] font-bold">
            <Link href="/login" className="no-underline">Entrar</Link>
            <Link href="/cadastro" className="hidden rounded-[10px] bg-preto px-5 py-3 text-amarelo no-underline sm:inline">CADASTRAR EMPRESA</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1200px] flex-1 items-start gap-8 px-4 py-8 md:px-8 md:py-12 lg:grid-cols-[1.1fr_1fr]">
        <section className="flex flex-col gap-5 rounded-[20px] bg-preto p-6 text-white shadow-[10px_10px_0_#FF5A1F] md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-amarelo">
              {aoVivo ? (
                <><span className="rl-blink mr-2" aria-hidden="true">●</span>AO VIVO AGORA</>
              ) : encerrado ? 'PREGÃO ENCERRADO' : 'PREGÃO B2B COM HORA MARCADA'}
            </span>
            <span className="rounded-md bg-laranja px-2.5 py-1 text-xs font-extrabold text-preto">{p.categoria.toUpperCase()}</span>
          </div>
          <h1 className="text-[34px] leading-[1.02] text-white md:text-[46px]">Pregão de {p.categoria}</h1>
          <p className="text-xl">{dia(p.inicio)}, {hora(p.inicio)}</p>

          {aoVivo ? (
            <Link href={`/sala/${p.id}`} className="rounded-xl bg-amarelo py-4 text-center font-display text-2xl text-preto no-underline">ENTRAR NA SALA →</Link>
          ) : encerrado ? (
            <p className="text-[#CCC]">Este pregão já terminou. Deixe seu WhatsApp no Avise-me e chamamos você no próximo.</p>
          ) : (
            <div className="flex flex-col gap-1">
              <span className="text-sm font-extrabold text-amarelo">COMEÇA EM</span>
              <Contagem
                ate={p.inicio}
                className="font-display text-[52px] leading-none text-amarelo md:text-[68px]"
                aoZerar={<Link href={`/sala/${p.id}`} className="font-display text-3xl text-amarelo">COMEÇOU · ENTRAR NA SALA →</Link>}
              />
            </div>
          )}

          <div className="flex justify-between gap-2 text-sm">
            <span className="font-extrabold">{p.itens.length} lotes neste pregão</span>
            <span className="text-[#CCC]">preço e condições só ao vivo</span>
          </div>
          <ul className="flex flex-col gap-2">
            {p.itens.map((i) => (
              <li key={`${i.nome}-${i.subcategoria ?? ''}`} className="flex justify-between gap-3 rounded-lg bg-grafite px-3 py-2.5 text-[15px] font-bold">
                <span>{i.nome}</span>
                {i.subcategoria && <span className="shrink-0 text-xs text-amarelo">{i.subcategoria}</span>}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-6">
          {!encerrado && (
            <section className="flex flex-col gap-4 rounded-[18px] bg-amarelo p-6">
              <h2 className="text-2xl leading-tight">Para entrar na sala, cadastre a empresa</h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5">
                <li>Gratuito, só para empresas com CNPJ ativo</li>
                <li>Um lote por vez, com preço, quantidade, pagamento e frete</li>
                <li>Clicou em interesse, o vendedor te chama para fechar</li>
              </ul>
              <Link href="/cadastro" className="rounded-xl bg-preto py-4 text-center font-display text-amarelo no-underline shadow-[5px_5px_0_#FF5A1F]">CADASTRAR MINHA EMPRESA</Link>
              <p className="text-sm">Já tem cadastro? <Link href="/login" className="font-bold">Entrar</Link></p>
            </section>
          )}
          <AviseMe categorias={[{ id: p.categoriaId, nome: p.categoria }]} />
        </div>
      </main>
    </div>
  );
}
