'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  formatarCnpj,
  formatarTelefone,
  linkWhatsapp,
  type AvisoAdminDto,
  type EmpresaAdminDto,
} from '@mascate/shared';
import { AvisoErro, Campo } from '@/components/Campo';
import { atualizarContagem } from '@/components/admin/MenuAdmin';
import { ErroApi, chamarApi, mascaraCnpj, mascaraTelefone } from '@/lib/cliente';

type Aba = 'comprador' | 'vendedor' | 'avisos';

const fmtData = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const rotuloStatus: Record<EmpresaAdminDto['status'], string> = {
  pendente: 'Aguardando aprovação',
  aprovada: 'Aprovada',
  recusada: 'Recusada',
};

const corStatus: Record<EmpresaAdminDto['status'], string> = {
  pendente: 'bg-amarelo text-preto',
  aprovada: 'bg-preto text-amarelo',
  recusada: 'bg-cinza-claro text-cinza',
};

const botao = 'min-h-11 rounded-[10px] border-2 border-preto px-4 text-sm font-bold';

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-xs font-bold text-cinza">{rotulo}</div>
      <div className="break-words font-semibold">{children}</div>
    </div>
  );
}

function mensagemAprovado(e: EmpresaAdminDto) {
  const nome = e.contatoNome?.split(' ')[0] ?? '';
  return `Olá ${nome}! Seu cadastro no Mascate B2B foi aprovado. Já pode demonstrar interesse nos lotes durante os pregões. Para entrar, use o e-mail ${e.contatoEmail}.`;
}

function CardComprador({ e, onMudar }: { e: EmpresaAdminDto; onMudar: (id: string, status: EmpresaAdminDto['status']) => void }) {
  return (
    <article className={`overflow-hidden rounded-[14px] border-[3px] border-preto ${e.status === 'pendente' ? 'shadow-[6px_6px_0_#FFD400]' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-preto px-5 py-3.5 text-white">
        <div className="flex min-w-0 flex-col">
          <span className="text-xs font-extrabold text-amarelo">CADASTRO EM {fmtData.format(new Date(e.criadaEm)).toUpperCase()}</span>
          <span className="truncate text-lg font-extrabold">{e.razaoSocial}</span>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${corStatus[e.status]}`}>{rotuloStatus[e.status]}</span>
      </div>
      <div className="grid gap-4 px-5 py-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <Dado rotulo="CNPJ">{formatarCnpj(e.cnpj)}</Dado>
        <Dado rotulo="Cidade">{e.cidade}/{e.uf}</Dado>
        <Dado rotulo="Porte">{e.porte ?? '—'}</Dado>
        <Dado rotulo="Atividade">{e.atividadePrincipal ?? '—'}</Dado>
        <Dado rotulo="Responsável">{e.contatoNome ?? '—'}</Dado>
        <Dado rotulo="E-mail">{e.contatoEmail ?? '—'}</Dado>
        <Dado rotulo="WhatsApp">{e.whatsapp ? formatarTelefone(e.whatsapp) : '—'}</Dado>
        <Dado rotulo="Último acesso">{e.ultimoLogin ? fmtData.format(new Date(e.ultimoLogin)) : 'Nunca entrou'}</Dado>
        <Dado rotulo="Origem">{e.indicadoPor ? `Convite de ${e.indicadoPor}` : (e.origem ?? 'direto')}</Dado>
        <div className="sm:col-span-2 lg:col-span-4">
          <div className="text-xs font-bold text-cinza">Compra</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {e.categorias.map((c) => (
              <span key={c} className="rounded-full border border-preto px-2.5 py-0.5 text-xs font-bold">{c}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 px-5 pb-4">
        {e.status !== 'aprovada' && (
          <button type="button" className={`${botao} bg-laranja`} onClick={() => onMudar(e.id, 'aprovada')}>
            Aprovar
          </button>
        )}
        {e.status === 'aprovada' && e.whatsapp && (
          <a className={`${botao} inline-flex items-center bg-amarelo no-underline`} href={linkWhatsapp(e.whatsapp, mensagemAprovado(e))} target="_blank" rel="noreferrer">
            Avisar aprovação no WhatsApp
          </a>
        )}
        {e.status !== 'recusada' && (
          <button type="button" className={`${botao} bg-white`} onClick={() => onMudar(e.id, 'recusada')}>
            Recusar
          </button>
        )}
        {e.status !== 'pendente' && (
          <button type="button" className={`${botao} border-transparent bg-white underline`} onClick={() => onMudar(e.id, 'pendente')}>
            Voltar para pendente
          </button>
        )}
      </div>
    </article>
  );
}

function FormVendedor({ onCriado, onCancelar }: { onCriado: (e: EmpresaAdminDto) => void; onCancelar: () => void }) {
  const [cnpj, setCnpj] = useState('');
  const [contatoNome, setContatoNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [contatoEmail, setContatoEmail] = useState('');
  const [disposicaoPagar, setDisposicaoPagar] = useState('');
  const [notasAdmin, setNotasAdmin] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar(ev: React.FormEvent) {
    ev.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      const criado = await chamarApi<EmpresaAdminDto>('/admin/empresas/vendedores', {
        body: { cnpj, contatoNome, whatsapp, contatoEmail, disposicaoPagar: disposicaoPagar || null, notasAdmin },
      });
      onCriado(criado);
    } catch (e) {
      if (e instanceof ErroApi) {
        setErros(Object.fromEntries(Object.entries(e.dados.campos ?? {}).map(([k, v]) => [k, v[0]])));
        setErro(e.message);
      }
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-4 rounded-[14px] border-[3px] border-preto p-5 shadow-[6px_6px_0_#FFD400]">
      <h2 className="text-xl">Novo vendedor</h2>
      <p className="text-sm text-cinza">Razão social, atividade e cidade vêm da Receita pelo CNPJ.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Campo id="v-cnpj" rotulo="CNPJ" inputMode="numeric" value={cnpj} erro={erros.cnpj} onChange={(e) => setCnpj(mascaraCnpj(e.target.value))} />
        <Campo id="v-nome" rotulo="Nome do contato" value={contatoNome} erro={erros.contatoNome} onChange={(e) => setContatoNome(e.target.value)} />
        <Campo id="v-whats" rotulo="WhatsApp (quem recebe os leads)" type="tel" value={whatsapp} erro={erros.whatsapp} onChange={(e) => setWhatsapp(mascaraTelefone(e.target.value))} />
        <Campo id="v-email" rotulo="E-mail (opcional)" type="email" value={contatoEmail} erro={erros.contatoEmail} onChange={(e) => setContatoEmail(e.target.value)} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="v-disp" className="text-sm font-bold">Pagaria o preço da faixa?</label>
          <select id="v-disp" value={disposicaoPagar} onChange={(e) => setDisposicaoPagar(e.target.value)} className="h-[52px] rounded-xl border border-preto bg-white px-3">
            <option value="">Ainda não sei</option>
            <option value="sim">Sim</option>
            <option value="talvez">Talvez</option>
            <option value="nao">Não</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="v-notas" className="text-sm font-bold">Notas</label>
          <textarea id="v-notas" rows={2} value={notasAdmin} onChange={(e) => setNotasAdmin(e.target.value)} className="rounded-xl border border-preto p-3" />
        </div>
      </div>
      {erro && <AvisoErro>{erro}</AvisoErro>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={salvando} className={`${botao} bg-preto text-amarelo disabled:opacity-50`}>
          {salvando ? 'Consultando CNPJ…' : 'Cadastrar vendedor'}
        </button>
        <button type="button" onClick={onCancelar} className={`${botao} bg-white`}>Cancelar</button>
      </div>
    </form>
  );
}

function LinhaVendedor({ e, onAtualizar }: { e: EmpresaAdminDto; onAtualizar: (id: string, dados: Partial<EmpresaAdminDto>) => void }) {
  return (
    <tr className="border-b border-cinza-claro align-top">
      <td className="py-3 pr-4">
        <div className="font-bold">{e.nomeFantasia ?? e.razaoSocial}</div>
        <div className="text-xs text-cinza">{e.razaoSocial} · {formatarCnpj(e.cnpj)}</div>
        <div className="text-xs text-cinza">{e.cidade}/{e.uf}</div>
      </td>
      <td className="py-3 pr-4">
        <div className="font-semibold">{e.contatoNome}</div>
        {e.whatsapp && (
          <a href={linkWhatsapp(e.whatsapp, '')} target="_blank" rel="noreferrer" className="text-sm font-bold">
            {formatarTelefone(e.whatsapp)}
          </a>
        )}
        {e.contatoEmail && <div className="text-xs text-cinza">{e.contatoEmail}</div>}
      </td>
      <td className="py-3 pr-4 text-center font-bold">{e.lotes}</td>
      <td className="py-3">
        <select
          aria-label={`Pagaria pelo lead: ${e.razaoSocial}`}
          value={e.disposicaoPagar ?? ''}
          onChange={(ev) => onAtualizar(e.id, { disposicaoPagar: (ev.target.value || null) as EmpresaAdminDto['disposicaoPagar'] })}
          className="h-10 rounded-lg border border-preto bg-white px-2 text-sm"
        >
          <option value="">Ainda não sei</option>
          <option value="sim">Sim</option>
          <option value="talvez">Talvez</option>
          <option value="nao">Não</option>
        </select>
      </td>
    </tr>
  );
}

function Avisos() {
  const [lista, setLista] = useState<AvisoAdminDto[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [categoria, setCategoria] = useState('');
  const [esconderCadastrados, setEsconderCadastrados] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    chamarApi<AvisoAdminDto[]>('/admin/avisos').then(setLista).catch((e) => setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar.'));
  }, []);

  if (erro) return <AvisoErro>{erro}</AvisoErro>;
  if (!lista) return <p className="text-cinza">Carregando…</p>;

  const categorias = [...new Set(lista.map((a) => a.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const filtrada = lista.filter((a) => (!categoria || a.categoria === categoria) && (!esconderCadastrados || !a.jaCadastrado));

  async function copiar() {
    const linhas = filtrada.map((a) => [a.nome ?? '', formatarTelefone(a.whatsapp), formatarCnpj(a.cnpj), a.categoria].join(';'));
    await navigator.clipboard.writeText(['nome;whatsapp;cnpj;categoria', ...linhas].join('\n'));
    setAviso(`${filtrada.length} contatos copiados (separados por ;). Cole numa planilha ou na lista de transmissão.`);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-cinza">
        Quem pediu &quot;Avise-me&quot; na página inicial ou na página de um pregão. Chame antes de publicar o pregão da categoria.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoria" className="min-h-11 rounded-[10px] border-2 border-preto bg-white px-3 text-sm font-bold">
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={esconderCadastrados} onChange={(e) => setEsconderCadastrados(e.target.checked)} className="h-5 w-5 accent-laranja" />
          Esconder quem já se cadastrou
        </label>
        <button type="button" onClick={() => void copiar()} disabled={!filtrada.length} className={`${botao} bg-amarelo disabled:opacity-40`}>
          Copiar {filtrada.length} contatos
        </button>
      </div>
      {aviso && <p role="status" className="text-sm font-bold">{aviso}</p>}
      {filtrada.length === 0 ? (
        <p className="text-cinza">Ninguém na lista{categoria ? ` de ${categoria}` : ''} ainda.</p>
      ) : (
        <div className="overflow-x-auto rounded-[14px] border-[3px] border-preto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="bg-preto text-xs font-extrabold tracking-[0.04em] text-white">
                <th className="px-4 py-3">CATEGORIA</th>
                <th className="px-4 py-3">NOME</th>
                <th className="px-4 py-3">CNPJ</th>
                <th className="px-4 py-3">WHATSAPP</th>
                <th className="px-4 py-3">ORIGEM</th>
                <th className="px-4 py-3">PEDIU EM</th>
              </tr>
            </thead>
            <tbody>
              {filtrada.map((a) => (
                <tr key={a.id} className="border-b border-cinza-claro last:border-0">
                  <td className="px-4 py-3 font-bold">{a.categoria}</td>
                  <td className="px-4 py-3">{a.nome ?? '—'}{a.jaCadastrado && <span className="ml-2 rounded-full bg-preto px-2 py-0.5 text-[11px] font-extrabold text-amarelo">CADASTRADO</span>}</td>
                  <td className="px-4 py-3">{formatarCnpj(a.cnpj)}</td>
                  <td className="px-4 py-3">
                    <a href={linkWhatsapp(a.whatsapp, `Olá${a.nome ? ` ${a.nome.split(' ')[0]}` : ''}! Você pediu para ser avisado dos pregões de ${a.categoria} no Mascate B2B.`)} target="_blank" rel="noreferrer">
                      {formatarTelefone(a.whatsapp)}
                    </a>
                  </td>
                  <td className="px-4 py-3">{a.origem ?? 'direto'}</td>
                  <td className="px-4 py-3">{fmtData.format(new Date(a.criadoEm))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function EmpresasAdmin() {
  const [aba, setAba] = useState<Aba>('comprador');
  const [lista, setLista] = useState<EmpresaAdminDto[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [novoVendedor, setNovoVendedor] = useState(false);

  const carregar = useCallback(async (papel: Aba) => {
    if (papel === 'avisos') return;
    setLista(null);
    setErro(null);
    try {
      setLista(await chamarApi<EmpresaAdminDto[]>(`/admin/empresas?papel=${papel}`));
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar.');
    }
  }, []);

  useEffect(() => {
    void carregar(aba);
  }, [aba, carregar]);

  async function atualizar(id: string, dados: Record<string, unknown>) {
    try {
      const nova = await chamarApi<EmpresaAdminDto>(`/admin/empresas/${id}`, { method: 'PATCH', body: dados });
      setLista((l) => l?.map((x) => (x.id === id ? nova : x)) ?? null);
      atualizarContagem();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao salvar.');
    }
  }

  const pendentes = aba === 'comprador' ? (lista?.filter((e) => e.status === 'pendente').length ?? 0) : 0;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[34px]">Empresas</h1>
        {aba === 'vendedor' && !novoVendedor && (
          <button type="button" onClick={() => setNovoVendedor(true)} className={`${botao} bg-preto text-amarelo`}>
            + Cadastrar vendedor
          </button>
        )}
      </div>
      <div role="tablist" aria-label="Tipo" className="flex flex-wrap gap-2">
        {(['comprador', 'vendedor', 'avisos'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={aba === t}
            onClick={() => setAba(t)}
            className={`min-h-10 rounded-full px-4 text-sm font-bold ${aba === t ? 'bg-preto text-amarelo' : 'border-2 border-preto bg-white'}`}
          >
            {t === 'comprador' ? `Compradores${pendentes ? ` · ${pendentes} aguardando` : ''}` : t === 'vendedor' ? 'Vendedores' : 'Avise-me'}
          </button>
        ))}
      </div>

      {erro && <AvisoErro>{erro}</AvisoErro>}
      {aba !== 'avisos' && !lista && !erro && <p className="text-cinza">Carregando…</p>}
      {aba === 'avisos' && <Avisos />}

      {aba === 'comprador' && lista && (
        <div className="flex flex-col gap-5">
          {lista.length === 0 && <p className="text-cinza">Nenhum comprador cadastrado ainda.</p>}
          {lista.map((e) => (
            <CardComprador key={e.id} e={e} onMudar={(id, status) => void atualizar(id, { status })} />
          ))}
        </div>
      )}

      {aba === 'vendedor' && (
        <>
          {novoVendedor && (
            <FormVendedor
              onCancelar={() => setNovoVendedor(false)}
              onCriado={(v) => {
                setNovoVendedor(false);
                setLista((l) => [v, ...(l ?? [])]);
              }}
            />
          )}
          {lista && lista.length === 0 && !novoVendedor && <p className="text-cinza">Nenhum vendedor cadastrado ainda.</p>}
          {lista && lista.length > 0 && (
            <div className="overflow-x-auto rounded-[14px] border-[3px] border-preto p-4">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-preto text-xs font-extrabold">
                    <th className="pb-2 pr-4">EMPRESA</th>
                    <th className="pb-2 pr-4">CONTATO</th>
                    <th className="pb-2 pr-4 text-center">LOTES</th>
                    <th className="pb-2">PAGARIA PELO LEAD?</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((e) => (
                    <LinhaVendedor key={e.id} e={e} onAtualizar={(id, d) => void atualizar(id, d)} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
