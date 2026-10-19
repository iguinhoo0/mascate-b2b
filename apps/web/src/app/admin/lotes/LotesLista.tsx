'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ROTULO_FRETE, formatarCentavos, type LoteAdminDto } from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { CarregandoTela } from '@/components/Carregando';

const fmtInt = new Intl.NumberFormat('pt-BR');
const abas: { valor: LoteAdminDto['status'] | ''; rotulo: string }[] = [
  { valor: '', rotulo: 'Ativos' },
  { valor: 'aprovado', rotulo: 'Aprovados' },
  { valor: 'rascunho', rotulo: 'Rascunhos' },
  { valor: 'arquivado', rotulo: 'Arquivados' },
];
const corStatus: Record<LoteAdminDto['status'], string> = {
  aprovado: 'bg-preto text-amarelo',
  rascunho: 'bg-amarelo text-preto',
  arquivado: 'bg-cinza-claro text-cinza',
};
const botaoIcone = 'flex h-9 w-9 items-center justify-center rounded-full border-2 border-preto bg-white text-base disabled:opacity-40';

export function LotesLista() {
  const router = useRouter();
  const [aba, setAba] = useState<LoteAdminDto['status'] | ''>('');
  const [lotes, setLotes] = useState<LoteAdminDto[] | null>(null);
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [duplicando, setDuplicando] = useState<string | null>(null);

  useEffect(() => {
    setLotes(null);
    chamarApi<LoteAdminDto[]>(`/admin/lotes${aba ? `?status=${aba}` : ''}`)
      .then(setLotes)
      .catch((e) => setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar.'));
  }, [aba]);

  async function duplicar(id: string) {
    setDuplicando(id);
    try {
      const copia = await chamarApi<LoteAdminDto>(`/admin/lotes/${id}/duplicar`, { method: 'POST' });
      router.push(`/admin/lotes/${copia.id}`);
    } catch {
      setErro('Não foi possível duplicar o lote.');
      setDuplicando(null);
    }
  }

  const buscaNormal = busca.trim().toLowerCase();
  const filtrados = (lotes ?? []).filter(
    (l) =>
      !buscaNormal ||
      l.nome.toLowerCase().includes(buscaNormal) ||
      l.vendedor.nome.toLowerCase().includes(buscaNormal) ||
      l.categoria.nome.toLowerCase().includes(buscaNormal),
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[34px]">Lotes</h1>
        <Link href="/admin/lotes/novo" className="min-h-11 rounded-[10px] bg-preto px-4 py-3 text-sm font-bold text-amarelo no-underline">
          + Novo lote
        </Link>
      </div>
      <div role="tablist" className="flex flex-wrap gap-2">
        {abas.map((a) => (
          <button key={a.rotulo} type="button" role="tab" aria-selected={aba === a.valor} onClick={() => setAba(a.valor)} className={`min-h-10 rounded-full px-4 text-sm font-bold ${aba === a.valor ? 'bg-preto text-amarelo' : 'border-2 border-preto bg-white'}`}>
            {a.rotulo}
          </button>
        ))}
      </div>
      {lotes && lotes.length > 0 && (
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por produto, vendedor ou categoria"
          aria-label="Buscar"
          className="min-h-11 w-full max-w-md rounded-[10px] border-2 border-preto bg-white px-3 text-sm font-bold"
        />
      )}
      {erro && <AvisoErro>{erro}</AvisoErro>}
      {!lotes && !erro && <CarregandoTela />}
      {lotes?.length === 0 && <p className="text-cinza">Nenhum lote aqui.</p>}
      {lotes && lotes.length > 0 && filtrados.length === 0 && <p className="text-cinza">Nenhum lote encontrado.</p>}
      {filtrados.length > 0 && (
        <div className="overflow-x-auto rounded-[14px] border-[3px] border-preto p-4">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b-2 border-preto text-xs font-extrabold">
                <th className="pb-2 pr-3">FOTO</th>
                <th className="pb-2 pr-4">PRODUTO</th>
                <th className="pb-2 pr-4">VENDEDOR</th>
                <th className="pb-2 pr-4">PREÇO</th>
                <th className="pb-2 pr-4 text-center">QTD</th>
                <th className="pb-2 pr-4">FRETE</th>
                <th className="pb-2 pr-4">STATUS</th>
                <th className="pb-2 text-right">AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((l) => (
                <tr key={l.id} className="border-b border-cinza-claro align-top">
                  <td className="py-3 pr-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-cinza-claro">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {l.fotos[0] && <img src={l.fotos[0].url} alt="" className="h-full w-full object-cover" />}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <Link href={`/admin/lotes/${l.id}`} className="font-bold no-underline hover:underline">{l.nome}</Link>
                    <div className="text-xs text-laranja-escuro">{l.categoria.nome}</div>
                    <div className="text-xs text-cinza">lead {formatarCentavos(l.precoLeadCentavos)} · {l.vezesEmPregao}x em pregão</div>
                  </td>
                  <td className="py-3 pr-4">{l.vendedor.nome}</td>
                  <td className="py-3 pr-4">{formatarCentavos(l.precoUnitarioCentavos)} / {l.unidade}</td>
                  <td className="py-3 pr-4 text-center">{fmtInt.format(l.quantidadeTotal)}</td>
                  <td className="py-3 pr-4">{ROTULO_FRETE[l.frete]}</td>
                  <td className="py-3 pr-4">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${corStatus[l.status]}`}>{l.status.toUpperCase()}</span>
                  </td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={duplicando === l.id}
                        onClick={() => void duplicar(l.id)}
                        title="Duplicar lote"
                        aria-label="Duplicar lote"
                        className={botaoIcone}
                      >
                        {duplicando === l.id ? '…' : '⧉'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
