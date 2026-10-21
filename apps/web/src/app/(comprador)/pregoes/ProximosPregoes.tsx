'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { formatarCentavos, type PregaoResumoDto, type UsuarioSessaoDto } from '@mascate/shared';
import { chamarApi } from '@/lib/cliente';
import { contagem, dia, hora } from '@/lib/tempo';
import { CarregandoTela } from '@/components/Carregando';

function ListaItens({ pregao, todos }: { pregao: PregaoResumoDto; todos: boolean }) {
  const itens = todos ? pregao.itens : pregao.itens.slice(0, 8);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[320px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-preto text-xs font-extrabold uppercase tracking-wide text-cinza">
            <th className="py-2 pr-3">Foto</th>
            <th className="py-2 pr-3">Produto</th>
            <th className="py-2 pr-3">Categoria</th>
            <th className="py-2">Preço</th>
          </tr>
        </thead>
        <tbody>
          {itens.map((i) => (
            <tr key={i.nome} className="border-b border-cinza-claro">
              <td className="py-2 pr-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cinza-claro">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.foto && <img src={i.foto} alt="" className="h-full w-full object-cover" />}
                </div>
              </td>
              <td className="py-2 pr-3 font-bold">{i.nome}</td>
              <td className="py-2 pr-3 text-sm font-bold text-laranja-escuro">{i.subcategoria ?? '—'}</td>
              <td className="py-2 text-sm font-bold">
                {i.precoUnitarioCentavos != null ? `${formatarCentavos(i.precoUnitarioCentavos)}${i.unidade ? ` / ${i.unidade}` : ''}` : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProximosPregoes({ usuario }: { usuario: UsuarioSessaoDto }) {
  const [pregoes, setPregoes] = useState<PregaoResumoDto[] | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const [verTodos, setVerTodos] = useState<string | null>(null);

  useEffect(() => {
    const carregar = () => chamarApi<PregaoResumoDto[]>('/pregoes/proximos/comprador').then(setPregoes).catch(() => setPregoes([]));
    carregar();
    const t = setInterval(() => setAgora(Date.now()), 1000);
    const r = setInterval(carregar, 60_000);
    return () => {
      clearInterval(t);
      clearInterval(r);
    };
  }, []);

  const segue = new Set(usuario.empresa?.categoriaIds ?? []);
  const [primeiro, ...outros] = pregoes ?? [];

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-8 md:px-8">
      <h1 className="text-[32px] md:text-[38px]">Próximos pregões</h1>
      {!pregoes && <CarregandoTela />}
      {pregoes?.length === 0 && (
        <div className="rounded-[14px] border-[3px] border-preto p-6">
          <p className="font-bold">Nenhum pregão publicado agora.</p>
          <p className="text-cinza">Avisamos pelo WhatsApp quando o próximo for marcado.</p>
        </div>
      )}
      {primeiro && (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <section className="overflow-hidden rounded-[14px] border border-preto">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-preto px-6 py-5 text-white">
              <div>
                <div className="text-sm font-extrabold tracking-[0.06em] text-amarelo">
                  {dia(primeiro.inicio).toUpperCase()} · {primeiro.categoria.toUpperCase()}
                </div>
                <div className="font-display text-3xl">{hora(primeiro.inicio)}</div>
              </div>
              {new Date(primeiro.inicio).getTime() > agora ? (
                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-right">
                    <div className="text-sm">começa em</div>
                    <div className="font-display text-3xl tabular-nums text-amarelo">{contagem(new Date(primeiro.inicio).getTime() - agora)}</div>
                  </div>
                  <Link href={`/sala/${primeiro.id}`} className="rounded-xl bg-grafite px-4 py-3 text-sm font-bold text-white no-underline">
                    A sala abre às {hora(primeiro.inicio)}
                  </Link>
                </div>
              ) : (
                <Link href={`/sala/${primeiro.id}`} className="flex items-center gap-2 rounded-xl bg-laranja px-5 py-3 font-display text-preto no-underline">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-preto" aria-hidden="true" /> ENTRAR NA SALA · AO VIVO
                </Link>
              )}
            </div>
            <div className="flex flex-col gap-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-lg font-extrabold">{primeiro.itens.length} lotes neste pregão</span>
                {segue.has(primeiro.categoriaId) && (
                  <span className="rounded-full bg-[#FFE4D6] px-3 py-1 text-sm font-bold">Categoria que você compra</span>
                )}
              </div>
              <ListaItens pregao={primeiro} todos={verTodos === primeiro.id} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                {primeiro.itens.length > 8 && verTodos !== primeiro.id ? (
                  <button type="button" onClick={() => setVerTodos(primeiro.id)} className="text-base font-bold underline">
                    Ver os {primeiro.itens.length} itens
                  </button>
                ) : (
                  <span />
                )}
                <span className="text-cinza">Em ordem alfabética. A ordem do pregão só aparece ao vivo.</span>
              </div>
            </div>
          </section>

          <aside className="flex flex-col gap-4">
            {outros.map((p) => (
              <section key={p.id} className="flex flex-col gap-2 rounded-[14px] border border-preto p-5">
                <div className="text-sm font-extrabold tracking-[0.06em] text-laranja-escuro">{dia(p.inicio).toUpperCase()}</div>
                <div className="font-display text-2xl">{hora(p.inicio)}</div>
                <div className="font-semibold text-grafite">
                  {p.categoria} · {p.itens.length} lotes{segue.has(p.categoriaId) ? ' · você compra' : ''}
                </div>
                {verTodos === p.id ? (
                  <ListaItens pregao={p} todos />
                ) : (
                  <button type="button" onClick={() => setVerTodos(p.id)} className="self-start rounded-[10px] bg-amarelo px-4 py-2.5 text-sm font-bold">
                    Ver itens
                  </button>
                )}
              </section>
            ))}
            <section className="rounded-[14px] bg-amarelo p-5">
              <span className="font-extrabold">Como funciona a sala</span>
              <p className="mt-2 text-sm leading-relaxed">
                Cada lote fica poucos minutos no palco. Quantidade, pedido mínimo e frete aparecem só ao vivo. Lotes sem interesse
                voltam na repescagem, no fim do pregão.
              </p>
            </section>
          </aside>
        </div>
      )}
    </main>
  );
}
