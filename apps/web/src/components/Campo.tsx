import type { ComponentProps } from 'react';

type Props = ComponentProps<'input'> & { rotulo: string; erro?: string; destaque?: boolean };

/** Campo de formulário com rótulo e mensagem de erro, no padrão dos mockups. */
export function Campo({ rotulo, erro, destaque, id, className, ...resto }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {rotulo}
      </label>
      <input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={`h-[52px] rounded-xl bg-white px-3.5 text-base text-preto outline-none focus:border-laranja ${
          destaque ? 'border-[3px] text-[17px] font-bold' : 'border'
        } ${erro ? 'border-laranja-escuro' : 'border-preto'} ${className ?? ''}`}
        {...resto}
      />
      {erro && (
        <span id={`${id}-erro`} className="text-sm font-semibold text-laranja-escuro">
          {erro}
        </span>
      )}
    </div>
  );
}

export function AvisoErro({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-xl border-2 border-laranja-escuro bg-[#FFF1EB] px-4 py-3 text-sm font-semibold text-preto">
      {children}
    </div>
  );
}

export function Check() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C2410C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}
