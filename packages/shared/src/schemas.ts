import { z } from 'zod';

// Mensagens de validação padrão em português.
z.config(z.locales.pt());

const somenteDigitos = (v: string) => v.replace(/\D/g, '');

export const cnpjSchema = z
  .string()
  .transform(somenteDigitos)
  .refine((v) => v.length === 14, 'CNPJ deve ter 14 dígitos');

export const whatsappSchema = z
  .string()
  .transform(somenteDigitos)
  .refine((v) => v.length >= 10 && v.length <= 13, 'WhatsApp inválido');

export const PORTES = ['Até 9 funcionários', '10 a 49 funcionários', '50 a 99 funcionários', '100 ou mais'] as const;

/** Cadastro do comprador (passos 1 e 2 da tela de cadastro). */
export const cadastroCompradorSchema = z.object({
  cnpj: cnpjSchema,
  porte: z.enum(PORTES),
  nome: z.string().trim().min(2, 'Informe seu nome'),
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  whatsapp: whatsappSchema,
  categoriaIds: z.array(z.string()).min(1, 'Escolha ao menos uma categoria'),
  aceiteTermos: z.literal(true, { message: 'É preciso aceitar os termos' }),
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
  slotId: z.string(),
  quantidade: z.number().int().positive().optional(),
  observacao: z.string().trim().max(280).optional(),
});
export type RegistrarInteresse = z.infer<typeof registrarInteresseSchema>;
