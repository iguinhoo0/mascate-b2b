import { urlDaFoto } from '../arquivos/armazenamento.service';
import type { ItemListaPreviaDto } from '@mascate/shared';

/**
 * Lista prévia do pregão: nome do produto, subcategoria e foto (sem logo/contato
 * do vendedor, já garantido na aprovação do lote), em ordem alfabética, para não
 * revelar a ordem de entrada nem o vendedor. `comPreco` só é true no endpoint
 * autenticado (/pregoes/proximos/comprador) — a versão pública nunca leva preço.
 */
export function montarListaPrevia(
  lotes: { nome: string; subcategoria: { nome: string } | null; fotos: { url: string }[]; precoUnitarioCentavos: number; unidade: string }[],
  comPreco = false,
): ItemListaPreviaDto[] {
  return lotes
    .map((l) => ({
      nome: l.nome,
      subcategoria: l.subcategoria?.nome ?? null,
      foto: l.fotos[0] ? urlDaFoto(l.fotos[0].url) : null,
      precoUnitarioCentavos: comPreco ? l.precoUnitarioCentavos : null,
      unidade: comPreco ? l.unidade : null,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
