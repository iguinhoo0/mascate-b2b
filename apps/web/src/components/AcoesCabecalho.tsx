'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { UsuarioSessaoDto } from '@mascate/shared';
import { chamarApi } from '@/lib/cliente';

/**
 * Lado direito do cabeçalho das páginas públicas (home, /p/<id>). A página é estática,
 * então quem está logado é conferido no navegador: logado vê o atalho para a área dele.
 */
export function AcoesCabecalho() {
  const [usuario, setUsuario] = useState<UsuarioSessaoDto | null | undefined>(undefined);

  useEffect(() => {
    chamarApi<UsuarioSessaoDto>('/auth/eu').then(setUsuario).catch(() => setUsuario(null));
  }, []);

  if (usuario) {
    const admin = usuario.papel === 'admin';
    return (
      <div className="flex items-center gap-4 text-[15px] font-bold">
        <span className="hidden max-w-[180px] truncate md:inline">Olá, {usuario.nome.split(' ')[0]}</span>
        {!admin && <Link href="/meus-interesses" className="hidden no-underline sm:inline">Meus interesses</Link>}
        <Link href={admin ? '/admin' : '/pregoes'} className="rounded-[10px] bg-preto px-5 py-3 text-amarelo no-underline">
          {admin ? 'PAINEL ADMIN' : 'IR PARA OS PREGÕES'}
        </Link>
      </div>
    );
  }

  // Enquanto confere (undefined) mostra as ações de visitante, que são as mais comuns.
  return (
    <div className="flex items-center gap-5 text-[15px] font-bold">
      <Link href="/login" className="no-underline">Entrar</Link>
      <Link href="/cadastro" className="hidden rounded-[10px] bg-preto px-5 py-3 text-amarelo no-underline sm:inline">CADASTRAR EMPRESA</Link>
    </div>
  );
}
