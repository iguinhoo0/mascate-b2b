import { z } from 'zod';

export const FRETES = ['CIF', 'FOB', 'a_combinar'] as const;
export const CONSERVACOES = ['seco', 'refrigerado', 'congelado'] as const;
export const STATUS_LOTE = ['rascunho', 'aprovado', 'arquivado'] as const;
export const TIPOS_MINIMO = ['quantidade', 'valor'] as const;
export type TipoMinimo = (typeof TIPOS_MINIMO)[number];
export const MAX_FOTOS_LOTE = 5;

export const ROTULO_FRETE: Record<(typeof FRETES)[number], string> = {
  CIF: 'CIF',
  FOB: 'FOB',
  a_combinar: 'A combinar',
};
export const ROTULO_CONSERVACAO: Record<(typeof CONSERVACOES)[number], string> = {
  seco: 'Seco',
  refrigerado: 'Refrigerado',
  congelado: 'Congelado',
};

const texto = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max);

/** Lote cadastrado ou editado pelo admin. */
export const loteSchema = z
  .object({
    vendedorId: z.string().min(1, 'Escolha o vendedor'),
    categoriaId: z.string().min(1, 'Escolha a categoria'),
    subcategoriaId: z.string().nullable().optional(),
    nome: texto(3, 120, 'Informe o nome do produto'),
    marca: z.string().trim().max(80).nullable().optional(),
    descricao: texto(10, 2000, 'Descreva o lote (mínimo 10 caracteres)'),
    precoUnitarioCentavos: z.number().int().positive('Informe o preço').max(2_000_000_000, 'Preço acima do permitido'),
    unidade: texto(1, 60, 'Informe a unidade de venda'),
    quantidadeTotal: z.number().int().positive('Informe a quantidade do lote').max(100_000_000, 'Quantidade acima do permitido'),
    /** Pedido mínimo em quantidade (unidades de venda) ou em valor (R$). */
    tipoMinimo: z.enum(TIPOS_MINIMO).default('quantidade'),
    quantidadeMinima: z.number().int().positive('Informe o pedido mínimo').max(100_000_000, 'Quantidade acima do permitido').nullable().optional(),
    valorMinimoCentavos: z.number().int().positive('Informe o valor mínimo').max(2_000_000_000_00, 'Valor acima do permitido').nullable().optional(),
    formasPagamento: z.array(z.string().trim().min(1).max(120)).min(1, 'Informe o pagamento').max(10),
    frete: z.enum(FRETES),
    cidadeOrigem: texto(2, 80, 'Informe a cidade de origem'),
    ufOrigem: z.string().trim().toUpperCase().length(2, 'UF com 2 letras'),
    disponibilidade: texto(2, 80, 'Informe a disponibilidade'),
    /** Mês/ano no formato AAAA-MM. */
    validade: z
      .string()
      .regex(/^\d{4}-\d{2}$/, 'Validade no formato mês/ano')
      .nullable()
      .optional(),
    conservacao: z.enum(CONSERVACOES).nullable().optional(),
    registroSanitario: z.string().trim().max(80).nullable().optional(),
    status: z.enum(STATUS_LOTE).default('rascunho'),
  })
  .superRefine((l, ctx) => {
    // Pedido mínimo é opcional: só valida quando o admin informa um valor.
    if (l.tipoMinimo === 'quantidade') {
      if (l.quantidadeMinima != null && l.quantidadeMinima > l.quantidadeTotal)
        ctx.addIssue({ code: 'custom', message: 'O pedido mínimo não pode ser maior que o lote', path: ['quantidadeMinima'] });
    } else {
      if (l.valorMinimoCentavos != null && l.valorMinimoCentavos > l.precoUnitarioCentavos * l.quantidadeTotal)
        ctx.addIssue({ code: 'custom', message: 'O valor mínimo não pode ser maior que o valor do lote', path: ['valorMinimoCentavos'] });
    }
  })
  // Guarda só o campo do tipo escolhido.
  .transform((l) => ({
    ...l,
    quantidadeMinima: l.tipoMinimo === 'quantidade' ? (l.quantidadeMinima ?? null) : null,
    valorMinimoCentavos: l.tipoMinimo === 'valor' ? (l.valorMinimoCentavos ?? null) : null,
  }));
export type LoteEntrada = z.infer<typeof loteSchema>;

export interface LoteFotoDto {
  id: string;
  url: string;
  ordem: number;
}

export interface LoteAdminDto {
  id: string;
  status: (typeof STATUS_LOTE)[number];
  vendedor: { id: string; nome: string };
  categoria: { id: string; nome: string };
  subcategoria: { id: string; nome: string } | null;
  nome: string;
  marca: string | null;
  descricao: string;
  precoUnitarioCentavos: number;
  unidade: string;
  quantidadeTotal: number;
  tipoMinimo: TipoMinimo;
  quantidadeMinima: number | null;
  valorMinimoCentavos: number | null;
  formasPagamento: string[];
  frete: (typeof FRETES)[number];
  cidadeOrigem: string;
  ufOrigem: string;
  disponibilidade: string;
  validade: string | null; // AAAA-MM
  conservacao: (typeof CONSERVACOES)[number] | null;
  registroSanitario: string | null;
  fotos: LoteFotoDto[];
  valorTotalCentavos: number;
  precoLeadCentavos: number;
  vezesEmPregao: number;
  criadoEm: string;
}

export interface CategoriaComSubDto {
  id: string;
  nome: string;
  ativa: boolean;
  subcategorias: { id: string; nome: string }[];
}

// ───────────── Dinheiro ─────────────

const fmtReais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarCentavos(centavos: number): string {
  return fmtReais.format(centavos / 100);
}

/** "R$ 2,89", "2,89", "1.234,5" → centavos. Retorna null se não for um valor. */
export function lerReaisEmCentavos(texto: string): number | null {
  const limpo = texto.replace(/[R$\s]/g, '');
  if (!limpo) return null;
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  if (!/^\d+(\.\d{0,2})?$/.test(normal)) return null;
  return Math.round(Number(normal) * 100);
}

/** Máscara de preço: cada dígito digitado entra como centavo, formatando "R$ 1.234,56" em tempo real. */
export function mascararReais(digitado: string): string {
  const digitos = digitado.replace(/\D/g, '');
  return digitos ? formatarCentavos(Number(digitos)) : '';
}

// ───────────── Anonimato ─────────────

const PADROES_CONTATO: { padrao: RegExp; motivo: string }[] = [
  { padrao: /[\w.+-]+@[\w-]+\.[\w.]+/i, motivo: 'e-mail' },
  { padrao: /(https?:\/\/|www\.)\S+|\b[\w-]+\.(com|net|org)(\.br)?\b/i, motivo: 'site' },
  { padrao: /(\(?\d{2}\)?\s?)?9?\d{4}[-\s]?\d{4}\b/, motivo: 'telefone' },
  { padrao: /@[a-z0-9_.]{3,}/i, motivo: 'rede social' },
  { padrao: /\bwhats(app)?\b|\bzap\b|\bligue\b|\bchame\b/i, motivo: 'pedido de contato' },
];

/**
 * Procura no texto algo que identifique ou dê contato do vendedor.
 * `nomesVendedor`: razão social e nome fantasia, para detectar o nome da empresa.
 */
export function alertasAnonimato(texto: string, nomesVendedor: (string | null | undefined)[] = []): string[] {
  const achados = new Set<string>();
  for (const { padrao, motivo } of PADROES_CONTATO) if (padrao.test(texto)) achados.add(motivo);
  const normal = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '');
  const t = normal(texto);
  const genericos = new Set(['ltda', 'me', 'eireli', 'sa', 'epp', 'comercio', 'industria', 'distribuidora', 'de', 'do', 'da', 'e', 'alimentos']);
  for (const nome of nomesVendedor) {
    if (!nome) continue;
    const palavras = normal(nome)
      .split(/[^a-z0-9]+/)
      .filter((p) => p.length >= 4 && !genericos.has(p));
    if (palavras.some((p) => new RegExp(`\\b${p}\\b`).test(t))) achados.add('nome do vendedor');
  }
  return [...achados];
}

const fmtInt = new Intl.NumberFormat('pt-BR');

/** Texto do pedido mínimo: "50 caixas" ou "R$ 5.000,00 em compras". */
export function descreverMinimo(l: {
  tipoMinimo: TipoMinimo;
  quantidadeMinima: number | null;
  valorMinimoCentavos: number | null;
  unidade?: string;
}): string {
  if (l.tipoMinimo === 'valor') return l.valorMinimoCentavos ? `${formatarCentavos(l.valorMinimoCentavos)} em compras` : '—';
  return l.quantidadeMinima ? `${fmtInt.format(l.quantidadeMinima)}${l.unidade ? ` × ${l.unidade}` : ''}` : '—';
}
