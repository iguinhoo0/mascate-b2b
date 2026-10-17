'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  RESULTADOS_VENDA,
  ROTULO_RESULTADO,
  formatarCentavos,
  formatarCnpj,
  formatarTelefone,
  linkWhatsapp,
  perfilAnonimo,
  type ContagemInteressesDto,
  type InteresseAdminDto,
} from '@mascate/shared';
import { atualizarContagem } from '@/components/admin/MenuAdmin';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { dia, hora } from '@/lib/tempo';
import { CarregandoTela, Spinner } from '@/components/Carregando';

type Status = InteresseAdminDto['status'];
const fmtInt = new Intl.NumberFormat('pt-BR');
const botao = 'inline-flex min-h-11 items-center rounded-[10px] border-2 border-preto px-4 text-sm font-bold no-underline';

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-bold text-cinza">{rotulo}</div>
      <div className="break-words font-bold">{children}</div>
    </div>
  );
}

function tempoRelativo(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 60) return `HÁ ${min} MIN`;
  const h = Math.round(min / 60);
  return h < 24 ? `HÁ ${h}H` : `HÁ ${Math.round(h / 24)} DIA(S)`;
}

function msgVendedor(i: InteresseAdminDto) {
  const nome = i.vendedor.contatoNome?.split(' ')[0] ?? '';
  return [
    `Olá ${nome}! Tem comprador interessado no seu lote *${i.lote.nome}* (pregão de ${dia(i.pregao.inicio).toLowerCase()}, ${hora(i.pregao.inicio)}).`,
    `Perfil: ${perfilAnonimo(i.comprador)}`,
    i.quantidade ? `Quantidade: ${fmtInt.format(i.quantidade)}` : null,
    i.observacao ? `Observação: "${i.observacao}"` : null,
    `No teste o lead é gratuito (pela tabela seria ${formatarCentavos(i.precoLeadCentavos)}).`,
    'Quer que eu passe o contato do comprador?',
  ].filter(Boolean).join('\n');
}

function msgContato(i: InteresseAdminDto) {
  const c = i.comprador;
  return [
    `Contato do comprador do lote *${i.lote.nome}*:`,
    `${c.razaoSocial} · CNPJ ${formatarCnpj(c.cnpj)}`,
    `Responsável: ${c.responsavel}`,
    c.whatsapp ? `WhatsApp: ${formatarTelefone(c.whatsapp)}` : null,
    `E-mail: ${c.email}`,
    i.quantidade ? `Quantidade: ${fmtInt.format(i.quantidade)}` : null,
    i.observacao ? `Observação: "${i.observacao}"` : null,
    'Depois me conta se fechou negócio!',
  ].filter(Boolean).join('\n');
}

function msgComprador(i: InteresseAdminDto) {
  const nome = i.comprador.responsavel.split(' ')[0];
  return i.status === 'aceito'
    ? `Olá ${nome}! O vendedor do lote *${i.lote.nome}* aceitou o seu interesse e vai entrar em contato pelo seu WhatsApp ou e-mail.`
    : `Olá ${nome}! O vendedor do lote *${i.lote.nome}* não seguiu com esse lote desta vez. Fique de olho nos próximos pregões.`;
}

function Card({ i, onAtualizar }: { i: InteresseAdminDto; onAtualizar: (id: string, d: Record<string, unknown>) => Promise<void> }) {
  // Qual botão está salvando: mostra o spinner nele e trava os outros do card.
  const [ocupado, setOcupado] = useState<string | null>(null);
  async function acao(chave: string, dados: Record<string, unknown>) {
    if (ocupado) return;
    setOcupado(chave);
    try {
      await onAtualizar(i.id, dados);
    } finally {
      setOcupado(null);
    }
  }
  const rotulo = (chave: string, texto: string) =>
    ocupado === chave ? (
      <span className="inline-flex items-center gap-2"><Spinner tamanho={16} />{texto}</span>
    ) : (
      texto
    );
  const c = i.comprador;
  const v = i.vendedor;
  const atrasado = i.status === 'aguardando' && new Date(i.prazo).getTime() < Date.now();
  return (
    <article className={`overflow-hidden rounded-[14px] border-[3px] ${i.status === 'aceito' ? 'border-laranja' : 'border-preto'} ${i.status === 'aguardando' ? 'shadow-[6px_6px_0_#FFD400]' : ''}`}>
      <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 ${i.status === 'aceito' ? 'bg-laranja text-preto' : 'bg-preto text-white'}`}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className={`text-xs font-extrabold ${i.status === 'aceito' ? '' : 'text-amarelo'}`}>
            {tempoRelativo(i.criadoEm)} · PREGÃO DE {dia(i.pregao.inicio).toUpperCase()}, {hora(i.pregao.inicio)}
            {i.fase === 'repescagem' ? ' · REPESCAGEM' : ''}
          </span>
          <span className="text-lg font-extrabold">
            {i.lote.nome} · {i.quantidade ? `quer ${fmtInt.format(i.quantidade)}` : 'sem quantidade informada'}
          </span>
        </div>
        <span className={`text-[13px] ${i.status === 'aceito' ? '' : 'text-[#CCC]'}`}>
          Lead {formatarCentavos(i.precoLeadCentavos)} (gratuito no teste)
          {i.status === 'aguardando' && (
            <span className={atrasado ? ' font-extrabold text-laranja' : ''}> · {atrasado ? 'prazo vencido' : `responder até ${dia(i.prazo).toLowerCase()}, ${hora(i.prazo)}`}</span>
          )}
        </span>
      </div>

      <div className="grid gap-4 px-5 py-4 md:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-[10px] bg-creme px-4 py-3.5 text-sm">
          <span className="text-xs font-extrabold tracking-[0.04em]">{i.status === 'aceito' ? 'VENDEDOR · PARA QUEM ENVIAR' : 'VENDEDOR · QUEM VOCÊ AVISA'}</span>
          <Dado rotulo="Empresa">{v.nomeFantasia ?? v.razaoSocial} · {formatarCnpj(v.cnpj)}</Dado>
          <Dado rotulo="Contato">{v.contatoNome ?? '—'}</Dado>
          <Dado rotulo="WhatsApp">{v.whatsapp ? formatarTelefone(v.whatsapp) : '—'}</Dado>
        </section>
        <section className="flex flex-col gap-2 rounded-[10px] bg-[#F2F2F2] px-4 py-3.5 text-sm">
          <span className="text-xs font-extrabold tracking-[0.04em]">{i.status === 'aceito' ? 'COMPRADOR · DADOS QUE VÃO PARA O VENDEDOR' : 'COMPRADOR · SÓ PARA VOCÊ'}</span>
          <Dado rotulo="Empresa">{c.razaoSocial} · {formatarCnpj(c.cnpj)}</Dado>
          <Dado rotulo="Responsável">{c.responsavel}</Dado>
          <Dado rotulo="WhatsApp · e-mail">{c.whatsapp ? formatarTelefone(c.whatsapp) : '—'} · {c.email}</Dado>
          {i.observacao && <Dado rotulo="Observação">“{i.observacao}”</Dado>}
        </section>
      </div>

      <div className="flex flex-col gap-3 px-5 pb-4">
        {i.status === 'aguardando' && (
          <div className="rounded-[10px] border-2 border-dashed border-preto px-3.5 py-3 text-sm">
            <span className="font-extrabold">O vendedor vê antes de aceitar:</span> {perfilAnonimo(c)}
            {i.quantidade ? ` · quer ${fmtInt.format(i.quantidade)}` : ''}
          </div>
        )}
        <div className="flex flex-wrap items-end gap-2">
          {i.status === 'aguardando' && v.whatsapp && (
            <a href={linkWhatsapp(v.whatsapp, msgVendedor(i))} target="_blank" rel="noreferrer" onClick={() => void acao('avisado', { vendedorAvisado: true })} className={`${botao} bg-laranja text-preto`}>
              {i.vendedorAvisadoEm ? 'Avisar de novo no WhatsApp' : 'Avisar vendedor no WhatsApp'}
            </a>
          )}
          {i.status === 'aguardando' && (
            <>
              <button type="button" disabled={!!ocupado} aria-busy={ocupado === 'aceito'} onClick={() => void acao('aceito', { status: 'aceito' })} className={`${botao} bg-white disabled:opacity-60`}>{rotulo('aceito', 'Aceito')}</button>
              <button type="button" disabled={!!ocupado} aria-busy={ocupado === 'recusado'} onClick={() => void acao('recusado', { status: 'recusado' })} className={`${botao} bg-white disabled:opacity-60`}>{rotulo('recusado', 'Recusado')}</button>
            </>
          )}
          {i.status === 'aceito' && v.whatsapp && (
            <a href={linkWhatsapp(v.whatsapp, msgContato(i))} target="_blank" rel="noreferrer" onClick={() => void acao('contato', { contatoEnviado: true })} className={`${botao} bg-preto text-amarelo`}>
              {i.contatoEnviadoEm ? 'Contato enviado ✓ · enviar de novo' : 'Enviar contato do comprador ao vendedor'}
            </a>
          )}
          {i.status !== 'aguardando' && c.whatsapp && (
            <a href={linkWhatsapp(c.whatsapp, msgComprador(i))} target="_blank" rel="noreferrer" className={`${botao} bg-white`}>
              Avisar comprador
            </a>
          )}
          {i.status === 'aceito' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`res-${i.id}`} className="text-[13px] font-bold">Resultado da venda</label>
              <select id={`res-${i.id}`} value={i.resultadoVenda} disabled={!!ocupado} onChange={(e) => void acao('resultado', { resultadoVenda: e.target.value })} className="h-11 min-w-[200px] rounded-[10px] border-2 border-preto bg-white px-3">
                {RESULTADOS_VENDA.map((r) => <option key={r} value={r}>{ROTULO_RESULTADO[r]}</option>)}
              </select>
            </div>
          )}
          {i.status !== 'aguardando' && (
            <button type="button" disabled={!!ocupado} aria-busy={ocupado === 'voltar'} onClick={() => void acao('voltar', { status: 'aguardando' })} className={`${botao} border-transparent bg-white underline disabled:opacity-60`}>
              {rotulo('voltar', 'Voltar para aguardando')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function InteressesAdmin() {
  const [aba, setAba] = useState<Status>('aguardando');
  const [lista, setLista] = useState<InteresseAdminDto[] | null>(null);
  const [contagem, setContagem] = useState<ContagemInteressesDto | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async (s: Status) => {
    try {
      const [l, c] = await Promise.all([
        chamarApi<InteresseAdminDto[]>(`/admin/interesses?status=${s}`),
        chamarApi<ContagemInteressesDto>('/admin/interesses/contagem'),
      ]);
      setLista(l);
      setContagem(c);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar.');
    }
  }, []);

  useEffect(() => {
    setLista(null);
    void carregar(aba);
  }, [aba, carregar]);

  async function atualizar(id: string, dados: Record<string, unknown>) {
    try {
      await chamarApi(`/admin/interesses/${id}`, { method: 'PATCH', body: dados });
      await carregar(aba);
      if ('status' in dados) atualizarContagem();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao salvar.');
    }
  }

  const abas: { s: Status; rotulo: string }[] = [
    { s: 'aguardando', rotulo: 'Aguardando' },
    { s: 'aceito', rotulo: 'Aceitos' },
    { s: 'recusado', rotulo: 'Recusados' },
  ];

  return (
    <>
      <h1 className="text-[34px]">Interesses</h1>
      <div role="tablist" aria-label="Situação" className="flex flex-wrap gap-2">
        {abas.map((a) => (
          <button key={a.s} type="button" role="tab" aria-selected={aba === a.s} onClick={() => setAba(a.s)} className={`min-h-10 rounded-full px-4 text-sm font-bold ${aba === a.s ? 'bg-preto text-amarelo' : 'border-2 border-preto bg-white'}`}>
            {a.rotulo} ({contagem?.[a.s] ?? '…'})
          </button>
        ))}
      </div>
      {erro && <AvisoErro>{erro}</AvisoErro>}
      {!lista && !erro && <CarregandoTela />}
      {lista?.length === 0 && <p className="text-cinza">Nada por aqui.</p>}
      <div className="flex flex-col gap-5">
        {lista?.map((i) => <Card key={i.id} i={i} onAtualizar={atualizar} />)}
      </div>
    </>
  );
}
