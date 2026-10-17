'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { MetricasDto, Periodo } from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { dia, hora } from '@/lib/tempo';
import { CarregandoTela } from '@/components/Carregando';

const cor: Record<string, string> = {
  atingida: 'text-[#1F7A3A]',
  abaixo: 'text-laranja-escuro',
  sem_dados: 'text-cinza',
  info: 'text-cinza',
};
const sufixo: Record<string, string> = { atingida: ' · atingida', abaixo: ' · abaixo', sem_dados: ' · sem dados ainda', info: '' };

export function Metricas() {
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [dados, setDados] = useState<MetricasDto | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setDados(null);
    chamarApi<MetricasDto>(`/admin/metricas?periodo=${periodo}`).then(setDados).catch((e) => setErro(e instanceof ErroApi ? e.message : 'Erro.'));
  }, [periodo]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[34px]">Métricas da validação</h1>
          <p className="text-sm text-cinza">Pregões encerrados {periodo === 'semana' ? 'nos últimos 7 dias' : 'desde o início do teste'}</p>
        </div>
        <div role="group" aria-label="Período" className="flex gap-2">
          {(['semana', 'tudo'] as const).map((p) => (
            <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)} className={`min-h-10 rounded-full px-4 text-sm font-bold ${periodo === p ? 'bg-preto text-amarelo' : 'border-2 border-preto bg-white'}`}>
              {p === 'semana' ? 'Esta semana' : 'Todo o teste'}
            </button>
          ))}
        </div>
      </div>
      {erro && <AvisoErro>{erro}</AvisoErro>}
      {!dados && !erro && <CarregandoTela rotulo="Calculando" />}
      {dados && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {dados.metricas.map((m) => (
              <div key={m.chave} className="flex flex-col gap-1 rounded-[14px] border-[3px] border-preto p-4">
                <span className="text-sm font-bold">{m.titulo}</span>
                <span className="font-display text-[34px] leading-tight">{m.valor}</span>
                <span className={`text-xs font-bold ${cor[m.situacao]}`}>{m.meta}{sufixo[m.situacao]}</span>
              </div>
            ))}
          </div>
          <section className="flex flex-col gap-3">
            <h2 className="text-xl">Últimos pregões</h2>
            {dados.pregoes.length === 0 ? (
              <p className="text-cinza">Nenhum pregão encerrado no período.</p>
            ) : (
              <div className="overflow-x-auto rounded-[14px] border-[3px] border-preto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="bg-preto text-xs font-extrabold tracking-[0.04em] text-white">
                      <th className="px-4 py-3">PREGÃO</th>
                      <th className="px-4 py-3">COMPRADORES</th>
                      <th className="px-4 py-3">LOTES</th>
                      <th className="px-4 py-3">COM INTERESSE</th>
                      <th className="px-4 py-3">INTERESSES</th>
                      <th className="px-4 py-3">ACEITOS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dados.pregoes.map((p) => (
                      <tr key={p.id} className="border-b border-cinza-claro last:border-0">
                        <td className="px-4 py-3 font-bold">
                          <Link href={`/admin/pregoes/${p.id}`}>{dia(p.inicio)}, {hora(p.inicio)} · {p.categoria}</Link>
                        </td>
                        <td className="px-4 py-3">{p.compradores}</td>
                        <td className="px-4 py-3">{p.lotes}</td>
                        <td className="px-4 py-3">{p.comInteresse}</td>
                        <td className="px-4 py-3">{p.interesses}</td>
                        <td className="px-4 py-3">{p.aceitos}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="flex flex-col gap-3">
            <div>
              <h2 className="text-xl">De onde vêm os compradores</h2>
              <p className="text-sm text-cinza">
                Cadastros {periodo === 'semana' ? 'dos últimos 7 dias' : 'desde o início'} por origem do link (?origem=). Presentes e com interesse contam empresas, em qualquer pregão.
              </p>
            </div>
            {dados.origens.length === 0 ? (
              <p className="text-cinza">Nenhum cadastro no período.</p>
            ) : (
              <div className="overflow-x-auto rounded-[14px] border-[3px] border-preto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="bg-preto text-xs font-extrabold tracking-[0.04em] text-white">
                      <th className="px-4 py-3">ORIGEM</th>
                      <th className="px-4 py-3">CADASTROS</th>
                      <th className="px-4 py-3">APROVADOS</th>
                      <th className="px-4 py-3">FORAM A UM PREGÃO</th>
                      <th className="px-4 py-3">DERAM INTERESSE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dados.origens.map((o) => (
                      <tr key={o.origem} className="border-b border-cinza-claro last:border-0">
                        <td className="px-4 py-3 font-bold">{o.origem}</td>
                        <td className="px-4 py-3">{o.cadastros}</td>
                        <td className="px-4 py-3">{o.aprovados}</td>
                        <td className="px-4 py-3">{o.presentes}{o.aprovados ? <span className="text-cinza"> · {Math.round((o.presentes / o.aprovados) * 100)}%</span> : null}</td>
                        <td className="px-4 py-3">{o.interesses}{o.aprovados ? <span className="text-cinza"> · {Math.round((o.interesses / o.aprovados) * 100)}%</span> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
