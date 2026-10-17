'use client';

import { use, useEffect, useState } from 'react';
import type { LoteAdminDto } from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { LoteForm } from '../LoteForm';
import { CarregandoTela } from '@/components/Carregando';

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [lote, setLote] = useState<LoteAdminDto | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    chamarApi<LoteAdminDto>(`/admin/lotes/${id}`)
      .then(setLote)
      .catch((e) => setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar.'));
  }, [id]);

  if (erro) return <AvisoErro>{erro}</AvisoErro>;
  if (!lote) return <CarregandoTela />;
  return <LoteForm lote={lote} />;
}
