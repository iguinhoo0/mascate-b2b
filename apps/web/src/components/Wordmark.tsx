import Image from 'next/image';
import Link from 'next/link';

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-xl text-preto no-underline">
      <Image src="/simbolo.png" alt="" width={32} height={32} priority />
      <span>
        MASCATE <span className="bg-preto px-1.5 text-amarelo">B2B</span>
      </span>
    </Link>
  );
}
