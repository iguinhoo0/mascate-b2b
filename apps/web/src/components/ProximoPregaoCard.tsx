'use client';

import { useEffect, useState } from 'react';
import type { PregaoResumoDto } from '@mascate/shared';
import { chamarApi } from '@/lib/cliente';

const fmt = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

function contagem(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

/** Bloco preto "Próximo pregão" com contagem regressiva. */
export function ProximoPregaoCard() {
  const [pregao, setPregao] = useState<PregaoResumoDto | null>(null);
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    chamarApi<PregaoResumoDto[]>('/pregoes/proximos')
      .then((l) => setPregao(l[0] ?? null))
      .catch(() => setPregao(null));
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const inicio = pregao ? new Date(pregao.inicio).getTime() : 0;
  return (
    <div className="flex items-center justify-between gap-3 rounded-[14px] bg-preto p-[18px] text-white">
      <div>
        <div className="text-xs font-extrabold tracking-[0.08em] text-amarelo">PRÓXIMO PREGÃO</div>
        <div className="font-display text-xl">
          {pregao ? `${fmt.format(new Date(pregao.inicio))} · ${pregao.itens.length} lotes` : 'Em breve'}
        </div>
      </div>
      {pregao && inicio > agora && (
        <span className="text-xl font-extrabold tabular-nums text-amarelo">{contagem(inicio - agora)}</span>
      )}
      {pregao && inicio <= agora && <span className="font-extrabold text-amarelo">AO VIVO</span>}
    </div>
  );
}
