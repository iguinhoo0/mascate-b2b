import Link from 'next/link';
import { Wordmark } from './Wordmark';

export const CONTATO_EMAIL = process.env.NEXT_PUBLIC_CONTATO_EMAIL || '[e-mail de contato]';
export const RESPONSAVEL = process.env.NEXT_PUBLIC_RESPONSAVEL || '[nome completo do responsável]';

export function PaginaLegal({ titulo, atualizado, children }: { titulo: string; atualizado: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10">
      <Wordmark />
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl">{titulo}</h1>
        <p className="text-sm text-cinza">Última atualização: {atualizado}</p>
      </div>
      <article className="flex flex-col gap-4 leading-relaxed [&_h2]:mt-4 [&_h2]:text-lg [&_li]:ml-5 [&_li]:list-disc">{children}</article>
      <nav className="flex gap-4 border-t border-cinza-claro pt-4 text-sm font-bold">
        <Link href="/termos">Termos de uso</Link>
        <Link href="/privacidade">Privacidade</Link>
        <Link href="/">Início</Link>
      </nav>
    </main>
  );
}
