'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { formatarCentavos, type ConviteDto, type MeuInteresseDto, type PregaoResumoDto } from '@mascate/shared';
import { chamarApi } from '@/lib/cliente';
import { dia, hora } from '@/lib/tempo';
import { CarregandoTela } from '@/components/Carregando';

const fmtInt = new Intl.NumberFormat('pt-BR');
const situacao: Record<MeuInteresseDto['situacao'], { rotulo: string; cor: string }> = {
  vendedor_vai_entrar_em_contato: { rotulo: 'Vendedor vai te chamar', cor: 'bg-preto text-amarelo' },
  aguardando: { rotulo: 'Aguardando vendedor', cor: 'bg-amarelo text-preto' },
  nao_seguiu: { rotulo: 'Não seguiu', cor: 'bg-cinza-claro text-cinza' },
};

/** Comprador aprovado convida outro comprador; o cadastro de quem entrar fica ligado a ele. */
function CartaoConvite() {
  const [convite, setConvite] = useState<ConviteDto | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    chamarApi<{ convite: ConviteDto | null }>('/comprador/convite').then((r) => setConvite(r.convite)).catch(() => undefined);
  }, []);
  if (!convite) return null;

  const texto = `Estou usando o Mascate B2B: pregões ao vivo de lotes de estoque, com preço e condições na tela e contato direto com o vendedor. Cadastro gratuito para empresas com CNPJ: ${convite.link}`;
  async function copiar() {
    try {
      await navigator.clipboard.writeText(convite!.link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // Sem permissão de área de transferência: o link continua visível para copiar à mão.
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-[14px] border-[3px] border-preto p-5 shadow-[6px_6px_0_#FFD400]">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-extrabold text-laranja-escuro">CONVIDE OUTRO COMPRADOR</span>
        <p>Conhece lojista ou distribuidor que compraria nesses pregões? Mande seu link. Quanto mais compradores, mais lotes os vendedores trazem.</p>
      </div>
      <code className="break-all rounded-lg bg-cinza-claro px-3 py-2 text-sm">{convite.link}</code>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void copiar()} className="min-h-11 rounded-[10px] bg-preto px-4 text-sm font-bold text-amarelo">
          {copiado ? 'Link copiado!' : 'Copiar link'}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-[10px] border-2 border-preto bg-amarelo px-4 text-sm font-bold no-underline">
          Enviar pelo WhatsApp
        </a>
        {convite.indicados > 0 && (
          <span className="text-sm font-bold">{convite.indicados} {convite.indicados === 1 ? 'empresa entrou' : 'empresas entraram'} pelo seu link</span>
        )}
      </div>
    </section>
  );
}

export function MeusInteresses() {
  const [lista, setLista] = useState<MeuInteresseDto[] | null>(null);
  const [proximo, setProximo] = useState<PregaoResumoDto | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const router = useRouter();

  async function excluirConta() {
    setExcluindo(true);
    try {
      await chamarApi('/comprador/conta', { method: 'DELETE' });
      router.push('/');
      router.refresh();
    } catch {
      setExcluindo(false);
    }
  }

  useEffect(() => {
    chamarApi<MeuInteresseDto[]>('/comprador/interesses').then(setLista).catch(() => setLista([]));
    chamarApi<PregaoResumoDto[]>('/pregoes/proximos').then((l) => setProximo(l[0] ?? null)).catch(() => undefined);
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-4 py-8 md:px-8">
      <h1 className="text-[32px] md:text-[38px]">Meus interesses</h1>
      <p className="text-grafite">Quando o vendedor aceitar, ele entra em contato pelo WhatsApp ou e-mail do seu cadastro.</p>
      {!lista && <CarregandoTela />}
      {lista?.length === 0 && (
        <div className="rounded-[14px] border-[3px] border-preto p-6">
          <p className="font-bold">Você ainda não demonstrou interesse em nenhum lote.</p>
          <p className="text-cinza">Entre na sala durante um pregão e toque em &quot;Tenho interesse&quot;.</p>
        </div>
      )}
      {lista && lista.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-[14px] border-[3px] border-preto md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-preto text-xs font-extrabold tracking-[0.06em] text-white">
                  <th className="px-5 py-3">LOTE</th>
                  <th className="px-5 py-3">PREÇO</th>
                  <th className="px-5 py-3">SUA QUANTIDADE</th>
                  <th className="px-5 py-3">PREGÃO</th>
                  <th className="px-5 py-3">SITUAÇÃO</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((i) => (
                  <tr key={i.id} className="border-b border-cinza-claro last:border-0">
                    <td className="px-5 py-4 font-bold">{i.lote}<div className="text-xs font-bold text-laranja-escuro">{i.categoria}</div></td>
                    <td className="px-5 py-4">{formatarCentavos(i.precoUnitarioCentavos)} / {i.unidade}</td>
                    <td className="px-5 py-4">{i.quantidade ? fmtInt.format(i.quantidade) : 'Não informada'}</td>
                    <td className="px-5 py-4">{dia(i.pregaoInicio)}, {hora(i.pregaoInicio)}</td>
                    <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${situacao[i.situacao].cor}`}>{situacao[i.situacao].rotulo}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 md:hidden">
            {lista.map((i) => (
              <article key={i.id} className="flex flex-col gap-2 rounded-[14px] border-[3px] border-preto p-4">
                <span className={`self-start rounded-full px-3 py-1 text-xs font-extrabold ${situacao[i.situacao].cor}`}>{situacao[i.situacao].rotulo}</span>
                <span className="font-extrabold">{i.lote}</span>
                <span className="text-sm">{formatarCentavos(i.precoUnitarioCentavos)} / {i.unidade} · {i.quantidade ? fmtInt.format(i.quantidade) : 'quantidade não informada'}</span>
                <span className="text-xs text-cinza">{i.categoria} · {dia(i.pregaoInicio)}, {hora(i.pregaoInicio)}</span>
              </article>
            ))}
          </div>
        </>
      )}
      {proximo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amarelo px-5 py-4">
          <span className="font-bold">
            Próximo pregão: {dia(proximo.inicio).toLowerCase()} às {hora(proximo.inicio)}, {proximo.categoria}, {proximo.itens.length} lotes.
          </span>
          <Link href="/pregoes" className="rounded-[10px] bg-preto px-4 py-2.5 text-sm font-bold text-amarelo no-underline">Ver itens</Link>
        </div>
      )}
      <CartaoConvite />
      <section className="mt-6 flex flex-col gap-2 border-t border-cinza-claro pt-6 text-sm">
        {!confirmarExclusao ? (
          <button type="button" onClick={() => setConfirmarExclusao(true)} className="self-start text-cinza underline">
            Excluir minha conta e meus dados
          </button>
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border-2 border-laranja-escuro p-4">
            <p>
              Vamos apagar seu nome, e-mail e WhatsApp e encerrar seu acesso. Contatos que já foram passados a vendedores antes
              disso não têm como ser recolhidos. Essa ação não pode ser desfeita.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={excluindo} onClick={() => void excluirConta()} className="min-h-11 rounded-[10px] bg-laranja-escuro px-4 font-bold text-white disabled:opacity-50">
                {excluindo ? 'Excluindo…' : 'Excluir definitivamente'}
              </button>
              <button type="button" onClick={() => setConfirmarExclusao(false)} className="min-h-11 rounded-[10px] border-2 border-preto px-4 font-bold">
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
