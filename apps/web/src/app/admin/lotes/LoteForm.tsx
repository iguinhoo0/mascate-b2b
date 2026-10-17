'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  CONSERVACOES,
  FRETES,
  MAX_FOTOS_LOTE,
  ROTULO_CONSERVACAO,
  ROTULO_FRETE,
  alertasAnonimato,
  descreverMinimo,
  formatarCentavos,
  lerReaisEmCentavos,
  precoLeadCentavos,
  type CategoriaComSubDto,
  type EmpresaAdminDto,
  type LoteAdminDto,
} from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { API_URL } from '@/lib/api';
import { Spinner } from '@/components/Carregando';

type Erros = Record<string, string | undefined>;
const fmtInt = new Intl.NumberFormat('pt-BR');
const lerInteiro = (t: string) => {
  const d = t.replace(/\D/g, '');
  return d ? Number(d) : null;
};

const entrada = 'h-12 w-full rounded-xl border border-preto bg-white px-3 text-[15px]';
const botao = 'min-h-11 rounded-[10px] border-2 border-preto px-4 text-sm font-bold disabled:opacity-50';

function Linha({ id, rotulo, erro, children, largo }: { id: string; rotulo: string; erro?: string; children: React.ReactNode; largo?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 ${largo ? 'sm:col-span-2' : ''}`}>
      <label htmlFor={id} className="text-sm font-bold">{rotulo}</label>
      {children}
      {erro && <span className="text-sm font-semibold text-laranja-escuro">{erro}</span>}
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4 rounded-[14px] border border-preto p-5 sm:grid-cols-2">
      <legend className="px-1 text-xs font-extrabold tracking-[0.06em]">{titulo.toUpperCase()}</legend>
      {children}
    </fieldset>
  );
}

/** Formulário de lote do admin (novo e edição), com prévia de como o comprador vê. */
export function LoteForm({ lote }: { lote?: LoteAdminDto }) {
  const router = useRouter();
  const [vendedores, setVendedores] = useState<EmpresaAdminDto[]>([]);
  const [categorias, setCategorias] = useState<CategoriaComSubDto[]>([]);

  const [vendedorId, setVendedorId] = useState(lote?.vendedor.id ?? '');
  const [categoriaId, setCategoriaId] = useState(lote?.categoria.id ?? '');
  const [subcategoriaId, setSubcategoriaId] = useState(lote?.subcategoria?.id ?? '');
  const [nome, setNome] = useState(lote?.nome ?? '');
  const [marca, setMarca] = useState(lote?.marca ?? '');
  const [descricao, setDescricao] = useState(lote?.descricao ?? '');
  const [preco, setPreco] = useState(lote ? formatarCentavos(lote.precoUnitarioCentavos) : '');
  const [unidade, setUnidade] = useState(lote?.unidade ?? '');
  const [qtdTotal, setQtdTotal] = useState(lote ? fmtInt.format(lote.quantidadeTotal) : '');
  const [tipoMinimo, setTipoMinimo] = useState<'quantidade' | 'valor'>(lote?.tipoMinimo ?? 'quantidade');
  const [qtdMin, setQtdMin] = useState(lote?.quantidadeMinima ? fmtInt.format(lote.quantidadeMinima) : '');
  const [valorMin, setValorMin] = useState(lote?.valorMinimoCentavos ? formatarCentavos(lote.valorMinimoCentavos) : '');
  const [pagamento, setPagamento] = useState(lote?.formasPagamento.join(' · ') ?? '');
  const [frete, setFrete] = useState<(typeof FRETES)[number]>(lote?.frete ?? 'FOB');
  const [cidade, setCidade] = useState(lote?.cidadeOrigem ?? '');
  const [uf, setUf] = useState(lote?.ufOrigem ?? '');
  const [disponibilidade, setDisponibilidade] = useState(lote?.disponibilidade ?? 'Pronta entrega');
  const [validade, setValidade] = useState(lote?.validade ?? '');
  const [conservacao, setConservacao] = useState(lote?.conservacao ?? '');
  const [registro, setRegistro] = useState(lote?.registroSanitario ?? '');

  // Guarda o id depois do 1º salvamento: se o envio de foto falhar, salvar de novo não duplica o lote.
  const [loteId, setLoteId] = useState(lote?.id);
  const [fotos, setFotos] = useState(lote?.fotos ?? []);
  const [novasFotos, setNovasFotos] = useState<File[]>([]);
  const [confirmar, setConfirmar] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState<string | null>(null);

  useEffect(() => {
    chamarApi<EmpresaAdminDto[]>('/admin/empresas?papel=vendedor').then(setVendedores).catch(() => undefined);
    chamarApi<CategoriaComSubDto[]>('/admin/categorias').then(setCategorias).catch(() => undefined);
  }, []);

  const categoria = categorias.find((c) => c.id === categoriaId);
  const vendedor = vendedores.find((v) => v.id === vendedorId);
  const precoCentavos = lerReaisEmCentavos(preco);
  const total = lerInteiro(qtdTotal);
  const minimo = lerInteiro(qtdMin);
  const valorMinimo = lerReaisEmCentavos(valorMin);
  const valorTotal = precoCentavos && total ? precoCentavos * total : null;
  const alertas = useMemo(
    () => alertasAnonimato(`${nome}\n${descricao}\n${marca}`, [vendedor?.razaoSocial, vendedor?.nomeFantasia]),
    [nome, descricao, marca, vendedor],
  );
  const ehAlimento = categoria?.nome.toLowerCase().includes('aliment');
  const previas = useMemo(() => novasFotos.map((f) => URL.createObjectURL(f)), [novasFotos]);
  const capa = fotos[0]?.url ?? previas[0];

  async function enviarFoto(loteId: string, arquivo: File) {
    const form = new FormData();
    form.append('foto', arquivo);
    const res = await fetch(`${API_URL}/admin/lotes/${loteId}/fotos`, { method: 'POST', body: form, credentials: 'include' });
    if (!res.ok) {
      const d = await res.json().catch(() => null);
      throw new ErroApi(res.status, { mensagem: d?.mensagem ?? 'Falha ao enviar foto.' });
    }
    return (await res.json()) as LoteAdminDto;
  }

  async function removerFoto(fotoId: string) {
    if (!loteId) return;
    const atualizado = await chamarApi<LoteAdminDto>(`/admin/lotes/${loteId}/fotos/${fotoId}`, { method: 'DELETE' });
    setFotos(atualizado.fotos);
  }

  async function salvar(status: LoteAdminDto['status']) {
    setErro(null);
    const corpo = {
      vendedorId,
      categoriaId,
      subcategoriaId: subcategoriaId || null,
      nome,
      marca: marca || null,
      descricao,
      precoUnitarioCentavos: precoCentavos ?? 0,
      unidade,
      quantidadeTotal: total ?? 0,
      tipoMinimo,
      quantidadeMinima: tipoMinimo === 'quantidade' ? minimo : null,
      valorMinimoCentavos: tipoMinimo === 'valor' ? valorMinimo : null,
      formasPagamento: pagamento.split(/\s*·\s*|\n/).map((s) => s.trim()).filter(Boolean),
      frete,
      cidadeOrigem: cidade,
      ufOrigem: uf,
      disponibilidade,
      validade: validade || null,
      conservacao: conservacao || null,
      registroSanitario: registro || null,
      status,
      confirmarAnonimato: confirmar,
    };
    if (status === 'aprovado' && fotos.length + novasFotos.length === 0) {
      setErro('Para aprovar, o lote precisa de pelo menos 1 foto.');
      return;
    }
    setSalvando(status);
    try {
      let salvo = loteId
        ? await chamarApi<LoteAdminDto>(`/admin/lotes/${loteId}`, { method: 'PUT', body: corpo })
        : await chamarApi<LoteAdminDto>('/admin/lotes', { body: corpo });
      setLoteId(salvo.id);
      const pendentes = [...novasFotos];
      while (pendentes.length) {
        salvo = await enviarFoto(salvo.id, pendentes[0]);
        pendentes.shift();
        setFotos(salvo.fotos);
        setNovasFotos([...pendentes]);
      }
      router.push('/admin/lotes');
      router.refresh();
    } catch (e) {
      if (e instanceof ErroApi) {
        setErros(Object.fromEntries(Object.entries(e.dados.campos ?? {}).map(([k, v]) => [k, v[0]])));
        setErro(e.message);
      } else setErro('Não foi possível salvar.');
      setSalvando(null);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[34px]">{lote ? 'Editar lote' : 'Novo lote'}</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!!salvando} onClick={() => void salvar('rascunho')} className={`${botao} bg-white`}>
            {salvando === 'rascunho' ? <><Spinner className="mr-2" />Salvando</> : 'Salvar rascunho'}
          </button>
          <button type="button" disabled={!!salvando} onClick={() => void salvar('aprovado')} className={`${botao} bg-laranja`}>
            {salvando === 'aprovado' ? <><Spinner className="mr-2" />Salvando</> : 'Salvar e aprovar'}
          </button>
          {lote && lote.status !== 'arquivado' && (
            <button type="button" disabled={!!salvando} onClick={() => void salvar('arquivado')} className={`${botao} border-transparent bg-white underline`}>
              Arquivar
            </button>
          )}
        </div>
      </div>

      {erro && <AvisoErro>{erro}</AvisoErro>}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <form className="flex min-w-0 flex-1 flex-col gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
          <Bloco titulo="Produto">
            <Linha id="vend" rotulo="Vendedor" erro={erros.vendedorId}>
              <select id="vend" value={vendedorId} onChange={(e) => setVendedorId(e.target.value)} className={entrada}>
                <option value="">Escolha…</option>
                {vendedores.map((v) => (
                  <option key={v.id} value={v.id}>{v.nomeFantasia ?? v.razaoSocial}</option>
                ))}
              </select>
            </Linha>
            <Linha id="cat" rotulo="Categoria" erro={erros.categoriaId}>
              <select
                id="cat"
                value={categoriaId}
                onChange={(e) => {
                  setCategoriaId(e.target.value);
                  setSubcategoriaId('');
                }}
                className={entrada}
              >
                <option value="">Escolha…</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}{c.ativa ? '' : ' (inativa)'}</option>
                ))}
              </select>
            </Linha>
            {categoria && categoria.subcategorias.length > 0 && (
              <Linha id="sub" rotulo="Subcategoria (opcional)" erro={erros.subcategoriaId}>
                <select id="sub" value={subcategoriaId} onChange={(e) => setSubcategoriaId(e.target.value)} className={entrada}>
                  <option value="">—</option>
                  {categoria.subcategorias.map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))}
                </select>
              </Linha>
            )}
            <Linha id="nomep" rotulo="Nome do produto" erro={erros.nome} largo>
              <input id="nomep" value={nome} onChange={(e) => setNome(e.target.value)} className={entrada} placeholder="Ex.: Chocolate ao leite 90g" />
            </Linha>
            <Linha id="marca" rotulo="Marca do produto (opcional)" erro={erros.marca}>
              <input id="marca" value={marca} onChange={(e) => setMarca(e.target.value)} className={entrada} placeholder="Marca na embalagem" />
            </Linha>
            <Linha id="desc" rotulo="Descrição" erro={erros.descricao} largo>
              <textarea id="desc" rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} className="rounded-xl border border-preto p-3 text-[15px]" />
            </Linha>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              {fotos.map((f) => (
                <div key={f.id} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt="" className="h-20 w-20 rounded-xl border border-preto object-cover" />
                  <button type="button" onClick={() => void removerFoto(f.id)} aria-label="Remover foto" className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-preto text-xs font-bold text-amarelo">×</button>
                </div>
              ))}
              {previas.map((u, i) => (
                <div key={u} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-20 w-20 rounded-xl border border-dashed border-preto object-cover" />
                  <button type="button" onClick={() => setNovasFotos((l) => l.filter((_, j) => j !== i))} aria-label="Remover foto" className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-preto text-xs font-bold text-amarelo">×</button>
                </div>
              ))}
              {fotos.length + novasFotos.length < MAX_FOTOS_LOTE && (
                <label className={`${botao} flex cursor-pointer items-center bg-white`}>
                  + Foto
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      const arqs = Array.from(e.target.files ?? []);
                      setNovasFotos((l) => [...l, ...arqs].slice(0, MAX_FOTOS_LOTE - fotos.length));
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
              <span className="text-sm text-cinza">Até {MAX_FOTOS_LOTE} fotos (JPG, PNG ou WEBP, 5 MB), sem logo ou contato do vendedor</span>
            </div>
          </Bloco>

          <Bloco titulo="Comercial">
            <Linha id="preco" rotulo="Preço unitário" erro={erros.precoUnitarioCentavos}>
              <input id="preco" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} onBlur={() => precoCentavos && setPreco(formatarCentavos(precoCentavos))} className={entrada} placeholder="R$ 0,00" />
            </Linha>
            <Linha id="unid" rotulo="Unidade de venda" erro={erros.unidade}>
              <input id="unid" value={unidade} onChange={(e) => setUnidade(e.target.value)} className={entrada} placeholder="Ex.: Caixa 24 un." />
            </Linha>
            <Linha id="qtdt" rotulo="Quantidade do lote" erro={erros.quantidadeTotal}>
              <input id="qtdt" inputMode="numeric" value={qtdTotal} onChange={(e) => setQtdTotal(lerInteiro(e.target.value) ? fmtInt.format(lerInteiro(e.target.value)!) : '')} className={entrada} />
            </Linha>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="min" className="text-sm font-bold">Pedido mínimo</label>
                <div role="radiogroup" aria-label="Tipo do pedido mínimo" className="flex rounded-full border border-preto p-0.5 text-xs font-bold">
                  {(['quantidade', 'valor'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={tipoMinimo === t}
                      onClick={() => setTipoMinimo(t)}
                      className={`rounded-full px-3 py-1 ${tipoMinimo === t ? 'bg-preto text-amarelo' : ''}`}
                    >
                      {t === 'quantidade' ? 'Por quantidade' : 'Por valor (R$)'}
                    </button>
                  ))}
                </div>
              </div>
              {tipoMinimo === 'quantidade' ? (
                <input id="min" inputMode="numeric" value={qtdMin} placeholder="Ex.: 50" onChange={(e) => { setErros((x) => ({ ...x, quantidadeMinima: undefined })); setQtdMin(lerInteiro(e.target.value) ? fmtInt.format(lerInteiro(e.target.value)!) : ''); }} className={entrada} />
              ) : (
                <input id="min" inputMode="decimal" value={valorMin} placeholder="Ex.: R$ 5.000,00" onChange={(e) => { setErros((x) => ({ ...x, valorMinimoCentavos: undefined })); setValorMin(e.target.value); }} onBlur={() => valorMinimo && setValorMin(formatarCentavos(valorMinimo))} className={entrada} />
              )}
              {(tipoMinimo === 'quantidade' ? erros.quantidadeMinima : erros.valorMinimoCentavos) && (
                <span className="text-sm font-semibold text-laranja-escuro">{tipoMinimo === 'quantidade' ? erros.quantidadeMinima : erros.valorMinimoCentavos}</span>
              )}
            </div>
            <Linha id="pag" rotulo="Pagamento" erro={erros.formasPagamento}>
              <input id="pag" value={pagamento} onChange={(e) => setPagamento(e.target.value)} className={entrada} placeholder="Ex.: Pix ou boleto 28 dias" />
            </Linha>
            <Linha id="frete" rotulo="Frete" erro={erros.frete}>
              <select id="frete" value={frete} onChange={(e) => setFrete(e.target.value as typeof frete)} className={entrada}>
                {FRETES.map((f) => <option key={f} value={f}>{ROTULO_FRETE[f]}</option>)}
              </select>
            </Linha>
            <div className="grid grid-cols-[1fr_88px] gap-3">
              <Linha id="orig" rotulo="Cidade de origem" erro={erros.cidadeOrigem}>
                <input id="orig" value={cidade} onChange={(e) => setCidade(e.target.value)} className={entrada} />
              </Linha>
              <Linha id="uf" rotulo="UF" erro={erros.ufOrigem}>
                <input id="uf" maxLength={2} value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} className={entrada} />
              </Linha>
            </div>
            <Linha id="disp" rotulo="Disponibilidade" erro={erros.disponibilidade}>
              <input id="disp" value={disponibilidade} onChange={(e) => setDisponibilidade(e.target.value)} className={entrada} />
            </Linha>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-creme px-4 py-3 sm:col-span-2">
              <span className="text-sm font-bold">
                Valor total do lote: {valorTotal ? formatarCentavos(valorTotal) : '—'}
              </span>
              <span className="text-sm">
                Faixa do lead: <strong>{valorTotal ? formatarCentavos(precoLeadCentavos(valorTotal)) : '—'}</strong> (gratuito no teste)
              </span>
            </div>
          </Bloco>

          <Bloco titulo={`Campos da categoria${categoria ? ` · ${categoria.nome}` : ''}`}>
            <Linha id="val" rotulo={`Validade${ehAlimento ? '' : ' (se houver)'}`} erro={erros.validade}>
              <input id="val" type="month" value={validade} onChange={(e) => setValidade(e.target.value)} className={entrada} />
            </Linha>
            <Linha id="cons" rotulo={`Conservação${ehAlimento ? '' : ' (se houver)'}`} erro={erros.conservacao}>
              <select id="cons" value={conservacao} onChange={(e) => setConservacao(e.target.value)} className={entrada}>
                <option value="">—</option>
                {CONSERVACOES.map((c) => <option key={c} value={c}>{ROTULO_CONSERVACAO[c]}</option>)}
              </select>
            </Linha>
            <Linha id="reg" rotulo="Registro sanitário" erro={erros.registroSanitario}>
              <input id="reg" value={registro} onChange={(e) => setRegistro(e.target.value)} className={entrada} placeholder="SIF, SIE ou Anvisa, se houver" />
            </Linha>
          </Bloco>
        </form>

        <aside className="flex w-full flex-col gap-3 xl:sticky xl:top-6 xl:w-[340px]">
          <span className="text-xs font-extrabold tracking-[0.08em]">COMO O COMPRADOR VÊ</span>
          <div className="overflow-hidden rounded-[14px] border-[3px] border-preto">
            <div className="flex aspect-[4/3] items-center justify-center bg-cinza-claro text-sm text-cinza">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {capa ? <img src={capa} alt="" className="h-full w-full object-cover" /> : '[Foto do lote]'}
            </div>
            <div className="flex flex-col gap-1 p-4">
              <span className="text-xs font-bold text-laranja-escuro">
                {categoria?.nome ?? 'Categoria'}
                {subcategoriaId && categoria ? ` · ${categoria.subcategorias.find((s) => s.id === subcategoriaId)?.nome}` : ''}
              </span>
              <span className="font-display text-lg leading-tight">{nome || 'Nome do produto'}</span>
              <span className="text-xl font-extrabold">
                {precoCentavos ? formatarCentavos(precoCentavos) : 'R$ —'}{' '}
                <span className="text-sm font-semibold text-cinza">/ {unidade || 'unidade'}</span>
              </span>
              <span className="text-sm text-grafite">
                {[total && `Lote: ${fmtInt.format(total)}`, (tipoMinimo === 'quantidade' ? minimo : valorMinimo) && `mínimo ${descreverMinimo({ tipoMinimo, quantidadeMinima: minimo, valorMinimoCentavos: valorMinimo })}`, conservacao && ROTULO_CONSERVACAO[conservacao as keyof typeof ROTULO_CONSERVACAO], ROTULO_FRETE[frete]]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          </div>
          <div className={`rounded-xl p-4 text-sm leading-relaxed ${alertas.length ? 'border-2 border-laranja-escuro bg-[#FFF1EB]' : 'bg-creme'}`}>
            <strong className="block">Confira o anonimato antes de aprovar</strong>
            {alertas.length ? (
              <>
                Encontrei possível {alertas.join(', ')} no nome, na descrição ou na marca.
                <label className="mt-2 flex items-start gap-2 font-bold">
                  <input type="checkbox" checked={confirmar} onChange={(e) => setConfirmar(e.target.checked)} className="mt-1 h-4 w-4 accent-preto" />
                  Conferi: o texto não identifica o vendedor.
                </label>
              </>
            ) : (
              'Nome do produto, descrição e fotos sem nome, logo, telefone ou site do vendedor.'
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
