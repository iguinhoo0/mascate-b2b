import { z } from 'zod';
import { cnpjSchema, whatsappSchema } from './schemas';

// ───────────── Admin · empresas ─────────────

export const DISPOSICOES_PAGAR = ['sim', 'nao', 'talvez'] as const;

/** Vendedor cadastrado pelo admin (não tem login no MVP). */
export const cadastroVendedorSchema = z.object({
  cnpj: cnpjSchema,
  contatoNome: z.string().trim().min(2, 'Informe o nome do contato'),
  whatsapp: whatsappSchema,
  contatoEmail: z.string().trim().toLowerCase().email('E-mail inválido').optional().or(z.literal('')),
  disposicaoPagar: z.enum(DISPOSICOES_PAGAR).nullable().optional(),
  notasAdmin: z.string().trim().max(2000).optional(),
});
export type CadastroVendedor = z.infer<typeof cadastroVendedorSchema>;

export const atualizarEmpresaSchema = z.object({
  status: z.enum(['pendente', 'aprovada', 'recusada']).optional(),
  contatoNome: z.string().trim().min(2).optional(),
  whatsapp: whatsappSchema.optional(),
  contatoEmail: z.string().trim().toLowerCase().email('E-mail inválido').optional().or(z.literal('')),
  disposicaoPagar: z.enum(DISPOSICOES_PAGAR).nullable().optional(),
  notasAdmin: z.string().trim().max(2000).optional(),
});
export type AtualizarEmpresa = z.infer<typeof atualizarEmpresaSchema>;

export interface EmpresaAdminDto {
  id: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  atividadePrincipal: string | null;
  cidade: string;
  uf: string;
  porte: string | null;
  papel: 'comprador' | 'vendedor';
  status: 'pendente' | 'aprovada' | 'recusada';
  contatoNome: string | null;
  contatoEmail: string | null;
  whatsapp: string | null;
  disposicaoPagar: 'sim' | 'nao' | 'talvez' | null;
  notasAdmin: string | null;
  categorias: string[];
  criadaEm: string;
  aprovadaEm: string | null;
  ultimoLogin: string | null;
  lotes: number;
  origem: string | null;
  indicadoPor: string | null;
}

export interface ContagemAdminDto {
  compradoresPendentes: number;
  interessesAguardando: number;
}

// ───────────── Formatação comum ─────────────

export function formatarCnpj(cnpj: string): string {
  const c = cnpj.toUpperCase().replace(/[^0-9A-Z]/g, '');
  return c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : cnpj;
}

export function formatarTelefone(tel: string): string {
  const d = tel.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return tel;
}

/** Link do WhatsApp com mensagem pronta (o admin envia manualmente). */
export function linkWhatsapp(tel: string, mensagem: string): string {
  let d = tel.replace(/\D/g, '');
  if (d.length <= 11) d = `55${d}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(mensagem)}`;
}

// ───────────── Admin · pregões ─────────────

export const pregaoSchema = z.object({
  categoriaId: z.string().min(1, 'Escolha a categoria'),
  titulo: z.string().trim().max(80).nullable().optional(),
  /** ISO em UTC. */
  inicio: z.string().datetime({ offset: true, message: 'Data e hora inválidas' }),
  duracaoLoteSegundos: z.number().int().min(60).max(1800).default(300),
  duracaoRepescagemSegundos: z.number().int().min(30).max(900).default(120),
  maxLotesRepescagem: z.number().int().min(0).max(20).default(10),
  loteIds: z.array(z.string()).max(20, 'No máximo 20 lotes por pregão'),
});
export type PregaoEntrada = z.infer<typeof pregaoSchema>;

export interface SlotAdminDto {
  id: string;
  fase: 'principal' | 'repescagem';
  ordem: number;
  inicio: string;
  fim: string;
  lote: { id: string; nome: string; subcategoria: string | null; vendedorId: string; vendedor: string };
  interesses: number;
}

export interface PregaoAdminDto {
  id: string;
  categoria: { id: string; nome: string };
  titulo: string | null;
  inicio: string;
  fimPrincipal: string | null;
  status: 'rascunho' | 'publicado' | 'ao_vivo' | 'repescagem' | 'encerrado';
  duracaoLoteSegundos: number;
  duracaoRepescagemSegundos: number;
  maxLotesRepescagem: number;
  slots: SlotAdminDto[];
  interesses: number;
  presentes: number;
}
