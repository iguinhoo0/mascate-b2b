/**
 * DTOs que a API devolve ao COMPRADOR.
 * Regra de anonimato: nenhum destes tipos pode ter dado do vendedor
 * (razão social, nome, CNPJ, contato, logo). Nunca devolva a entidade do Prisma.
 */

/**
 * Item da lista prévia do pregão: nome, subcategoria e foto, em ordem alfabética.
 * Preço e unidade só vêm preenchidos pra quem está logado (endpoint /pregoes/proximos/comprador);
 * na versão pública (home, link de divulgação) sempre chegam null.
 */
export interface ItemListaPreviaDto {
  nome: string;
  subcategoria: string | null;
  foto: string | null;
  precoUnitarioCentavos: number | null;
  unidade: string | null;
}

export interface PregaoResumoDto {
  id: string;
  categoriaId: string;
  categoria: string;
  inicio: string; // ISO UTC
  status: 'publicado' | 'ao_vivo' | 'repescagem' | 'encerrado';
  itens: ItemListaPreviaDto[];
}

/** Lote no palco, como o comprador vê. */
export interface LoteCompradorDto {
  nome: string;
  categoria: string;
  subcategoria: string | null;
  descricao: string;
  fotos: string[];
  precoUnitarioCentavos: number;
  unidade: string;
  quantidadeTotal: number;
  tipoMinimo: 'quantidade' | 'valor';
  quantidadeMinima: number | null;
  valorMinimoCentavos: number | null;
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
  categoria: string;
  inicio: string; // ISO UTC
  status: 'publicado' | 'ao_vivo' | 'repescagem' | 'encerrado';
  fase: 'principal' | 'repescagem' | null;
  slotId: string | null;
  slotInicio: string | null; // ISO UTC
  slotFim: string | null; // ISO UTC
  agoraServidor: string; // ISO UTC, para o cliente corrigir o relógio
  /** Posição do lote no palco dentro da fase (1 = primeiro) e total da fase. */
  posicao: number;
  totalFase: number;
  lotesRestantes: number;
  lote: LoteCompradorDto | null;
  jaDemonstrouInteresse: boolean;
  /** Comprador aprovado pode demonstrar interesse; pendente só assiste. */
  podeDemonstrarInteresse: boolean;
}

export interface MeuInteresseDto {
  id: string;
  lote: string;
  categoria: string;
  precoUnitarioCentavos: number;
  unidade: string;
  quantidade: number | null;
  observacao: string | null;
  pregaoInicio: string;
  situacao: StatusInteresseComprador;
  criadoEm: string;
}

export type StatusInteresseComprador = 'aguardando' | 'vendedor_vai_entrar_em_contato' | 'nao_seguiu';

// ───────────── Cadastro e sessão ─────────────

/** Resultado da consulta de CNPJ mostrado no passo 1 do cadastro. */
export interface CnpjConsultaDto {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  atividadePrincipal: string | null;
  cidade: string;
  uf: string;
  ativa: boolean;
  situacao: string;
}

export interface CategoriaDto {
  id: string;
  nome: string;
  ativa: boolean;
}

export interface UsuarioSessaoDto {
  nome: string;
  email: string;
  papel: 'comprador' | 'admin';
  empresa: {
    razaoSocial: string;
    nomeFantasia: string | null;
    status: 'pendente' | 'aprovada' | 'recusada';
    categoriaIds: string[];
  } | null;
}

/** Corpo de erro padrão da API. */
export interface ErroApiDto {
  mensagem: string;
  campos?: Record<string, string[]>;
  aguardarSegundos?: number;
}

// ───────────── Marketing ─────────────

/** Página pública do pregão (link das campanhas). Só o que a lista prévia já mostra. */
export interface PregaoPublicoDto extends PregaoResumoDto {
  fim: string | null; // ISO UTC, fim previsto do bloco principal
}

export interface ConviteDto {
  codigo: string;
  link: string;
  indicados: number;
}
