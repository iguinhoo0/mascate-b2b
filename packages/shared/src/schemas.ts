import { z } from 'zod';

// Mensagens de validação padrão em português.
z.config(z.locales.pt());

const somenteDigitos = (v: string) => v.replace(/\D/g, '');

/** CNPJ sem pontuação, em maiúsculas. Aceita o formato alfanumérico (a partir de julho/2026). */
export const limparCnpj = (v: string) => v.toUpperCase().replace(/[^0-9A-Z]/g, '');

/**
 * Confere os dígitos verificadores do CNPJ (módulo 11). No CNPJ alfanumérico cada
 * caractere vale o código ASCII menos 48 (0–9 continuam 0–9; A = 17, B = 18...).
 */
export function cnpjValido(bruto: string): boolean {
  const c = limparCnpj(bruto);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c) || /^(\d)\1{13}$/.test(c)) return false;
  const valores = [...c].map((ch) => ch.charCodeAt(0) - 48);
  const dv = (n: number) => {
    let soma = 0;
    let peso = 2;
    for (let i = n - 1; i >= 0; i--) {
      soma += valores.at(i)! * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return dv(12) === valores.at(12) && dv(13) === valores.at(13);
}

export const cnpjSchema = z
  .string()
  .max(20)
  .transform(limparCnpj)
  .refine((v) => v.length === 14, 'CNPJ deve ter 14 caracteres')
  .refine(cnpjValido, 'CNPJ inválido. Confira os números.');

/** Origem do cadastro (?origem= do link): só letras minúsculas, números, - e _. */
export const origemSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(60)
  .regex(/^[a-z0-9_-]+$/, 'Origem inválida')
  .optional()
  .catch(undefined);

export const whatsappSchema = z
  .string()
  .transform(somenteDigitos)
  .refine((v) => v.length >= 10 && v.length <= 13, 'WhatsApp inválido');

export const PORTES = ['Até 9 funcionários', '10 a 49 funcionários', '50 a 99 funcionários', '100 ou mais'] as const;

/** Cadastro do comprador (passos 1 e 2 da tela de cadastro). */
export const cadastroCompradorSchema = z.object({
  cnpj: cnpjSchema,
  porte: z.enum(PORTES),
  nome: z.string().trim().min(2, 'Informe seu nome').max(120),
  email: z.string().trim().toLowerCase().email('E-mail inválido').max(160),
  whatsapp: whatsappSchema,
  categoriaIds: z.array(z.string().max(40)).min(1, 'Escolha ao menos uma categoria').max(30),
  aceiteTermos: z.literal(true, { message: 'É preciso aceitar os termos' }),
  /** Para medir de onde vêm os compradores; inválida vira vazia em vez de travar o cadastro. */
  origem: origemSchema,
  /** Código do link de convite de outro comprador. */
  convite: z.string().trim().max(20).regex(/^[A-Za-z0-9]+$/).optional().catch(undefined),
});
export type CadastroComprador = z.infer<typeof cadastroCompradorSchema>;

export const pedirCodigoSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
});

export const validarCodigoSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  codigo: z.string().regex(/^\d{6}$/, 'O código tem 6 dígitos'),
});

/** "Tenho interesse" na sala do pregão. */
export const registrarInteresseSchema = z.object({
  slotId: z.string().max(40),
  quantidade: z.number().int().positive().max(100_000_000, 'Quantidade acima do permitido').optional(),
  observacao: z.string().trim().max(280).optional(),
});
export type RegistrarInteresse = z.infer<typeof registrarInteresseSchema>;

/** "Avise-me desta categoria". */
export const avisoCategoriaSchema = z.object({
  categoriaId: z.string().min(1).max(40),
  cnpj: cnpjSchema,
  whatsapp: whatsappSchema,
  nome: z.string().trim().max(120).optional(),
  origem: origemSchema,
});
export type AvisoCategoriaEntrada = z.infer<typeof avisoCategoriaSchema>;
