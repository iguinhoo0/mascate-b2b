'use client';

/**
 * De onde veio o visitante (?origem= e ?convite= do link). Vale o primeiro toque por 30 dias:
 * quem chegou por uma campanha e se cadastrou dias depois continua contando para ela.
 * Um convite novo sempre vence (é a indicação mais direta).
 */
const CHAVE = 'mascate_origem';
const VALIDADE_MS = 30 * 86_400_000;

type Origem = { origem?: string; convite?: string; em: number };

const ORIGEM_OK = /^[a-z0-9_-]{1,60}$/;
const CONVITE_OK = /^[A-Za-z0-9]{1,20}$/;

function ler(): Origem | null {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const o = JSON.parse(bruto) as Origem;
    return typeof o.em === 'number' && Date.now() - o.em < VALIDADE_MS ? o : null;
  } catch {
    return null;
  }
}

export function guardarOrigem(busca: string) {
  const params = new URLSearchParams(busca);
  const origem = params.get('origem')?.trim().toLowerCase();
  const convite = params.get('convite')?.trim();
  const novaOrigem = origem && ORIGEM_OK.test(origem) ? origem : undefined;
  const novoConvite = convite && CONVITE_OK.test(convite) ? convite : undefined;
  if (!novaOrigem && !novoConvite) return;
  const atual = ler();
  if (atual && !novoConvite) return;
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ origem: novaOrigem ?? atual?.origem, convite: novoConvite, em: Date.now() }));
  } catch {
    // Navegador sem armazenamento: a origem só não é medida.
  }
}

/** Campos para mandar no cadastro e no avise-me. */
export function lerOrigem(): { origem?: string; convite?: string } {
  const o = ler();
  return o ? { origem: o.origem, convite: o.convite } : {};
}
