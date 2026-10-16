import type { CategoriaDto, PregaoResumoDto } from '@mascate/shared';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/** A web nunca fala com o banco: tudo passa pela API. */
export async function buscarProximosPregoes(): Promise<PregaoResumoDto[]> {
  try {
    const res = await fetch(`${API_URL}/pregoes/proximos`, { next: { revalidate: 30 } });
    if (!res.ok) return [];
    return (await res.json()) as PregaoResumoDto[];
  } catch {
    // API fora do ar não pode derrubar a página inicial.
    return [];
  }
}

const fmtDataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatarInicio(iso: string) {
  return fmtDataHora.format(new Date(iso));
}

export async function buscarCategorias(): Promise<CategoriaDto[]> {
  try {
    const res = await fetch(`${API_URL}/categorias`, { next: { revalidate: 300 } });
    return res.ok ? ((await res.json()) as CategoriaDto[]) : [];
  } catch {
    return [];
  }
}

/** WhatsApp do Mascate (para vendedores), em formato internacional sem símbolos. */
export const WHATSAPP_MASCATE = process.env.NEXT_PUBLIC_WHATSAPP ?? '';
