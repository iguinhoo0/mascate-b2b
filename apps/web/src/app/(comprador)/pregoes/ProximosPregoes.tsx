'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { PregaoResumoDto, UsuarioSessaoDto } from '@mascate/shared';
import { chamarApi } from '@/lib/cliente';
import { contagem, dia, hora } from '@/lib/tempo';
import { CarregandoTela } from '@/components/Carregando';

function ListaItens({ pregao, todos }: { pregao: PregaoResumoDto; todos: boolean }) {
  const itens = todos ? pregao.itens : pregao.itens.slice(0, 8);
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2">
      {itens.map((i) => (
        <li key={i.nome} className="flex items-center justify-between gap-3 border-b border-cinza-claro py-2.5">
          <span className="font-bold">{i.nome}</span>
          {i.subcategoria && <span className="max-w-[45%] shrink-0 text-right text-xs font-bold leading-tight text-laranja-escuro">{i.subcategoria}</span>}
        </li>
      ))}
    </ul>
  );
}

export function ProximosPregoes({ usuario }: { usuario: UsuarioSessaoDto }) {
  const [pregoes, setPregoes] = useState<PregaoResumoDto[] | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const [verTodos, setVerTodos] = useState<string | null>(null);

  useEffect(() => {
    const carregar = () => chamarApi<PregaoResumoDto[]>('/pregoes/proximos').then(setPregoes).catch(() => setPregoes([]));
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
                Cada lote fica poucos minutos no palco. Preço e condições aparecem só ao vivo. Lotes sem interesse voltam na
                repescagem, no fim do pregão.
              </p>
            </section>
          </aside>
        </div>
      )}
    </main>
  );
}
