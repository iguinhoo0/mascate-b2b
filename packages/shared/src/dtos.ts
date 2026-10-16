/**
 * DTOs que a API devolve ao COMPRADOR.
 * Regra de anonimato: nenhum destes tipos pode ter dado do vendedor
 * (razão social, nome, CNPJ, contato, logo). Nunca devolva a entidade do Prisma.
 */

/** Item da lista prévia do pregão: só nome e subcategoria, em ordem alfabética. */
export interface ItemListaPreviaDto {
  nome: string;
  subcategoria: string;
}

export interface PregaoResumoDto {
  id: string;
  categoria: string;
  inicio: string; // ISO UTC
  status: 'publicado' | 'ao_vivo' | 'repescagem' | 'encerrado';
  itens: ItemListaPreviaDto[];
}

/** Lote no palco, como o comprador vê. */
export interface LoteCompradorDto {
  nome: string;
  subcategoria: string;
  descricao: string;
  fotos: string[];
  precoUnitarioCentavos: number;
  unidade: string;
  quantidadeTotal: number;
  quantidadeMinima: number;
  formasPagamento: string[];
  frete: string;
  cidadeOrigem: string;
  ufOrigem: string;
  disponibilidade: string;
  validade: string | null;
  conservacao: string | null;
  registroSanitario: string | null;
  marca: string | null;
}

export interface SalaEstadoDto {
  pregaoId: string;
  fase: 'principal' | 'repescagem';
  slotId: string | null;
  slotFim: string | null; // ISO UTC
  agoraServidor: string; // ISO UTC, para o cliente corrigir o relógio
  lotesRestantes: number;
  lote: LoteCompradorDto | null;
  jaDemonstrouInteresse: boolean;
}

export type StatusInteresseComprador = 'aguardando' | 'vendedor_vai_entrar_em_contato' | 'nao_seguiu';
