/**
 * Faixas de preço do lead pelo valor total do lote (hipótese a validar).
 * No MVP o lead é gratuito: o preço só é calculado e exibido no admin.
 * Todos os valores em centavos.
 */
export const FAIXAS_LEAD = [
  { ateCentavos: 10_000_00, precoCentavos: 29_00 },
  { ateCentavos: 50_000_00, precoCentavos: 79_00 },
  { ateCentavos: 200_000_00, precoCentavos: 149_00 },
  { ateCentavos: Number.POSITIVE_INFINITY, precoCentavos: 249_00 },
] as const;

/** Valor total do lote em centavos (preço unitário × quantidade total). */
export function valorTotalLoteCentavos(precoUnitarioCentavos: number, quantidadeTotal: number): number {
  return precoUnitarioCentavos * quantidadeTotal;
}

/** Preço do lead, em centavos, para um lote com o valor total informado. */
export function precoLeadCentavos(valorTotalCentavos: number): number {
  if (!Number.isFinite(valorTotalCentavos) || valorTotalCentavos < 0) {
    throw new Error('Valor total do lote inválido');
  }
  const faixa = FAIXAS_LEAD.find((f) => valorTotalCentavos <= f.ateCentavos);
  return faixa!.precoCentavos;
}
