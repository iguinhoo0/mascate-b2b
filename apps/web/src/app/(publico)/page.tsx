import Image from 'next/image';
import Link from 'next/link';
import { AcoesCabecalho } from '@/components/AcoesCabecalho';
import { Contagem } from '@/components/Contagem';
import { Wordmark } from '@/components/Wordmark';
import { WHATSAPP_MASCATE, buscarCategorias, buscarProximosPregoes } from '@/lib/api';
import { dia, hora } from '@/lib/tempo';

const passos = [
  ['Cadastre sua empresa', 'Informe o CNPJ e escolha o que você compra. A gente confere e libera seu acesso.'],
  ['Veja o que vai passar', 'Antes de cada pregão você vê a lista de itens. Preço e condições só aparecem ao vivo.'],
  ['Entre na sala', 'Um lote por vez, cronômetro correndo, para todos os compradores ao mesmo tempo.'],
  ['Clique em interesse', 'O vendedor recebe seu interesse e te chama para fechar direto com você.'],
];
const beneficios = [
  ['Anunciar é grátis', 'Você só fala com quem já viu seu preço e condições e levantou a mão.'],
  ['Você fica anônimo', 'O comprador não vê o nome da sua empresa até você aceitar o contato.'],
  ['Compradores verificados', 'Só empresas com CNPJ ativo e conferido participam dos pregões.'],
  ['Sem trabalho para você', 'A gente cadastra seus lotes a partir da lista que você mandar.'],
];
const duvidas = [
  ['É um leilão?', 'Não. Ninguém dá lance e o preço não muda. Você demonstra interesse e negocia direto com o vendedor.'],
  ['Quanto custa para o comprador?', 'Nada. Participar dos pregões é gratuito.'],
  ['Preciso ter CNPJ?', 'Sim. O Mascate é só para negócios entre empresas, e o CNPJ precisa estar ativo.'],
  ['Por que não vejo o nome do vendedor?', 'Para proteger quem vende. Quando o vendedor aceita seu interesse, ele entra em contato e se apresenta.'],
  ['Como ficam frete e pagamento?', 'As condições aparecem no card do lote. O fechamento é feito direto entre você e o vendedor.'],
  ['Perdi o lote no palco. E agora?', 'Lotes sem interesse voltam na repescagem, no fim do mesmo pregão, por menos tempo.'],
];

/** Embaralha e corta: usado pros 5 itens aleatórios do carrossel da home. */
function amostra<T>(lista: T[], n: number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, n);
}

const linkVendedor = WHATSAPP_MASCATE
  ? `https://wa.me/${WHATSAPP_MASCATE}?text=${encodeURIComponent('Olá! Tenho estoque e quero colocar lotes no próximo pregão do Mascate B2B.')}`
  : '#vendedores';

export default async function Home() {
  const [pregoes, categorias] = await Promise.all([buscarProximosPregoes(), buscarCategorias()]);
  const aoVivo = pregoes.find((p) => p.status === 'ao_vivo' || p.status === 'repescagem');
  const proximo = pregoes.find((p) => p.status === 'publicado');
  const destaque = aoVivo ?? proximo;
  const depois = pregoes.find((p) => p !== destaque && p.status === 'publicado');
  const itensCarrossel = destaque ? amostra(destaque.itens, 5) : [];
  const faixa = destaque?.itens.length ? destaque.itens.map((i) => i.nome.toUpperCase()) : categorias.map((c) => c.nome.toUpperCase());

  return (
    <div className="overflow-x-hidden">
      {/* Barra ao vivo */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-preto px-4 py-2 text-center text-[13px] font-extrabold text-amarelo md:text-sm">
        {aoVivo ? (
          <>
            <span><span className="rl-blink mr-2" aria-hidden="true">●</span>PREGÃO DE {aoVivo.categoria.toUpperCase()} ROLANDO AGORA</span>
            <Link href={`/sala/${aoVivo.id}`} className="text-white underline">Entrar na sala →</Link>
          </>
        ) : proximo ? (
          <span><span className="rl-blink mr-2" aria-hidden="true">●</span>PRÓXIMO PREGÃO: {dia(proximo.inicio).toUpperCase()}, {hora(proximo.inicio)} · {proximo.categoria.toUpperCase()}</span>
        ) : (
          <span><span className="rl-blink mr-2" aria-hidden="true">●</span>PREGÕES B2B DE ESTOQUE, AO VIVO</span>
        )}
      </div>

      <header className="border-b-2 border-preto bg-amarelo">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-4 md:px-8">
          <Wordmark />
          <nav aria-label="Principal" className="flex items-center gap-5 text-[15px] font-bold">
            <a href="#como" className="hidden no-underline lg:inline">Como funciona</a>
            <a href="#vendedores" className="hidden no-underline lg:inline">Para vendedores</a>
            <a href="#duvidas" className="hidden no-underline lg:inline">Dúvidas</a>
            <AcoesCabecalho />
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section id="topo" className="bg-amarelo">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-12 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:py-16">
          <div className="flex flex-col gap-6">
            <span className="-rotate-2 self-start rounded-md bg-laranja px-3.5 py-1.5 text-[13px] font-extrabold">PREGÕES B2B DE ESTOQUE, COM HORA MARCADA</span>
            <h1 className="text-[44px] leading-[0.98] md:text-[64px]">Lotes de estoque ao vivo com os melhores preços de mercado.</h1>
            <p className="max-w-xl text-lg leading-relaxed">
              Indústrias e distribuidores colocam estoque em pregões rápidos. Você vê preço, quantidade, condições e frete. Clicou em interesse, o vendedor te chama.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/cadastro" className="rounded-xl bg-preto px-7 py-4 font-display text-amarelo no-underline shadow-[5px_5px_0_#FF5A1F]">QUERO PARTICIPAR</Link>
              <a href="#vendedores" className="rounded-xl border-[3px] border-preto bg-white px-7 py-4 font-display text-preto no-underline">TENHO ESTOQUE</a>
            </div>
            <p className="text-sm font-bold">Só para empresas com CNPJ · Cadastro gratuito</p>
          </div>

          <div className="flex flex-col gap-4 rounded-[20px] bg-preto p-6 text-white shadow-[10px_10px_0_#FF5A1F]">
            {destaque ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-amarelo">{aoVivo ? 'AO VIVO AGORA' : 'PRÓXIMO PREGÃO'}</span>
                  <span className="rounded-md bg-laranja px-2.5 py-1 text-xs font-extrabold text-preto">{destaque.categoria.toUpperCase()}</span>
                </div>
                {aoVivo ? (
                  <Link href={`/sala/${aoVivo.id}`} className="font-display text-3xl text-amarelo no-underline">ENTRAR NA SALA →</Link>
                ) : (
                  <>
                    <div className="text-xl">{dia(destaque.inicio).toUpperCase()}, {hora(destaque.inicio)} · COMEÇA EM</div>
                    <Contagem ate={destaque.inicio} className="font-display text-[56px] leading-none text-amarelo md:text-[72px]" />
                  </>
                )}
                <div className="flex justify-between gap-2 text-sm">
                  <span className="font-extrabold">{destaque.itens.length} lotes neste pregão</span>
                  <span className="text-[#CCC]">ordem revelada ao vivo</span>
                </div>
                <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
                  {itensCarrossel.map((i) => (
                    <div key={i.nome} className="flex w-28 shrink-0 snap-start flex-col gap-1.5 rounded-xl bg-white p-2 text-preto">
                      <div className="aspect-square w-full overflow-hidden rounded-lg bg-cinza-claro">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {i.foto && <img src={i.foto} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <span className="truncate text-xs font-extrabold">{i.nome}</span>
                      {i.subcategoria && <span className="truncate text-[10px] font-bold text-laranja-escuro">{i.subcategoria}</span>}
                    </div>
                  ))}
                </div>
                <Link href="/pregoes" className="rounded-xl bg-amarelo py-3.5 text-center font-extrabold text-preto no-underline">VER OS {destaque.itens.length} ITENS</Link>
                {depois && <p className="text-center text-sm text-[#CCC]">Depois: {dia(depois.inicio).toLowerCase()}, {hora(depois.inicio)} · pregão de {depois.categoria}</p>}
              </>
            ) : (
              <>
                <span className="text-sm font-extrabold text-amarelo">PRÓXIMO PREGÃO</span>
                <p className="font-display text-3xl">EM BREVE</p>
                <p className="text-[#CCC]">Cadastre sua empresa e avisamos pelo WhatsApp quando o próximo pregão da sua categoria for marcado.</p>
                <Link href="/cadastro" className="rounded-xl bg-amarelo py-3.5 text-center font-extrabold text-preto no-underline">CADASTRAR EMPRESA</Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Faixa */}
      <div className="rl-stripes h-3.5" aria-hidden="true" />
      <div className="overflow-hidden bg-laranja py-3" aria-label="Lotes do pregão">
        <div className="rl-band flex w-max gap-10 whitespace-nowrap font-display text-xl">
          {[...faixa, ...faixa].map((t, i) => (
            <span key={i} className="flex gap-10"><span>AO VIVO</span><span>★ {t}</span></span>
          ))}
        </div>
      </div>
      <div className="rl-stripes h-3.5" aria-hidden="true" />

      {/* Como funciona */}
      <section id="como" className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-16 md:px-8">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-extrabold text-laranja-escuro">COMO FUNCIONA</span>
          <h2 className="text-[34px] leading-tight md:text-[44px]">Do cadastro ao contato do vendedor em 4 passos</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {passos.map(([t, d], i) => (
            <div key={t} className="flex flex-col gap-2 rounded-[14px] border-[3px] border-preto p-6 shadow-[6px_6px_0_#FFD400]">
              <span className="font-display text-4xl text-laranja">{i + 1}</span>
              <h3 className="text-lg font-extrabold">{t}</h3>
              <p className="leading-relaxed text-grafite">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* A sala */}
      <section id="sala" className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 pb-16 md:px-8 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <span className="text-sm font-extrabold text-laranja-escuro">A SALA DO PREGÃO</span>
          <h2 className="text-[38px] md:text-[44px]">Piscou, passou.</h2>
          <p className="text-lg leading-relaxed text-grafite">Tudo o que você precisa para decidir está no card do lote. Quando o cronômetro zera, ele sai do palco.</p>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[17px]">
            <li>Preço, quantidade do lote e pedido mínimo</li>
            <li>Especificações do produto e validade, quando houver</li>
            <li>Forma de pagamento, frete e cidade de origem</li>
            <li>Lotes sem interesse voltam numa repescagem relâmpago no fim</li>
          </ul>
        </div>
        <div className="overflow-hidden rounded-[18px] border-[3px] border-preto shadow-[10px_10px_0_#111]" aria-hidden="true">
          <div className="flex items-center justify-between bg-preto px-5 py-4 text-white">
            <span className="flex items-center gap-2 text-sm font-extrabold"><span className="rl-blink text-laranja">●</span> AO VIVO · LOTE 4 DE 18</span>
            <span className="font-display text-3xl text-amarelo">03:42</span>
          </div>
          <div className="flex flex-col gap-4 p-5">
            <div className="flex gap-4">
              <div className="flex h-32 w-36 shrink-0 items-center justify-center rounded-xl bg-cinza-claro">
                <Image src="/simbolo.png" alt="" width={56} height={40} className="opacity-30" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-extrabold text-cinza">ALIMENTOS · BOMBONIERE</span>
                <span className="text-xl font-extrabold">Chocolate ao leite 90g</span>
                <span className="self-start bg-amarelo px-2 font-display text-3xl">R$ 2,89</span>
                <span className="text-sm">por unidade · 2.000 caixas · mínimo 50</span>
              </div>
            </div>
            <div className="rounded-xl border-[3px] border-preto bg-laranja py-3 text-center font-display">TENHO INTERESSE</div>
          </div>
        </div>
      </section>

      {/* Para vendedores */}
      <section id="vendedores" className="bg-laranja">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-16 md:px-8 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <span className="text-sm font-extrabold">PARA VENDEDORES</span>
            <h2 className="text-[38px] leading-[1.02] md:text-[50px]">Seu estoque, na frente do comprador certo.</h2>
            <p className="text-lg leading-relaxed">Tem lote parado, fim de linha ou validade chegando? Mande a lista pelo WhatsApp que a gente coloca no próximo pregão.</p>
            <a href={linkVendedor} target={WHATSAPP_MASCATE ? '_blank' : undefined} rel="noreferrer" className="self-start rounded-xl bg-preto px-7 py-4 font-display text-amarelo no-underline">CHAMAR NO WHATSAPP</a>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {beneficios.map(([t, d]) => (
              <div key={t} className="flex flex-col gap-2 rounded-[14px] border-[3px] border-preto bg-white p-6 shadow-[6px_6px_0_#111]">
                <h3 className="text-lg font-extrabold">{t}</h3>
                <p className="leading-relaxed text-grafite">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categorias */}
      {categorias.length > 0 && (
        <section className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-16 md:px-8">
          <h2 className="text-[30px] md:text-[38px]">Um pregão por categoria</h2>
          <p className="text-grafite">Cada pregão é de uma categoria. Você escolhe as que quer acompanhar.</p>
          <div className="flex flex-wrap gap-2.5">
            {categorias.map((c) => (
              <span key={c.id} className={`rounded-[10px] border-2 border-preto px-4 py-2.5 font-bold ${c.ativa ? 'bg-amarelo' : 'bg-white'}`}>{c.nome}</span>
            ))}
          </div>
        </section>
      )}

      {/* Dúvidas */}
      <section id="duvidas" className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-16 md:px-8">
        <h2 className="text-[34px] md:text-[44px]">Dúvidas frequentes</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {duvidas.map(([q, r]) => (
            <div key={q} className="flex flex-col gap-2 rounded-[14px] border-[3px] border-preto p-6">
              <h3 className="text-lg font-extrabold">{q}</h3>
              <p className="leading-relaxed text-grafite">{r}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA final */}
      <section className="px-4 pb-16 md:px-8">
        <div className="mx-auto flex max-w-[1296px] flex-wrap items-center justify-between gap-6 rounded-[20px] bg-preto px-6 py-10 text-white md:px-12">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-extrabold text-amarelo">{proximo ? 'O PRÓXIMO PREGÃO COMEÇA EM' : 'PREGÕES B2B AO VIVO'}</span>
            {proximo ? (
              <Contagem ate={proximo.inicio} className="font-display text-[52px] leading-none md:text-[64px]" />
            ) : (
              <span className="font-display text-4xl">ESTOQUE COM HORA MARCADA</span>
            )}
            <span className="text-[#CCC]">Cadastre sua empresa agora para entrar na sala.</span>
          </div>
          <Link href="/cadastro" className="rounded-xl bg-amarelo px-7 py-4 font-display text-preto no-underline">CADASTRAR MINHA EMPRESA</Link>
        </div>
      </section>

      <footer className="border-t-2 border-preto">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm md:px-8">
          <span className="flex items-center gap-3 font-bold">
            <Image src="/simbolo.png" alt="Mascate" width={44} height={20} className="h-5 w-auto" />
            Mascate B2B · Seu estoque, na frente do comprador certo.
          </span>
          <nav aria-label="Rodapé" className="flex gap-5 font-bold">
            <Link href="/termos">Termos de uso</Link>
            <Link href="/privacidade">Privacidade</Link>
            {WHATSAPP_MASCATE && <a href={linkVendedor} target="_blank" rel="noreferrer">WhatsApp</a>}
          </nav>
        </div>
      </footer>
    </div>
  );
}
