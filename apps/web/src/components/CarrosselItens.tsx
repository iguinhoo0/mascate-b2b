'use client';

import { useEffect, useState } from 'react';
import type { ItemListaPreviaDto } from '@mascate/shared';

const VISIVEIS = 3;
const INTERVALO_MS = 3500;

/** Carrossel de itens do próximo pregão: mostra 3 por vez, avança sozinho e volta ao início. */
export function CarrosselItens({ itens }: { itens: ItemListaPreviaDto[] }) {
  const [inicio, setInicio] = useState(0);

  useEffect(() => {
    if (itens.length <= VISIVEIS) return;
    const t = setInterval(() => setInicio((i) => (i + 1) % itens.length), INTERVALO_MS);
    return () => clearInterval(t);
  }, [itens.length]);

  if (!itens.length) return null;
  const visiveis = Array.from({ length: Math.min(VISIVEIS, itens.length) }, (_, i) => itens[(inicio + i) % itens.length]);

  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {visiveis.map((item, i) => (
        <div key={`${inicio}-${i}`} className="flex min-w-0 flex-col gap-1.5 rounded-xl bg-white p-2 text-preto">
          <div className="aspect-square w-full overflow-hidden rounded-lg bg-cinza-claro">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.foto && <img src={item.foto} alt="" className="h-full w-full object-cover" />}
          </div>
          <span className="truncate text-xs font-extrabold">{item.nome}</span>
          {item.subcategoria && <span className="truncate text-[10px] font-bold text-laranja-escuro">{item.subcategoria}</span>}
        </div>
      ))}
    </div>
  );
}
