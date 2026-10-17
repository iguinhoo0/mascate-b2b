'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  ROTULO_CONSERVACAO,
  ROTULO_FRETE,
  descreverMinimo,
  formatarCentavos,
  type SalaEstadoDto,
} from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { API_URL } from '@/lib/api';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { contagem, dia, hora } from '@/lib/tempo';
import { CarregandoTela } from '@/components/Carregando';

const fmtInt = new Intl.NumberFormat('pt-BR');
const mesAno = (v: string) => {
  const [a, m] = v.split('-');
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${nomes[Number(m) - 1]}/${a}`;
};

/** Sala do pregão: lote no palco, cronômetro e "Tenho interesse". */
export function Sala({ pregaoId }: { pregaoId: string }) {
  const [estado, setEstado] = useState<SalaEstadoDto | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [desvio, setDesvio] = useState(0); // relógio do servidor - relógio local
  const [agora, setAgora] = useState(() => Date.now());
  const [foto, setFoto] = useState(0);
  const [quantidade, setQuantidade] = useState('');
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [registrado, setRegistrado] = useState(false);
  const [formAberto, setFormAberto] = useState(false);
  const slotAtual = useRef<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const antes = Date.now();
      const e = await chamarApi<SalaEstadoDto>(`/pregoes/${pregaoId}/sala`);
      const ida = (Date.now() - antes) / 2;
      setDesvio(new Date(e.agoraServidor).getTime() + ida - Date.now());
      if (e.slotId !== slotAtual.current) {
        // Lote novo no palco: limpa o formulário.
        slotAtual.current = e.slotId;
        setFoto(0);
        setQuantidade('');
        setObservacao('');
        setErro(null);
        setRegistrado(false);
        setFormAberto(false);
      }
      setEstado(e);
      setErroCarga(null);
    } catch (e) {
      setErroCarga(e instanceof ErroApi ? e.message : 'Não foi possível carregar a sala.');
    }
  }, [pregaoId]);

  // Tempo real: o socket só avisa; o estado vem da API. Polling de 15 s como reserva.
  useEffect(() => {
    void carregar();
    chamarApi(`/pregoes/${pregaoId}/presenca`, { method: 'POST' }).catch(() => undefined);
    const socket = io(`${API_URL}/pregao`, { transports: ['websocket', 'polling'], withCredentials: true });
    socket.on('connect', () => {
      socket.emit('entrar', pregaoId);
      void carregar();
    });
    socket.on('slot:changed', () => void carregar());
    socket.on('phase:changed', () => void carregar());
    const poll = setInterval(() => void carregar(), 15_000);
    const relogio = setInterval(() => setAgora(Date.now()), 250);
    return () => {
      socket.close();
      clearInterval(poll);
      clearInterval(relogio);
    };
  }, [pregaoId, carregar]);

  const agoraServidor = agora + desvio;
  const restanteMs = estado?.slotFim ? new Date(estado.slotFim).getTime() - agoraServidor : 0;
  const duracaoMs = estado?.slotFim && estado.slotInicio ? new Date(estado.slotFim).getTime() - new Date(estado.slotInicio).getTime() : 1;
  const ateInicio = estado ? new Date(estado.inicio).getTime() - agoraServidor : 0;

  // Se o cronômetro zerou e o aviso do socket não chegou, busca de novo.
  useEffect(() => {
    if (!estado) return;
    const alvo = estado.slotFim ? restanteMs : estado.status === 'publicado' ? ateInicio : 1;
    if (alvo <= -800) {
      const t = setTimeout(() => void carregar(), 400);
      return () => clearTimeout(t);
    }
  }, [estado, restanteMs <= -800, ateInicio <= -800]); // eslint-disable-line react-hooks/exhaustive-deps

  async function registrar(ev?: React.FormEvent) {
    ev?.preventDefault();
    if (!estado?.slotId) return;
    setEnviando(true);
    setErro(null);
    const qtd = Number(quantidade.replace(/\D/g, ''));
    try {
      await chamarApi(`/pregoes/${pregaoId}/interesses`, {
        body: { slotId: estado.slotId, quantidade: qtd > 0 ? qtd : undefined, observacao: observacao.trim() || undefined },
      });
      setRegistrado(true);
      setFormAberto(false);
    } catch (e) {
      if (e instanceof ErroApi && e.status === 409) setRegistrado(true);
      else setErro(e instanceof ErroApi ? e.message : 'Não foi possível registrar.');
    } finally {
      setEnviando(false);
    }
  }

  if (erroCarga && !estado) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-16">
        <AvisoErro>{erroCarga}</AvisoErro>
        <Link href="/pregoes" className="font-bold">← Voltar aos pregões</Link>
      </main>
    );
  }
  if (!estado) return <CarregandoTela rotulo="Carregando a sala" />;

  const lote = estado.lote;
  const aoVivo = (estado.status === 'ao_vivo' || estado.status === 'repescagem') && !!lote;
  const jaTem = registrado || estado.jaDemonstrouInteresse;
  const progresso = aoVivo ? Math.min(100, Math.max(0, (1 - restanteMs / duracaoMs) * 100)) : 0;

  const barra = (
    <header className="sticky top-0 z-20 bg-preto text-white">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 md:px-8 md:py-4">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/pregoes" aria-label="Voltar aos pregões" className="hidden shrink-0 md:block">
            <Image src="/simbolo-claro.png" alt="Mascate" width={80} height={40} className="h-[26px] w-auto" />
          </Link>
          <span className="hidden truncate font-bold md:inline">
            Pregão de {estado.categoria} · {dia(estado.inicio)}, {hora(estado.inicio)}
          </span>
          {aoVivo ? (
            <span className="flex shrink-0 items-center gap-2 rounded-full bg-grafite px-3 py-1.5 text-[13px] font-extrabold">
              <span className="h-2 w-2 animate-pulse rounded-full bg-laranja" aria-hidden="true" />
              {estado.fase === 'repescagem' ? 'REPESCAGEM' : 'AO VIVO'}
              <span className="font-semibold md:hidden"> · {estado.posicao} de {estado.totalFase}</span>
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-grafite px-3 py-1.5 text-[13px] font-extrabold">
              {estado.status === 'encerrado' ? 'ENCERRADO' : 'AGUARDANDO'}
            </span>
          )}
        </div>
        {aoVivo && (
          <div className="flex items-center gap-6">
            <div className="hidden text-right md:block">
              <div className="text-xs">{estado.fase === 'repescagem' ? 'Repescagem' : 'Lote no palco'}</div>
              <div className="font-extrabold">{estado.posicao} de {estado.totalFase}</div>
            </div>
            <div className="text-right">
              <div className="hidden text-xs md:block">Tempo restante</div>
              <div className={`font-display text-[32px] leading-none tabular-nums md:text-[40px] ${restanteMs < 30_000 ? 'text-laranja' : 'text-amarelo'}`} aria-live="off">
                {contagem(restanteMs, false)}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="h-1.5 bg-grafite" aria-hidden="true">
        <div className="h-full bg-amarelo transition-[width] duration-300 ease-linear" style={{ width: `${progresso}%` }} />
      </div>
    </header>
  );

  if (!aoVivo) {
    return (
      <div className="flex min-h-screen flex-col">
        {barra}
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-5 px-4 py-16 text-center">
          {estado.status === 'encerrado' ? (
            <>
              <h1 className="text-3xl">Pregão encerrado</h1>
              <p className="text-grafite">Obrigado por participar. Acompanhe a resposta dos vendedores em Meus interesses.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/meus-interesses" className="rounded-xl bg-preto px-5 py-3 font-bold text-amarelo no-underline">Meus interesses</Link>
                <Link href="/pregoes" className="rounded-xl border-2 border-preto px-5 py-3 font-bold no-underline">Próximos pregões</Link>
              </div>
            </>
          ) : estado.status === 'publicado' ? (
            <>
              <span className="text-sm font-extrabold tracking-[0.06em] text-laranja-escuro">
                {dia(estado.inicio).toUpperCase()} · {estado.categoria.toUpperCase()}
              </span>
              <h1 className="text-3xl">A sala abre às {hora(estado.inicio)}</h1>
              <div className="font-display text-5xl tabular-nums">{contagem(ateInicio)}</div>
              <p className="text-grafite">Fique nesta tela: o primeiro lote entra sozinho, sem precisar atualizar.</p>
            </>
          ) : (
            <p className="text-grafite">Preparando o próximo lote…</p>
          )}
        </main>
      </div>
    );
  }

  const condicoes: [string, string][] = [
    ...(lote.validade ? ([['Validade', mesAno(lote.validade)]] as [string, string][]) : []),
    ...(lote.conservacao ? ([['Conservação', ROTULO_CONSERVACAO[lote.conservacao as keyof typeof ROTULO_CONSERVACAO] ?? lote.conservacao]] as [string, string][]) : []),
    ['Pagamento', lote.formasPagamento.join(' · ')],
    ['Frete', ROTULO_FRETE[lote.frete as keyof typeof ROTULO_FRETE] ?? lote.frete],
    ['Origem', `${lote.cidadeOrigem}/${lote.ufOrigem}`],
    ['Disponibilidade', lote.disponibilidade],
    ...(lote.registroSanitario ? ([['Registro', lote.registroSanitario]] as [string, string][]) : []),
    ...(lote.marca ? ([['Marca', lote.marca]] as [string, string][]) : []),
  ];

  const formulario = (
    <form onSubmit={registrar} className="flex flex-col gap-3">
      <label htmlFor="qtd" className="text-sm font-bold">Quantidade (opcional)</label>
      <input id="qtd" inputMode="numeric" value={quantidade} onChange={(e) => setQuantidade(e.target.value.replace(/\D/g, '') ? fmtInt.format(Number(e.target.value.replace(/\D/g, ''))) : '')} placeholder={lote.quantidadeMinima ? `Ex.: ${fmtInt.format(lote.quantidadeMinima)}` : 'Ex.: 200'} className="h-12 rounded-xl border border-preto px-3.5" />
      <label htmlFor="obs" className="text-sm font-bold">Observação (opcional)</label>
      <input id="obs" maxLength={280} value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: preciso de entrega em Ribeirão Preto" className="h-12 rounded-xl border border-preto px-3.5" />
      {erro && <AvisoErro>{erro}</AvisoErro>}
      <button type="submit" disabled={enviando || !estado.podeDemonstrarInteresse} className="h-14 rounded-xl bg-preto text-lg font-extrabold text-amarelo disabled:opacity-40">
        {enviando ? 'Registrando…' : 'Tenho interesse'}
      </button>
    </form>
  );

  const confirmado = (
    <div className="flex flex-col items-center gap-2 rounded-xl bg-amarelo p-5 text-center" role="status">
      <span className="font-display text-xl">INTERESSE REGISTRADO ✓</span>
      <span className="text-sm">O vendedor recebe seu interesse. Quando ele aceitar, entra em contato pelo seu WhatsApp ou e-mail.</span>
    </div>
  );

  const aviso = !estado.podeDemonstrarInteresse && (
    <p className="rounded-xl bg-creme p-3 text-sm">Seu cadastro está em análise: por enquanto você só assiste ao pregão.</p>
  );

  return (
    <div className="flex min-h-screen flex-col pb-28 md:pb-0">
      {barra}
      <main className="mx-auto grid w-full max-w-[1200px] gap-6 px-4 py-6 md:grid-cols-2 md:gap-8 md:px-8 md:py-8">
        <section className="flex min-w-0 flex-col gap-3">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[18px] border border-preto bg-cinza-claro text-cinza">
            {lote.fotos[foto] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={lote.fotos[foto]} alt={`Foto ${foto + 1} de ${lote.nome}`} className="h-full w-full object-cover" />
            ) : (
              'Sem foto'
            )}
          </div>
          {lote.fotos.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5">
              {lote.fotos.map((u, i) => (
                <button key={u} type="button" aria-label={`Foto ${i + 1}`} onClick={() => setFoto(i)} className={`aspect-square overflow-hidden rounded-xl border bg-cinza-claro ${i === foto ? 'border-[3px] border-preto' : 'border-cinza'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <div className="hidden rounded-[14px] border border-preto p-5 md:block">
            <span className="font-extrabold">Descrição</span>
            <p className="mt-1 whitespace-pre-line leading-relaxed text-grafite">{lote.descricao}</p>
          </div>
        </section>

        <section className="flex min-w-0 flex-col gap-4">
          <span className="self-start rounded-full bg-amarelo px-3 py-1 text-[13px] font-extrabold">{lote.subcategoria ?? lote.categoria}</span>
          <h1 className="text-[28px] leading-tight md:text-[40px]">{lote.nome}</h1>
          <div className="rounded-[14px] border border-preto p-5">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display text-[34px] md:text-[44px]">{formatarCentavos(lote.precoUnitarioCentavos)}</span>
              <span className="font-semibold text-cinza">por {lote.unidade.toLowerCase()}</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
              <div><div className="text-xs font-bold text-cinza">Lote</div><div className="font-extrabold">{fmtInt.format(lote.quantidadeTotal)}</div></div>
              <div><div className="text-xs font-bold text-cinza">{lote.tipoMinimo === 'valor' ? 'Pedido mínimo' : 'Mínimo'}</div><div className="font-extrabold">{descreverMinimo({ ...lote, unidade: undefined })}</div></div>
              <div><div className="text-xs font-bold text-cinza">Unidade de venda</div><div className="font-extrabold">{lote.unidade}</div></div>
            </div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {condicoes.map(([k, v]) => (
              <div key={k} className="rounded-xl border border-preto px-4 py-2.5">
                <div className="text-xs font-bold text-cinza">{k}</div>
                <div className="font-extrabold">{v}</div>
              </div>
            ))}
          </div>
          <div className="rounded-[14px] border border-preto p-5 md:hidden">
            <span className="font-extrabold">Descrição</span>
            <p className="mt-1 whitespace-pre-line leading-relaxed text-grafite">{lote.descricao}</p>
          </div>

          <div className="hidden flex-col gap-3 rounded-[14px] border-[3px] border-preto p-5 md:flex">
            {jaTem ? confirmado : (<>{aviso}{formulario}</>)}
            {!jaTem && (
              <p className="text-center text-[13px] text-cinza">O vendedor recebe seu interesse e entra em contato. O nome dele aparece quando ele aceitar.</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amarelo px-4 py-3 text-sm font-bold">
            <span>
              {estado.lotesRestantes > 0 ? `Faltam ${estado.lotesRestantes} lote${estado.lotesRestantes > 1 ? 's' : ''}` : 'Último lote'} · ordem revelada ao vivo
            </span>
            <Link href="/meus-interesses" className="underline">Meus interesses</Link>
          </div>
        </section>
      </main>

      {/* Celular: botão fixo; o formulário abre por cima. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-preto bg-white p-4 md:hidden">
        {jaTem ? (
          confirmado
        ) : formAberto ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-extrabold">Tenho interesse</span>
              <button type="button" onClick={() => setFormAberto(false)} className="text-sm font-bold underline">Fechar</button>
            </div>
            {aviso}
            {formulario}
          </div>
        ) : (
          <>
            <button type="button" disabled={!estado.podeDemonstrarInteresse} onClick={() => setFormAberto(true)} className="h-14 w-full rounded-xl bg-preto text-lg font-extrabold text-amarelo disabled:opacity-40">
              Tenho interesse
            </button>
            <p className="mt-2 text-center text-xs text-cinza">
              {estado.podeDemonstrarInteresse ? 'Ao tocar, você informa quantidade e observação, se quiser.' : 'Cadastro em análise: por enquanto você só assiste.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
