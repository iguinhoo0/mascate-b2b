import { z } from 'zod';

// ───────────── Admin · interesses ─────────────

export const RESULTADOS_VENDA = ['nao_sei', 'vendeu', 'nao_vendeu', 'sem_resposta'] as const;
export const ROTULO_RESULTADO: Record<(typeof RESULTADOS_VENDA)[number], string> = {
  nao_sei: 'Ainda não sei',
  vendeu: 'Vendeu',
  nao_vendeu: 'Não vendeu',
  sem_resposta: 'Sem resposta',
};

export const atualizarInteresseSchema = z.object({
  status: z.enum(['aguardando', 'aceito', 'recusado']).optional(),
  resultadoVenda: z.enum(RESULTADOS_VENDA).optional(),
  vendedorAvisado: z.literal(true).optional(),
  contatoEnviado: z.literal(true).optional(),
});
export type AtualizarInteresse = z.infer<typeof atualizarInteresseSchema>;

export interface InteresseAdminDto {
  id: string;
  status: 'aguardando' | 'aceito' | 'recusado';
  criadoEm: string;
  prazo: string; // criadoEm + 24h
  decididoEm: string | null;
  vendedorAvisadoEm: string | null;
  contatoEnviadoEm: string | null;
  resultadoVenda: (typeof RESULTADOS_VENDA)[number];
  quantidade: number | null;
  observacao: string | null;
  precoLeadCentavos: number;
  pregao: { id: string; inicio: string; categoria: string };
  fase: 'principal' | 'repescagem';
  lote: { id: string; nome: string; precoUnitarioCentavos: number; unidade: string };
  vendedor: { razaoSocial: string; nomeFantasia: string | null; cnpj: string; contatoNome: string | null; whatsapp: string | null };
  comprador: {
    razaoSocial: string;
    nomeFantasia: string | null;
    cnpj: string;
    responsavel: string;
    whatsapp: string | null;
    email: string;
    segmento: string | null;
    porte: string | null;
    cidade: string;
    uf: string;
    interessesAnteriores: number;
  };
}

export interface ContagemInteressesDto {
  aguardando: number;
  aceito: number;
  recusado: number;
}

/** Perfil anônimo que o vendedor recebe ANTES de aceitar (sem nome, CNPJ nem contato). */
export function perfilAnonimo(c: InteresseAdminDto['comprador']): string {
  return [c.segmento, c.porte, `${c.cidade}/${c.uf}`, c.interessesAnteriores ? `${c.interessesAnteriores} interesse(s) anteriores` : 'primeiro interesse']
    .filter(Boolean)
    .join(' · ');
}

// ───────────── Métricas ─────────────

export type Periodo = 'semana' | 'tudo';

export interface MetricaDto {
  chave: string;
  titulo: string;
  valor: string;
  meta: string;
  situacao: 'atingida' | 'abaixo' | 'sem_dados' | 'info';
}

export interface PregaoMetricaDto {
  id: string;
  inicio: string;
  categoria: string;
  compradores: number;
  lotes: number;
  comInteresse: number;
  interesses: number;
  aceitos: number;
}

export interface OrigemMetricaDto {
  origem: string;
  cadastros: number;
  aprovados: number;
  presentes: number;
  interesses: number;
}

export interface MetricasDto {
  periodo: Periodo;
  metricas: MetricaDto[];
  pregoes: PregaoMetricaDto[];
  origens: OrigemMetricaDto[];
}

export interface AvisoAdminDto {
  id: string;
  categoria: string;
  cnpj: string;
  nome: string | null;
  whatsapp: string;
  origem: string | null;
  criadoEm: string;
  jaCadastrado: boolean;
}

export function mediana(valores: number[]): number | null {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

export const razao = (parte: number, total: number) => (total ? parte / total : null);

export const formatarPct = (r: number | null) => (r === null ? '—' : `${Math.round(r * 100)}%`);

export function formatarDuracao(ms: number | null): string {
  if (ms === null) return '—';
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`;
}

/** Compara com a meta. `maior` = quanto maior melhor. */
export function situacaoMeta(valor: number | null, meta: number, maior = true): MetricaDto['situacao'] {
  if (valor === null) return 'sem_dados';
  return (maior ? valor >= meta : valor < meta) ? 'atingida' : 'abaixo';
}
