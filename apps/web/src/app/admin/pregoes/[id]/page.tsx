'use client';

import { use, useEffect, useState } from 'react';
import type { PregaoAdminDto } from '@mascate/shared';
import { AvisoErro } from '@/components/Campo';
import { ErroApi, chamarApi } from '@/lib/cliente';
import { MontarPregao } from '../MontarPregao';
import { CarregandoTela } from '@/components/Carregando';

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [pregao, setPregao] = useState<PregaoAdminDto | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    chamarApi<PregaoAdminDto>(`/admin/pregoes/${id}`)
      .then(setPregao)
      .catch((e) => setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar.'));
  }, [id]);

  if (erro) return <AvisoErro>{erro}</AvisoErro>;
  if (!pregao) return <CarregandoTela />;
  return <MontarPregao key={pregao.id} pregao={pregao} />;
}
