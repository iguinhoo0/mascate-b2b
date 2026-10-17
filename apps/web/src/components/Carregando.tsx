/** Spinner laranja do site. `tamanho` em px. */
export function Spinner({ tamanho = 18, className = '' }: { tamanho?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-laranja border-t-transparent ${className}`}
      style={{ width: tamanho, height: tamanho, borderWidth: Math.max(2, Math.round(tamanho / 8)) }}
    />
  );
}

/** Carregamento de tela inteira: cobre a página com o spinner laranja no centro. */
export function CarregandoTela({ rotulo = 'Carregando' }: { rotulo?: string }) {
  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-[2px]">
      <Spinner tamanho={56} />
      <span className="sr-only">{rotulo}</span>
    </div>
  );
}
