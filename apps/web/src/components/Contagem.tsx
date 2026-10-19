'use client';

import { useEffect, useState } from 'react';

/** Contagem regressiva HH:MM:SS com os segundos em laranja (estilo da landing). */
export function Contagem({ ate, className, aoZerar }: { ate: string; className?: string; aoZerar?: React.ReactNode }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = agora === null ? null : new Date(ate).getTime() - agora;
  if (ms !== null && ms <= 0) return <>{aoZerar ?? <span className={className}>AO VIVO</span>}</>;
  // Com mais de 1 dia pela frente, mostra em dias; HH:MM:SS fica só pra última reta.
  if (ms !== null && ms > 86_400_000) {
    const dias = Math.floor(ms / 86_400_000);
    return (
      <span className={`tabular-nums ${className ?? ''}`} aria-label={`Começa em ${dias} dia${dias > 1 ? 's' : ''}`} suppressHydrationWarning>
        {dias} DIA{dias > 1 ? 'S' : ''}
      </span>
    );
  }
  const s = ms === null ? 0 : Math.floor(ms / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  const hh = p(Math.floor(s / 3600));
  const mm = p(Math.floor((s % 3600) / 60));
  const ss = p(s % 60);
  return (
    <span className={`tabular-nums ${className ?? ''}`} aria-label={`Começa em ${hh} horas, ${mm} minutos e ${ss} segundos`} suppressHydrationWarning>
      {ms === null ? '--:--:' : `${hh}:${mm}:`}
      <span className="text-laranja">{ms === null ? '--' : ss}</span>
    </span>
  );
}
