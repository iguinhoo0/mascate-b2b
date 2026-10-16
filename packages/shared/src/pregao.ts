/** Parâmetros padrão do pregão. O admin pode ajustar por pregão. */
export const PREGAO_PADRAO = {
  duracaoLoteSegundos: 5 * 60,
  duracaoRepescagemSegundos: 2 * 60,
  maxLotesRepescagem: 10,
  maxLotesPrincipal: 20,
} as const;

/** Fuso usado para exibir datas. No banco tudo é UTC. */
export const FUSO_EXIBICAO = 'America/Sao_Paulo';

export interface SlotPlanejado {
  loteId: string;
  ordem: number;
  inicio: Date;
  fim: Date;
}

/**
 * Monta a linha do tempo do bloco principal: um slot por lote, na ordem dada,
 * começando em `inicio`, cada um com `duracaoSegundos`.
 */
export function planejarSlots(inicio: Date, loteIds: string[], duracaoSegundos: number): SlotPlanejado[] {
  if (duracaoSegundos <= 0) throw new Error('Duração do lote deve ser positiva');
  return loteIds.map((loteId, i) => {
    const ini = new Date(inicio.getTime() + i * duracaoSegundos * 1000);
    return { loteId, ordem: i + 1, inicio: ini, fim: new Date(ini.getTime() + duracaoSegundos * 1000) };
  });
}

/** Retorna o slot no palco no instante `agora` (início inclusivo, fim exclusivo). */
export function slotNoPalco<T extends { inicio: Date; fim: Date }>(slots: T[], agora: Date): T | undefined {
  const t = agora.getTime();
  return slots.find((s) => s.inicio.getTime() <= t && t < s.fim.getTime());
}
