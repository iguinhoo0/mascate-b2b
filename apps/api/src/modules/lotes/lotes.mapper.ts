import { urlDaFoto } from '../arquivos/armazenamento.service';
import { precoLeadCentavos, valorTotalLoteCentavos, type LoteAdminDto } from '@mascate/shared';

export const selectLoteAdmin = {
  id: true,
  status: true,
  vendedor: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
  categoria: { select: { id: true, nome: true } },
  subcategoria: { select: { id: true, nome: true } },
  nome: true,
  marca: true,
  descricao: true,
  precoUnitarioCentavos: true,
  unidade: true,
  quantidadeTotal: true,
  tipoMinimo: true,
  quantidadeMinima: true,
  valorMinimoCentavos: true,
  formasPagamento: true,
  frete: true,
  cidadeOrigem: true,
  ufOrigem: true,
  disponibilidade: true,
  validade: true,
  conservacao: true,
  registroSanitario: true,
  criadoEm: true,
  fotos: { select: { id: true, url: true, ordem: true }, orderBy: { ordem: 'asc' } },
  _count: { select: { slots: true } },
} as const;

type LoteSelecionado = Omit<LoteAdminDto, 'vendedor' | 'validade' | 'criadoEm' | 'valorTotalCentavos' | 'precoLeadCentavos' | 'vezesEmPregao'> & {
  vendedor: { id: string; razaoSocial: string; nomeFantasia: string | null };
  validade: Date | null;
  criadoEm: Date;
  _count: { slots: number };
};

/** Data → "AAAA-MM" (validade é guardada como o 1º dia do mês em UTC). */
export function validadeParaTexto(d: Date | null): string | null {
  return d ? d.toISOString().slice(0, 7) : null;
}

export function textoParaValidade(t: string | null | undefined): Date | null {
  return t ? new Date(`${t}-01T00:00:00Z`) : null;
}

export function paraLoteAdminDto(l: LoteSelecionado): LoteAdminDto {
  const valorTotal = valorTotalLoteCentavos(l.precoUnitarioCentavos, l.quantidadeTotal);
  const { _count, vendedor, ...resto } = l;
  return {
    ...resto,
    fotos: l.fotos.map((f) => ({ ...f, url: urlDaFoto(f.url) })),
    vendedor: { id: vendedor.id, nome: vendedor.nomeFantasia ?? vendedor.razaoSocial },
    validade: validadeParaTexto(l.validade),
    criadoEm: l.criadoEm.toISOString(),
    valorTotalCentavos: valorTotal,
    precoLeadCentavos: precoLeadCentavos(valorTotal),
    vezesEmPregao: _count.slots,
  };
}
