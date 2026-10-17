'use client';

import { useEffect } from 'react';
import { chamarApi } from '@/lib/cliente';

const INTERVALO_MS = 5 * 60_000;

/**
 * Confere a sessão ao voltar para a aba e a cada 5 minutos. Se ela venceu ou foi derrubada
 * (ex.: comprador recusado), `chamarApi` recebe 401 e leva para o login. Não desenha nada.
 */
export function VigiaSessao() {
  useEffect(() => {
    const conferir = () => {
      if (document.visibilityState === 'visible') chamarApi('/auth/eu').catch(() => undefined);
    };
    const t = setInterval(conferir, INTERVALO_MS);
    document.addEventListener('visibilitychange', conferir);
    window.addEventListener('focus', conferir);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', conferir);
      window.removeEventListener('focus', conferir);
    };
  }, []);
  return null;
}
