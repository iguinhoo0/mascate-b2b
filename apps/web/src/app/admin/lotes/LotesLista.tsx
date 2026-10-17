'use client';

import Link from 'next/link';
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

export function LotesLista() {
  const [aba, setAba] = useState<LoteAdminDto['status'] | ''>('');
  const [lotes, setLotes] = useState<LoteAdminDto[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setLotes(null);
    chamarApi<LoteAdminDto[]>(`/admin/lotes${aba ? `?status=${aba}` : ''}`)
      .then(setLotes)
      .catch((e) => setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar.'));
  }, [aba]);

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
      {erro && <AvisoErro>{erro}</AvisoErro>}
      {!lotes && !erro && <CarregandoTela />}
      {lotes?.length === 0 && <p className="text-cinza">Nenhum lote aqui.</p>}
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {lotes?.map((l) => (
          <Link key={l.id} href={`/admin/lotes/${l.id}`} className="flex gap-4 overflow-hidden rounded-[14px] border-[3px] border-preto p-3 text-preto no-underline hover:shadow-[6px_6px_0_#FFD400]">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-cinza-claro">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.fotos[0] && <img src={l.fotos[0].url} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${corStatus[l.status]}`}>{l.status.toUpperCase()}</span>
                <span className="truncate text-xs font-bold text-laranja-escuro">{l.categoria.nome}</span>
              </div>
              <span className="truncate font-extrabold">{l.nome}</span>
              <span className="text-sm">
                {formatarCentavos(l.precoUnitarioCentavos)} / {l.unidade} · {fmtInt.format(l.quantidadeTotal)} · {ROTULO_FRETE[l.frete]}
              </span>
              <span className="truncate text-xs text-cinza">
                {l.vendedor.nome} · lead {formatarCentavos(l.precoLeadCentavos)} · {l.vezesEmPregao}x em pregão
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
