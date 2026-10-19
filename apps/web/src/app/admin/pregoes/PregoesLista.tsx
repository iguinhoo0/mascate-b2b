'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { PregaoAdminDto } from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { CarregandoTela } from '@/components/Carregando';

const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const cor: Record<PregaoAdminDto['status'], string> = {
  rascunho: 'bg-amarelo',
  publicado: 'bg-preto text-amarelo',
  ao_vivo: 'bg-laranja',
  repescagem: 'bg-laranja',
  encerrado: 'bg-cinza-claro text-cinza',
};
const rotulo: Record<PregaoAdminDto['status'], string> = {
  rascunho: 'RASCUNHO',
  publicado: 'PUBLICADO',
  ao_vivo: 'AO VIVO',
  repescagem: 'REPESCAGEM',
  encerrado: 'ENCERRADO',
};

export function PregoesLista() {
  const router = useRouter();
  const [lista, setLista] = useState<PregaoAdminDto[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [duplicando, setDuplicando] = useState<string | null>(null);

  useEffect(() => {
    chamarApi<PregaoAdminDto[]>('/admin/pregoes').then(setLista).catch((e) => setErro(e instanceof ErroApi ? e.message : 'Erro.'));
  }, []);

  async function duplicar(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDuplicando(id);
    try {
      const copia = await chamarApi<PregaoAdminDto>(`/admin/pregoes/${id}/duplicar`, { method: 'POST' });
      router.push(`/admin/pregoes/${copia.id}`);
    } catch {
      setErro('Não foi possível duplicar o pregão.');
      setDuplicando(null);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[34px]">Pregões</h1>
        <Link href="/admin/pregoes/novo" className="min-h-11 rounded-[10px] bg-preto px-4 py-3 text-sm font-bold text-amarelo no-underline">
          + Montar pregão
        </Link>
      </div>
      {erro && <AvisoErro>{erro}</AvisoErro>}
      {!lista && !erro && <CarregandoTela />}
      {lista?.length === 0 && <p className="text-cinza">Nenhum pregão ainda.</p>}
      <div className="flex flex-col gap-3">
        {lista?.map((p) => {
          const principais = p.slots.filter((s) => s.fase === 'principal').length;
          return (
            <Link key={p.id} href={`/admin/pregoes/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-[3px] border-preto px-5 py-4 text-preto no-underline hover:shadow-[6px_6px_0_#FFD400]">
              <div className="flex min-w-0 flex-col">
                <span className="font-extrabold">{fmt.format(new Date(p.inicio))} · {p.categoria.nome}</span>
                <span className="text-sm text-cinza">
                  {principais} lotes · {p.presentes} compradores presentes · {p.interesses} interesses
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${cor[p.status]}`}>{rotulo[p.status]}</span>
                <button
                  type="button"
                  disabled={duplicando === p.id}
                  onClick={(e) => void duplicar(p.id, e)}
                  title="Duplicar pregão"
                  aria-label="Duplicar pregão"
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-preto bg-white text-sm font-bold disabled:opacity-50"
                >
                  {duplicando === p.id ? '…' : '⧉'}
                </button>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
