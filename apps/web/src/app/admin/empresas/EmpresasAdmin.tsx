'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  formatarCnpj,
  formatarTelefone,
  linkWhatsapp,
  type EmpresaAdminDto,
} from '@mascate/shared';
import { AvisoErro, Campo } from '@/components/Campo';
import { atualizarContagem } from '@/components/admin/MenuAdmin';
import { ErroApi, chamarApi, mascaraCnpj, mascaraTelefone } from '@/lib/cliente';
import { CarregandoTela, Spinner } from '@/components/Carregando';

type Aba = 'comprador' | 'vendedor';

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

function mensagemAprovado(e: EmpresaAdminDto) {
  const nome = e.contatoNome?.split(' ')[0] ?? '';
  return `Olá ${nome}! Seu cadastro no Mascate B2B foi aprovado. Já pode demonstrar interesse nos lotes durante os pregões. Para entrar, use o e-mail ${e.contatoEmail}.`;
}

const botaoIcone = 'flex h-9 w-9 items-center justify-center rounded-full border-2 border-preto text-base disabled:opacity-40';

function LinhaComprador({ e, onMudar }: { e: EmpresaAdminDto; onMudar: (id: string, status: EmpresaAdminDto['status']) => void }) {
  return (
    <tr className="border-b border-cinza-claro align-top">
      <td className="py-3 pr-4">
        <div className="font-bold">{e.razaoSocial}</div>
        <div className="text-xs text-cinza">{formatarCnpj(e.cnpj)} · {e.cidade}/{e.uf}</div>
        <div className="text-xs text-cinza">Cadastro {fmtData.format(new Date(e.criadaEm))} · {e.indicadoPor ? `Convite de ${e.indicadoPor}` : (e.origem ?? 'direto')}</div>
      </td>
      <td className="py-3 pr-4">
        <div className="font-semibold">{e.contatoNome ?? '—'}</div>
        {e.whatsapp && (
          <a href={linkWhatsapp(e.whatsapp, '')} target="_blank" rel="noreferrer" className="text-sm font-bold">
            {formatarTelefone(e.whatsapp)}
          </a>
        )}
        {e.contatoEmail && <div className="text-xs text-cinza">{e.contatoEmail}</div>}
      </td>
      <td className="py-3 pr-4">
        <div className="flex flex-wrap gap-1.5">
          {e.categorias.map((c) => (
            <span key={c} className="rounded-full border border-preto px-2.5 py-0.5 text-xs font-bold">{c}</span>
          ))}
        </div>
      </td>
      <td className="py-3 pr-4">
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${corStatus[e.status]}`}>{rotuloStatus[e.status]}</span>
      </td>
      <td className="py-3">
        <div className="flex justify-end gap-1.5">
          {e.status !== 'aprovada' && (
            <button type="button" title="Aprovar" aria-label="Aprovar" className={`${botaoIcone} bg-laranja`} onClick={() => onMudar(e.id, 'aprovada')}>✓</button>
          )}
          {e.status === 'aprovada' && e.whatsapp && (
            <a title="Avisar aprovação no WhatsApp" aria-label="Avisar aprovação no WhatsApp" className={`${botaoIcone} bg-amarelo no-underline`} href={linkWhatsapp(e.whatsapp, mensagemAprovado(e))} target="_blank" rel="noreferrer">📞</a>
          )}
          {e.status !== 'recusada' && (
            <button type="button" title="Recusar" aria-label="Recusar" className={`${botaoIcone} bg-white`} onClick={() => onMudar(e.id, 'recusada')}>✕</button>
          )}
          {e.status !== 'pendente' && (
            <button type="button" title="Voltar para pendente" aria-label="Voltar para pendente" className={`${botaoIcone} bg-white`} onClick={() => onMudar(e.id, 'pendente')}>↺</button>
          )}
        </div>
      </td>
    </tr>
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
          {salvando ? <><Spinner className="mr-2" />Consultando CNPJ</> : 'Cadastrar vendedor'}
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

export function EmpresasAdmin() {
  const [aba, setAba] = useState<Aba>('comprador');
  const [lista, setLista] = useState<EmpresaAdminDto[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [novoVendedor, setNovoVendedor] = useState(false);
  const [categoria, setCategoria] = useState('');
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(async (papel: Aba) => {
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

  const categoriasCompradores = [...new Set((aba === 'comprador' ? lista ?? [] : []).flatMap((e) => e.categorias))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const buscaNormal = busca.trim().toLowerCase();
  const buscaCnpj = buscaNormal.replace(/\D/g, '');
  const combinaBusca = (e: EmpresaAdminDto) =>
    !buscaNormal ||
    e.razaoSocial.toLowerCase().includes(buscaNormal) ||
    (e.nomeFantasia ?? '').toLowerCase().includes(buscaNormal) ||
    (e.contatoNome ?? '').toLowerCase().includes(buscaNormal) ||
    (e.contatoEmail ?? '').toLowerCase().includes(buscaNormal) ||
    (!!buscaCnpj && e.cnpj.includes(buscaCnpj));
  const compradores = (lista ?? []).filter((e) => (!categoria || e.categorias.includes(categoria)) && combinaBusca(e));
  const vendedores = (lista ?? []).filter(combinaBusca);

  /** Contatos dos aprovados da categoria, para chamar antes do pregão (lista de transmissão ou planilha). */
  async function copiarContatos() {
    const aprovados = compradores.filter((e) => e.status === 'aprovada' && e.whatsapp);
    const linhas = aprovados.map((e) => [e.contatoNome ?? '', formatarTelefone(e.whatsapp!), e.contatoEmail ?? '', e.nomeFantasia ?? e.razaoSocial].join(';'));
    try {
      await navigator.clipboard.writeText(['nome;whatsapp;email;empresa', ...linhas].join('\n'));
      setAviso(`${aprovados.length} contatos de compradores aprovados copiados (separados por ;).`);
    } catch {
      setAviso('O navegador não deixou copiar. Tente de novo com a aba em foco.');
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
        {(['comprador', 'vendedor'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={aba === t}
            onClick={() => setAba(t)}
            className={`min-h-10 rounded-full px-4 text-sm font-bold ${aba === t ? 'bg-preto text-amarelo' : 'border-2 border-preto bg-white'}`}
          >
            {t === 'comprador' ? `Compradores${pendentes ? ` · ${pendentes} aguardando` : ''}` : 'Vendedores'}
          </button>
        ))}
      </div>

      {erro && <AvisoErro>{erro}</AvisoErro>}
      {!lista && !erro && <CarregandoTela />}

      {lista && lista.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, CNPJ, contato ou e-mail"
            aria-label="Buscar"
            className="min-h-11 min-w-[260px] flex-1 rounded-[10px] border-2 border-preto bg-white px-3 text-sm font-bold"
          />
          {aba === 'comprador' && (
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoria" className="min-h-11 rounded-[10px] border-2 border-preto bg-white px-3 text-sm font-bold">
              <option value="">Todas as categorias</option>
              {categoriasCompradores.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          {aba === 'comprador' && (
            <button type="button" onClick={() => void copiarContatos()} className={`${botao} bg-amarelo`}>
              Copiar contatos dos aprovados{categoria ? ` de ${categoria}` : ''}
            </button>
          )}
          {aviso && <span role="status" className="text-sm font-bold">{aviso}</span>}
        </div>
      )}

      {aba === 'comprador' && lista && (
        <div className="flex flex-col gap-5">
          {lista.length === 0 && <p className="text-cinza">Nenhum comprador cadastrado ainda.</p>}
          {lista.length > 0 && compradores.length === 0 && <p className="text-cinza">Nenhum comprador encontrado.</p>}
          {compradores.length > 0 && (
            <div className="overflow-x-auto rounded-[14px] border-[3px] border-preto p-4">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-preto text-xs font-extrabold">
                    <th className="pb-2 pr-4">EMPRESA</th>
                    <th className="pb-2 pr-4">CONTATO</th>
                    <th className="pb-2 pr-4">CATEGORIAS</th>
                    <th className="pb-2 pr-4">STATUS</th>
                    <th className="pb-2 text-right">AÇÕES</th>
                  </tr>
                </thead>
                <tbody>
                  {compradores.map((e) => (
                    <LinhaComprador key={e.id} e={e} onMudar={(id, status) => void atualizar(id, { status })} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
          {lista && lista.length > 0 && vendedores.length === 0 && <p className="text-cinza">Nenhum vendedor encontrado.</p>}
          {vendedores.length > 0 && (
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
                  {vendedores.map((e) => (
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
