'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ContagemAdminDto } from '@mascate/shared';
import { chamarApi } from '@/lib/cliente';

export const EVENTO_CONTAGEM = 'mascate:contagem';

/** Pede ao menu para recarregar os números (badges). */
export function atualizarContagem() {
  window.dispatchEvent(new Event(EVENTO_CONTAGEM));
}

const itens = [
  { href: '/admin', rotulo: 'Métricas', exato: true },
  { href: '/admin/pregoes', rotulo: 'Pregões' },
  { href: '/admin/interesses', rotulo: 'Interesses', contagem: 'interessesAguardando' as const, cor: 'bg-laranja' },
  { href: '/admin/lotes', rotulo: 'Lotes' },
  { href: '/admin/empresas', rotulo: 'Empresas', contagem: 'compradoresPendentes' as const, cor: 'bg-amarelo' },
];

export function MenuAdmin({ nome }: { nome: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [contagem, setContagem] = useState<ContagemAdminDto | null>(null);

  useEffect(() => {
    const atualizar = () => {
      chamarApi<ContagemAdminDto>('/admin/contagem').then(setContagem).catch(() => undefined);
    };
    atualizar();
    // As telas do admin disparam este evento depois de aprovar, aceitar etc.
    window.addEventListener(EVENTO_CONTAGEM, atualizar);
    return () => window.removeEventListener(EVENTO_CONTAGEM, atualizar);
  }, [pathname]);

  async function sair() {
    await chamarApi('/auth/sair', { method: 'POST' }).catch(() => undefined);
    router.push('/login');
    router.refresh();
  }

  return (
    <aside className="flex w-full flex-col gap-6 bg-preto px-4 py-5 text-white md:sticky md:top-0 md:h-screen md:w-[240px] md:shrink-0 md:py-6">
      <div className="flex items-center gap-2.5 px-2">
        <Image src="/simbolo-claro.png" alt="Mascate" width={80} height={40} className="h-[22px] w-auto" />
        <span className="text-xs font-extrabold tracking-[0.08em] text-amarelo">ADMIN</span>
      </div>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto text-[15px] font-bold md:flex-col">
        {itens.map((i) => {
          const ativo = i.exato ? pathname === i.href : pathname.startsWith(i.href);
          const n = i.contagem && contagem ? contagem[i.contagem] : 0;
          return (
            <Link
              key={i.href}
              href={i.href}
              aria-current={ativo ? 'page' : undefined}
              className={`flex shrink-0 items-center justify-between gap-3 rounded-[10px] px-3 py-3 no-underline ${
                ativo ? 'bg-grafite text-white' : 'text-[#E5E5E5] hover:bg-grafite/60'
              }`}
            >
              {i.rotulo}
              {n > 0 && <span className={`rounded-full px-2 py-0.5 text-xs text-preto ${i.cor}`}>{n}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto hidden flex-col gap-2 px-2 text-sm text-[#CCC] md:flex">
        <span>{nome}</span>
        <button type="button" onClick={sair} className="self-start font-bold text-white underline">
          Sair
        </button>
      </div>
    </aside>
  );
}
