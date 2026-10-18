import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** Regras do login por código. Funções puras, testadas em auth.rules.test.ts. */
export const LIMITES_LOGIN = {
  validadeCodigoMinutos: 10,
  maxTentativasPorCodigo: 5,
  enviosPorMinuto: 1,
  enviosPorHora: 5,
  enviosPorDia: 10,
  /** Depois de N códigos queimados (todas as tentativas erradas) em 24h, o e-mail trava por 24h. */
  codigosQueimadosParaTravar: 3,
  travaHoras: 24,
  sessaoDiasComprador: 15,
  sessaoDiasAdmin: 7,
} as const;

export function gerarCodigo(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashCodigo(email: string, codigo: string, segredo: string): string {
  return createHmac('sha256', segredo).update(`${email.toLowerCase()}:${codigo}`).digest('hex');
}

export function codigoConfere(hashGuardado: string, hashInformado: string): boolean {
  const a = Buffer.from(hashGuardado, 'hex');
  const b = Buffer.from(hashInformado, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function gerarTokenSessao(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export type LimiteEnvio = { ok: true } | { ok: false; aguardarSegundos: number };

export interface EnvioAnterior {
  criadoEm: Date;
  /** Código que esgotou as tentativas (palpites errados). */
  queimado: boolean;
}

/**
 * Decide se pode mandar mais um código para o e-mail, dado o histórico das últimas 24h.
 * Vale igual para e-mails com e sem cadastro (os sem cadastro também guardam um código falso).
 */
export function verificarLimiteEnvio(envios: EnvioAnterior[], agora: Date): LimiteEnvio {
  const t = agora.getTime();
  const espera = (lista: Date[], janelaMs: number) => {
    const maisAntigo = Math.min(...lista.map((d) => d.getTime()));
    return { ok: false as const, aguardarSegundos: Math.ceil((maisAntigo + janelaMs - t) / 1000) };
  };
  const dentro = (ms: number) => envios.filter((e) => t - e.criadoEm.getTime() < ms).map((e) => e.criadoEm);

  const dia = 86_400_000;
  const queimados = envios.filter((e) => e.queimado && t - e.criadoEm.getTime() < LIMITES_LOGIN.travaHoras * 3_600_000);
  if (queimados.length >= LIMITES_LOGIN.codigosQueimadosParaTravar) {
    // Trava até 24h depois do último código queimado.
    const ultimo = Math.max(...queimados.map((e) => e.criadoEm.getTime()));
    return { ok: false, aguardarSegundos: Math.ceil((ultimo + LIMITES_LOGIN.travaHoras * 3_600_000 - t) / 1000) };
  }
  const minuto = dentro(60_000);
  if (minuto.length >= LIMITES_LOGIN.enviosPorMinuto) return espera(minuto, 60_000);
  const hora = dentro(3_600_000);
  if (hora.length >= LIMITES_LOGIN.enviosPorHora) return espera(hora, 3_600_000);
  const hoje = dentro(dia);
  if (hoje.length >= LIMITES_LOGIN.enviosPorDia) return espera(hoje, dia);
  return { ok: true };
}

/** O papel admin só vale para os e-mails listados em ADMIN_EMAIL (separados por vírgula). */
export function papelEfetivo(papel: 'comprador' | 'admin', email: string, adminEmails: string | undefined): 'comprador' | 'admin' {
  if (papel !== 'admin') return papel;
  const lista = (adminEmails ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return lista.includes(email.toLowerCase()) ? 'admin' : 'comprador';
}

export type SituacaoCodigo = 'utilizavel' | 'expirado' | 'usado' | 'bloqueado';

export function situacaoCodigo(
  registro: { expiraEm: Date; tentativas: number; usadoEm: Date | null },
  agora: Date,
): SituacaoCodigo {
  if (registro.usadoEm) return 'usado';
  if (registro.tentativas >= LIMITES_LOGIN.maxTentativasPorCodigo) return 'bloqueado';
  if (registro.expiraEm.getTime() <= agora.getTime()) return 'expirado';
  return 'utilizavel';
}
