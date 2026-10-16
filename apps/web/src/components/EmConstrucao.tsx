import { Wordmark } from './Wordmark';

/** Placeholder das telas ainda não implementadas. */
export function EmConstrucao({ titulo, mockup, semLogo }: { titulo: string; mockup: string; semLogo?: boolean }) {
  return (
    <div className={semLogo ? 'flex flex-col gap-4' : 'mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10'}>
      {!semLogo && <Wordmark />}
      <h1 className="text-3xl">{titulo}</h1>
      <p className="text-cinza">
        Tela ainda não implementada. Referência visual: <code>docs/mockups/{mockup}</code>.
      </p>
    </div>
  );
}
