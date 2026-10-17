'use client';

import { useEffect } from 'react';
import { guardarOrigem } from '@/lib/origem';

/** Guarda ?origem= e ?convite= da primeira visita (ver lib/origem.ts). Não desenha nada. */
export function CapturaOrigem() {
  useEffect(() => {
    guardarOrigem(window.location.search);
  }, []);
  return null;
}
