import Link from 'next/link';
import { Wordmark } from './Wordmark';

export function CabecalhoAuth({ pergunta, link, rotulo }: { pergunta: string; link: string; rotulo: string }) {
  return (
    <header className="border-b border-preto">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8">
        <Wordmark />
        <span className="text-[15px] text-cinza">
          {pergunta}{' '}
          <Link href={link} className="font-bold text-preto underline">
            {rotulo}
          </Link>
        </span>
      </div>
    </header>
  );
}
