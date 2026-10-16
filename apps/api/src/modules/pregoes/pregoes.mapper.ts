import type { ItemListaPreviaDto } from '@mascate/shared';

/**
 * Lista prévia do pregão: só nome do produto e subcategoria, em ordem
 * alfabética, para não revelar a ordem de entrada nem o vendedor.
 */
export function montarListaPrevia(
  lotes: { nome: string; subcategoria: { nome: string } | null }[],
): ItemListaPreviaDto[] {
  return lotes
    .map((l) => ({ nome: l.nome, subcategoria: l.subcategoria?.nome ?? null }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
