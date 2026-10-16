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
}

export interface ContagemAdminDto {
  compradoresPendentes: number;
  interessesAguardando: number;
}

// ───────────── Formatação comum ─────────────

export function formatarCnpj(cnpj: string): string {
  const d = cnpj.replace(/\D/g, '');
  return d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : cnpj;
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
