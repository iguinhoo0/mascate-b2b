import { Wordmark } from '@/components/Wordmark';

// TODO: texto definitivo (pendente no escopo, LGPD).
export default function Page() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10">
      <Wordmark />
      <h1 className="text-3xl">Política de privacidade</h1>
      <p className="text-cinza">Texto em elaboração.</p>
    </main>
  );
}
