/** Parâmetros padrão do pregão. O admin pode ajustar por pregão. */
export const PREGAO_PADRAO = {
  duracaoLoteSegundos: 5 * 60,
  duracaoRepescagemSegundos: 2 * 60,
  maxLotesRepescagem: 10,
  maxLotesPrincipal: 20,
} as const;

/** Fuso usado para exibir datas. No banco tudo é UTC. */
export const FUSO_EXIBICAO = 'America/Sao_Paulo';

export interface SlotPlanejado {
  loteId: string;
  ordem: number;
  inicio: Date;
  fim: Date;
}

/**
 * Monta a linha do tempo do bloco principal: um slot por lote, na ordem dada,
 * começando em `inicio`, cada um com `duracaoSegundos`.
 */
export function planejarSlots(inicio: Date, loteIds: string[], duracaoSegundos: number): SlotPlanejado[] {
  if (duracaoSegundos <= 0) throw new Error('Duração do lote deve ser positiva');
  return loteIds.map((loteId, i) => {
    const ini = new Date(inicio.getTime() + i * duracaoSegundos * 1000);
    return { loteId, ordem: i + 1, inicio: ini, fim: new Date(ini.getTime() + duracaoSegundos * 1000) };
  });
}

/** Retorna o slot no palco no instante `agora` (início inclusivo, fim exclusivo). */
export function slotNoPalco<T extends { inicio: Date; fim: Date }>(slots: T[], agora: Date): T | undefined {
  const t = agora.getTime();
  return slots.find((s) => s.inicio.getTime() <= t && t < s.fim.getTime());
}

// ───────────── Datas em São Paulo ─────────────

/** Diferença (ms) entre o horário de São Paulo e o UTC no instante dado. Usa a tabela de fusos do sistema. */
function deslocamentoSaoPaulo(instante: Date): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: FUSO_EXIBICAO,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(instante)
      .map((x) => [x.type, x.value]),
  );
  const comoUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return comoUtc - Math.floor(instante.getTime() / 1000) * 1000;
}

/**
 * "2026-10-16" + "15:30" em São Paulo → Date (UTC). Usa o fuso real, então continua
 * certo se o horário de verão voltar.
 */
export function dataHoraSaoPaulo(data: string, hora: string): Date {
  const [a, m, d] = data.split('-').map(Number);
  const [h, min] = hora.split(':').map(Number);
  const comoUtc = Date.UTC(a, m - 1, d, h, min);
  // Duas passadas resolvem a virada do horário de verão.
  let t = comoUtc - deslocamentoSaoPaulo(new Date(comoUtc));
  t = comoUtc - deslocamentoSaoPaulo(new Date(t));
  return new Date(t);
}

/** Date → { data: "AAAA-MM-DD", hora: "HH:MM" } em São Paulo. */
export function partesSaoPaulo(d: Date): { data: string; hora: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: FUSO_EXIBICAO,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

// ───────────── Ordem dos lotes ─────────────

/** Posições (índices) em que o lote tem o mesmo vendedor do anterior. */
export function vendedoresSeguidos(ordem: { vendedorId: string }[]): number[] {
  return ordem.flatMap((l, i) => (i > 0 && ordem[i - 1].vendedorId === l.vendedorId ? [i] : []));
}

/**
 * Reordena alternando vendedores (rodízio), mantendo a ordem relativa dos lotes
 * de cada vendedor. Quem tem mais lotes começa, para sobrar menos repetição no fim.
 */
export function intercalarPorVendedor<T extends { vendedorId: string }>(lotes: T[]): T[] {
  const filas = new Map<string, T[]>();
  for (const l of lotes) filas.set(l.vendedorId, [...(filas.get(l.vendedorId) ?? []), l]);
  const resultado: T[] = [];
  let ultimo: string | null = null;
  while (resultado.length < lotes.length) {
    const candidatas = [...filas.entries()].filter(([, f]) => f.length).sort((a, b) => b[1].length - a[1].length);
    const escolhida = candidatas.find(([v]) => v !== ultimo) ?? candidatas[0];
    resultado.push(escolhida[1].shift()!);
    ultimo = escolhida[0];
  }
  return resultado;
}

// ───────────── Motor do pregão ─────────────

export type StatusPregao = 'rascunho' | 'publicado' | 'ao_vivo' | 'repescagem' | 'encerrado';
export type FaseSlot = 'principal' | 'repescagem';

export interface SlotMotor {
  id: string;
  loteId: string;
  fase: FaseSlot;
  ordem: number;
  inicio: Date;
  fim: Date;
}

export type AcaoMotor = 'iniciar' | 'abrir_repescagem' | 'encerrar' | null;

/**
 * O que o motor precisa fazer agora com o pregão. Função pura: o estado vem
 * sempre do banco (status + slots), nunca da memória.
 */
export function acaoDoMotor(status: StatusPregao, slots: SlotMotor[], agora: Date): AcaoMotor {
  const t = agora.getTime();
  const principais = slots.filter((s) => s.fase === 'principal');
  const repescagem = slots.filter((s) => s.fase === 'repescagem');
  const fimDe = (l: SlotMotor[]) => Math.max(...l.map((s) => s.fim.getTime()));
  const inicioDe = (l: SlotMotor[]) => Math.min(...l.map((s) => s.inicio.getTime()));

  if (status === 'publicado') {
    if (!principais.length) return 'encerrar';
    return t >= inicioDe(principais) ? 'iniciar' : null;
  }
  if (status === 'ao_vivo') {
    return principais.length && t >= fimDe(principais) ? 'abrir_repescagem' : null;
  }
  if (status === 'repescagem') {
    return !repescagem.length || t >= fimDe(repescagem) ? 'encerrar' : null;
  }
  return null;
}

/**
 * Lotes do bloco principal sem nenhum interesse voltam na repescagem, em ordem
 * aleatória, até `max` lotes, começando logo depois do último lote principal.
 */
export function planejarRepescagem(
  principais: SlotMotor[],
  lotesComInteresse: Set<string>,
  duracaoSegundos: number,
  max: number,
  aleatorio: () => number = Math.random,
): SlotPlanejado[] {
  if (!principais.length) return [];
  const sem = principais.filter((s) => !lotesComInteresse.has(s.loteId)).map((s) => s.loteId);
  for (let i = sem.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [sem[i], sem[j]] = [sem[j], sem[i]];
  }
  const inicio = new Date(Math.max(...principais.map((s) => s.fim.getTime())));
  return planejarSlots(inicio, sem.slice(0, max), duracaoSegundos);
}

/** Momento em que o motor precisa olhar o pregão de novo (próxima virada de slot ou fase). */
export function proximoMarco(slots: SlotMotor[], agora: Date): Date | null {
  const t = agora.getTime();
  const futuros = slots.flatMap((s) => [s.inicio.getTime(), s.fim.getTime()]).filter((x) => x > t);
  return futuros.length ? new Date(Math.min(...futuros)) : null;
}

// ───────────── Regra do interesse ─────────────

export type MotivoRecusaInteresse =
  | 'nao_aprovado'
  | 'pregao_fora_do_ar'
  | 'slot_de_outro_pregao'
  | 'lote_fora_do_palco';

export const MENSAGEM_RECUSA_INTERESSE: Record<MotivoRecusaInteresse, string> = {
  nao_aprovado: 'Seu cadastro ainda está em análise. Você poderá demonstrar interesse assim que for aprovado.',
  pregao_fora_do_ar: 'Este pregão não está ao vivo agora.',
  slot_de_outro_pregao: 'Lote inválido para este pregão.',
  lote_fora_do_palco: 'O tempo deste lote acabou. Fique de olho no próximo!',
};

/**
 * Interesse só vale se o comprador está aprovado, o pregão está ao vivo (ou na
 * repescagem) e o lote está no palco agora. A unicidade (um por comprador por
 * lote por pregão) é garantida pelo banco.
 */
export function motivoRecusaInteresse(c: {
  empresaStatus: 'pendente' | 'aprovada' | 'recusada' | null;
  pregaoStatus: StatusPregao;
  pregaoId: string;
  slot: { pregaoId: string; inicio: Date; fim: Date } | null;
  agora: Date;
}): MotivoRecusaInteresse | null {
  if (c.empresaStatus !== 'aprovada') return 'nao_aprovado';
  if (c.pregaoStatus !== 'ao_vivo' && c.pregaoStatus !== 'repescagem') return 'pregao_fora_do_ar';
  if (!c.slot || c.slot.pregaoId !== c.pregaoId) return 'slot_de_outro_pregao';
  const t = c.agora.getTime();
  if (t < c.slot.inicio.getTime() || t >= c.slot.fim.getTime()) return 'lote_fora_do_palco';
  return null;
}
