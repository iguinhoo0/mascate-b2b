import { Wordmark } from './Wordmark';

/** Placeholder das telas ainda não implementadas. */
export function EmConstrucao({ titulo, mockup }: { titulo: string; mockup: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10">
      <Wordmark />
      <h1 className="text-3xl">{titulo}</h1>
      <p className="text-cinza">
        Tela ainda não implementada. Referência visual: <code>docs/mockups/{mockup}</code>.
      </p>
    </main>
  );
}
