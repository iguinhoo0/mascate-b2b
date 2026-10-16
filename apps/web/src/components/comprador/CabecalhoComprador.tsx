'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { UsuarioSessaoDto } from '@mascate/shared';
import { Wordmark } from '@/components/Wordmark';
import { chamarApi } from '@/lib/cliente';

const links = [
  { href: '/pregoes', rotulo: 'Pregões' },
  { href: '/meus-interesses', rotulo: 'Meus interesses' },
];

export function CabecalhoComprador({ usuario }: { usuario: UsuarioSessaoDto }) {
  const pathname = usePathname();
  const router = useRouter();
  // A sala tem barra própria (tela cheia).
  if (pathname.startsWith('/sala/')) return null;

  async function sair() {
    await chamarApi('/auth/sair', { method: 'POST' }).catch(() => undefined);
    router.push('/');
    router.refresh();
  }

  const empresa = usuario.empresa?.nomeFantasia ?? usuario.empresa?.razaoSocial ?? usuario.nome;
  return (
    <>
      <header className="border-b border-preto">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-3 md:px-8 md:pt-0">
          <div className="flex items-center gap-8">
            <Wordmark />
            <nav aria-label="Comprador" className="hidden gap-6 md:flex">
              {links.map((l) => {
                const ativo = pathname.startsWith(l.href);
                return (
                  <Link key={l.href} href={l.href} aria-current={ativo ? 'page' : undefined} className={`border-b-[3px] py-5 text-[15px] font-bold no-underline ${ativo ? 'border-laranja text-preto' : 'border-transparent text-cinza'}`}>
                    {l.rotulo}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="max-w-[180px] truncate font-bold">{empresa}</span>
            <button type="button" onClick={sair} className="text-cinza underline">Sair</button>
          </div>
          <nav aria-label="Comprador" className="flex w-full gap-6 md:hidden">
            {links.map((l) => {
              const ativo = pathname.startsWith(l.href);
              return (
                <Link key={l.href} href={l.href} aria-current={ativo ? 'page' : undefined} className={`border-b-[3px] py-3 text-[15px] font-bold no-underline ${ativo ? 'border-laranja text-preto' : 'border-transparent text-cinza'}`}>
                  {l.rotulo}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      {usuario.empresa?.status === 'pendente' && (
        <div className="bg-amarelo px-4 py-2.5 text-center text-sm font-semibold">
          Seu cadastro está em análise. Você já pode assistir aos pregões e vai poder demonstrar interesse assim que for aprovado.
        </div>
      )}
      {usuario.empresa?.status === 'recusada' && (
        <div className="bg-cinza-claro px-4 py-2.5 text-center text-sm font-semibold">
          Não conseguimos aprovar seu cadastro. Fale com a gente pelo WhatsApp para entender.
        </div>
      )}
    </>
  );
}
