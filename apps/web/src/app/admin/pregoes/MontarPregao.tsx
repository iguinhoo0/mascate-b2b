'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  dataHoraSaoPaulo,
  intercalarPorVendedor,
  partesSaoPaulo,
  planejarSlots,
  vendedoresSeguidos,
  type CategoriaComSubDto,
  type PregaoAdminDto,
} from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';

interface LoteDisponivel {
  id: string;
  nome: string;
  subcategoria: string | null;
  vendedorId: string;
  vendedor: string;
  foto: string | null;
  vezesEmPregao: number;
}

const entrada = 'h-12 w-full rounded-xl border border-preto bg-white px-3 text-[15px]';
const botao = 'min-h-11 rounded-[10px] border-2 border-preto px-4 text-sm font-bold disabled:opacity-50';
const hora = (d: Date) => partesSaoPaulo(d).hora;

const rotuloStatus: Record<PregaoAdminDto['status'], string> = {
  rascunho: 'Rascunho',
  publicado: 'Publicado',
  ao_vivo: 'Ao vivo',
  repescagem: 'Repescagem',
  encerrado: 'Encerrado',
};

function amanha() {
  const d = new Date(Date.now() + 86_400_000);
  return partesSaoPaulo(d).data;
}

export function MontarPregao({ pregao }: { pregao?: PregaoAdminDto }) {
  const router = useRouter();
  const [atual, setAtual] = useState(pregao);
  const [categorias, setCategorias] = useState<CategoriaComSubDto[]>([]);
  const [categoriaId, setCategoriaId] = useState(pregao?.categoria.id ?? '');
  const [data, setData] = useState(pregao ? partesSaoPaulo(new Date(pregao.inicio)).data : amanha());
  const [inicio, setInicio] = useState(pregao ? partesSaoPaulo(new Date(pregao.inicio)).hora : '08:00');
  const [minLote, setMinLote] = useState(String((pregao?.duracaoLoteSegundos ?? 300) / 60));
  const [minRepes, setMinRepes] = useState(String((pregao?.duracaoRepescagemSegundos ?? 120) / 60));
  const [maxRepes, setMaxRepes] = useState(String(pregao?.maxLotesRepescagem ?? 10));
  const [disponiveis, setDisponiveis] = useState<LoteDisponivel[]>([]);
  const [ordem, setOrdem] = useState<LoteDisponivel[]>([]);
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const status = atual?.status ?? 'rascunho';
  const travado = !!atual && (!['rascunho', 'publicado'].includes(status) || new Date(atual.inicio).getTime() <= Date.now());

  useEffect(() => {
    chamarApi<CategoriaComSubDto[]>('/admin/categorias').then(setCategorias).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!categoriaId) return setDisponiveis([]);
    chamarApi<LoteDisponivel[]>(`/admin/pregoes/lotes-disponiveis?categoriaId=${categoriaId}`)
      .then((l) => {
        setDisponiveis(l);
        // Na edição, monta a ordem a partir dos slots principais.
        if (pregao && pregao.categoria.id === categoriaId) {
          setOrdem((o) =>
            o.length
              ? o
              : pregao.slots
                  .filter((s) => s.fase === 'principal')
                  .map((s) => l.find((x) => x.id === s.lote.id) ?? { id: s.lote.id, nome: s.lote.nome, subcategoria: s.lote.subcategoria, vendedorId: s.lote.vendedorId, vendedor: s.lote.vendedor, foto: null, vezesEmPregao: 0 }),
          );
        }
      })
      .catch(() => setDisponiveis([]));
  }, [categoriaId, pregao]);

  const duracaoLote = Math.round(Number(minLote.replace(',', '.')) * 60) || 300;
  const duracaoRepes = Math.round(Number(minRepes.replace(',', '.')) * 60) || 120;
  const inicioData = data && inicio ? dataHoraSaoPaulo(data, inicio) : null;
  const plano = useMemo(
    () => (inicioData && !Number.isNaN(inicioData.getTime()) ? planejarSlots(inicioData, ordem.map((l) => l.id), duracaoLote) : []),
    [inicioData?.getTime(), ordem, duracaoLote], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const repetidos = new Set(vendedoresSeguidos(ordem));
  const fimPrincipal = plano.at(-1)?.fim;
  const maxR = Math.min(Number(maxRepes) || 0, ordem.length);
  const fimRepes = fimPrincipal ? new Date(fimPrincipal.getTime() + maxR * duracaoRepes * 1000) : null;
  const naOrdem = new Set(ordem.map((l) => l.id));
  const filtrados = disponiveis.filter(
    (l) => !naOrdem.has(l.id) && `${l.nome} ${l.vendedor} ${l.subcategoria ?? ''}`.toLowerCase().includes(busca.toLowerCase()),
  );

  function mover(i: number, d: -1 | 1) {
    setOrdem((o) => {
      const n = [...o];
      const j = i + d;
      if (j < 0 || j >= n.length) return o;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }

  async function salvar(): Promise<PregaoAdminDto | null> {
    setErro(null);
    setAviso(null);
    if (!inicioData) {
      setErro('Informe data e hora.');
      return null;
    }
    const corpo = {
      categoriaId,
      inicio: inicioData.toISOString(),
      duracaoLoteSegundos: duracaoLote,
      duracaoRepescagemSegundos: duracaoRepes,
      maxLotesRepescagem: Number(maxRepes) || 0,
      loteIds: ordem.map((l) => l.id),
    };
    setSalvando(true);
    try {
      const salvo = atual
        ? await chamarApi<PregaoAdminDto>(`/admin/pregoes/${atual.id}`, { method: 'PUT', body: corpo })
        : await chamarApi<PregaoAdminDto>('/admin/pregoes', { body: corpo });
      setAtual(salvo);
      // Atualiza a URL sem remontar a tela (o publicar continua logo depois do salvar).
      if (!atual) window.history.replaceState(null, '', `/admin/pregoes/${salvo.id}`);
      setAviso('Salvo.');
      return salvo;
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível salvar.');
      return null;
    } finally {
      setSalvando(false);
    }
  }

  async function acao(caminho: 'publicar' | 'despublicar') {
    const salvo = caminho === 'publicar' ? await salvar() : atual;
    if (!salvo) return;
    setSalvando(true);
    try {
      setAtual(await chamarApi<PregaoAdminDto>(`/admin/pregoes/${salvo.id}/${caminho}`, { method: 'POST' }));
      setAviso(caminho === 'publicar' ? 'Pregão publicado: já aparece para os compradores.' : 'Voltou para rascunho.');
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro.');
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!atual || !confirm('Excluir este rascunho?')) return;
    await chamarApi(`/admin/pregoes/${atual.id}`, { method: 'DELETE' });
    router.push('/admin/pregoes');
  }

  /** Página pública do pregão; só existe depois de publicado. `origem` mede de onde veio cada cadastro. */
  function linkPublico(origem: string) {
    return atual && status !== 'rascunho' ? `${window.location.origin}/p/${atual.id}?origem=${origem}` : null;
  }

  async function copiarLinkPublico() {
    const link = linkPublico('link-pregao');
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setAviso('Link da página pública copiado. Troque o ?origem= para cada canal (ex.: grupo-beleza-sp).');
  }

  async function copiarLista() {
    const categoria = categorias.find((c) => c.id === categoriaId)?.nome ?? '';
    const quando = inicioData
      ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(inicioData)
      : '';
    const itens = [...ordem].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map((l) => `• ${l.nome}${l.subcategoria ? ` (${l.subcategoria})` : ''}`);
    const link = linkPublico('whatsapp-lista');
    const texto = `*Pregão de ${categoria}* · ${quando}\n${ordem.length} lotes ao vivo, com preço e condições no palco:\n\n${itens.join('\n')}\n\n${link ? `Veja e participe: ${link}` : `Entre na sala: ${window.location.origin}/pregoes`}`;
    await navigator.clipboard.writeText(texto);
    setAviso('Lista copiada. Cole no WhatsApp.');
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[34px]">{atual ? 'Pregão' : 'Montar pregão'}</h1>
          <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${status === 'rascunho' ? 'bg-amarelo' : status === 'encerrado' ? 'bg-cinza-claro text-cinza' : 'bg-preto text-amarelo'}`}>
            {rotuloStatus[status]}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void copiarLista()} disabled={!ordem.length} className={`${botao} bg-white`}>
            Copiar lista para WhatsApp
          </button>
          {atual && status !== 'rascunho' && (
            <>
              <button type="button" onClick={() => void copiarLinkPublico()} className={`${botao} bg-white`}>
                Copiar link público
              </button>
              <a href={`/p/${atual.id}`} target="_blank" rel="noreferrer" className={`${botao} inline-flex items-center bg-white no-underline`}>
                Ver página pública
              </a>
            </>
          )}
          {!travado && (
            <button type="button" onClick={() => void salvar()} disabled={salvando || !categoriaId} className={`${botao} bg-white`}>
              {status === 'publicado' ? 'Salvar alterações' : 'Salvar rascunho'}
            </button>
          )}
          {!travado && status === 'rascunho' && (
            <button type="button" onClick={() => void acao('publicar')} disabled={salvando || !ordem.length} className={`${botao} bg-laranja`}>
              Publicar pregão
            </button>
          )}
          {!travado && status === 'publicado' && (
            <button type="button" onClick={() => void acao('despublicar')} disabled={salvando} className={`${botao} bg-white`}>
              Despublicar
            </button>
          )}
          {atual && status === 'rascunho' && (
            <button type="button" onClick={() => void excluir()} className={`${botao} border-transparent bg-white underline`}>
              Excluir
            </button>
          )}
        </div>
      </div>

      {erro && <AvisoErro>{erro}</AvisoErro>}
      {aviso && <div className="rounded-xl bg-creme px-4 py-3 text-sm font-semibold">{aviso}</div>}
      {travado && (
        <div className="rounded-xl bg-creme px-4 py-3 text-sm">O pregão já começou: data e ordem estão travadas.</div>
      )}

      <div className="grid gap-4 rounded-[14px] border border-preto p-5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-1.5 lg:col-span-1">
          <label htmlFor="cat" className="text-sm font-bold">Categoria do pregão</label>
          <select
            id="cat"
            value={categoriaId}
            disabled={travado || (!!atual && ordem.length > 0)}
            onChange={(e) => {
              setCategoriaId(e.target.value);
              setOrdem([]);
            }}
            className={entrada}
          >
            <option value="">Escolha…</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="data" className="text-sm font-bold">Data</label>
          <input id="data" type="date" value={data} disabled={travado} onChange={(e) => setData(e.target.value)} className={entrada} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="inicio" className="text-sm font-bold">Início (Brasília)</label>
          <input id="inicio" type="time" value={inicio} disabled={travado} onChange={(e) => setInicio(e.target.value)} className={entrada} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tempo" className="text-sm font-bold">Minutos por lote</label>
          <input id="tempo" inputMode="decimal" value={minLote} disabled={travado} onChange={(e) => setMinLote(e.target.value)} className={entrada} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="repes" className="text-sm font-bold">Repescagem (min)</label>
            <input id="repes" inputMode="decimal" value={minRepes} disabled={travado} onChange={(e) => setMinRepes(e.target.value)} className={entrada} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="maxr" className="text-sm font-bold">Máx. lotes</label>
            <input id="maxr" inputMode="numeric" value={maxRepes} disabled={travado} onChange={(e) => setMaxRepes(e.target.value)} className={entrada} />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {!travado && (
          <section className="flex flex-col gap-3 rounded-[14px] border-[3px] border-preto p-5">
            <h2 className="text-lg">Lotes aprovados{categoriaId ? ` · ${categorias.find((c) => c.id === categoriaId)?.nome ?? ''}` : ''}</h2>
            <label htmlFor="busca" className="sr-only">Buscar lote</label>
            <input id="busca" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por produto ou vendedor" className={entrada} />
            {!categoriaId && <p className="text-sm text-cinza">Escolha a categoria para ver os lotes.</p>}
            {categoriaId && !filtrados.length && <p className="text-sm text-cinza">Nenhum lote aprovado disponível.</p>}
            {filtrados.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 border-b border-cinza-claro pb-3">
                <div className="min-w-0">
                  <div className="truncate font-bold">{l.nome}</div>
                  <div className="truncate text-sm text-cinza">
                    {l.vendedor}
                    {l.subcategoria ? ` · ${l.subcategoria}` : ''} · {l.vezesEmPregao}x em pregão
                  </div>
                </div>
                <button type="button" disabled={ordem.length >= 20} onClick={() => setOrdem((o) => [...o, l])} className={`${botao} shrink-0 bg-amarelo`}>
                  Adicionar
                </button>
              </div>
            ))}
          </section>
        )}

        <section className={`flex flex-col gap-3 rounded-[14px] border-[3px] border-preto p-5 ${travado ? 'lg:col-span-2' : ''}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg">Ordem do pregão</h2>
            {fimPrincipal && inicioData && (
              <span className="text-sm font-bold">
                {ordem.length} lotes · {hora(inicioData)} a {hora(fimPrincipal)}
                {fimRepes && maxR > 0 ? ` · repescagem até ${hora(fimRepes)}` : ''}
              </span>
            )}
          </div>
          {!travado && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-cinza">Evite o mesmo vendedor duas vezes seguidas.</p>
              {repetidos.size > 0 && (
                <button type="button" onClick={() => setOrdem((o) => intercalarPorVendedor(o))} className={`${botao} bg-white`}>
                  Intercalar vendedores
                </button>
              )}
            </div>
          )}
          {(travado && atual ? atual.slots : null)?.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-xl border border-preto px-3 py-2.5">
              <span className={`flex h-7 min-w-7 items-center justify-center rounded-full text-xs font-extrabold ${s.fase === 'principal' ? 'bg-preto text-amarelo' : 'bg-laranja'}`}>
                {s.fase === 'principal' ? s.ordem : `R${s.ordem}`}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{s.lote.nome}</div>
                <div className="text-sm text-cinza">{s.lote.vendedor} · {hora(new Date(s.inicio))}–{hora(new Date(s.fim))}</div>
              </div>
              <span className="text-sm font-bold">{s.interesses} interesse(s)</span>
            </div>
          ))}
          {!travado &&
            ordem.map((l, i) => (
              <div key={l.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${repetidos.has(i) ? 'border-laranja-escuro bg-[#FFF1EB]' : 'border-preto'}`}>
                <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-preto text-xs font-extrabold text-amarelo">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{l.nome}</div>
                  <div className="text-sm text-cinza">
                    {l.vendedor}
                    {plano[i] ? ` · ${hora(plano[i].inicio)}–${hora(plano[i].fim)}` : ''}
                    {repetidos.has(i) ? ' · mesmo vendedor do anterior' : ''}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" aria-label={`Subir ${l.nome}`} disabled={i === 0} onClick={() => mover(i, -1)} className="h-9 w-9 rounded-lg border border-preto font-bold disabled:opacity-30">↑</button>
                  <button type="button" aria-label={`Descer ${l.nome}`} disabled={i === ordem.length - 1} onClick={() => mover(i, 1)} className="h-9 w-9 rounded-lg border border-preto font-bold disabled:opacity-30">↓</button>
                  <button type="button" aria-label={`Remover ${l.nome}`} onClick={() => setOrdem((o) => o.filter((x) => x.id !== l.id))} className="h-9 w-9 rounded-lg bg-preto font-bold text-amarelo">×</button>
                </div>
              </div>
            ))}
          {!travado && !ordem.length && (
            <div className="rounded-xl border-2 border-dashed border-preto p-6 text-center text-sm text-cinza">Adicione lotes da lista ao lado</div>
          )}
        </section>
      </div>
    </>
  );
}
