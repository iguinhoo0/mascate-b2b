import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** Regras do login por código. Funções puras, testadas em auth.rules.test.ts. */
export const LIMITES_LOGIN = {
  validadeCodigoMinutos: 10,
  maxTentativasPorCodigo: 5,
  enviosPorMinuto: 1,
  enviosPorHora: 5,
  sessaoDias: 30,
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

/** Decide se pode mandar mais um código para o e-mail, dado o histórico de envios. */
export function verificarLimiteEnvio(envios: Date[], agora: Date): LimiteEnvio {
  const t = agora.getTime();
  const ultimoMinuto = envios.filter((d) => t - d.getTime() < 60_000);
  if (ultimoMinuto.length >= LIMITES_LOGIN.enviosPorMinuto) {
    const maisAntigo = Math.min(...ultimoMinuto.map((d) => d.getTime()));
    return { ok: false, aguardarSegundos: Math.ceil((maisAntigo + 60_000 - t) / 1000) };
  }
  const ultimaHora = envios.filter((d) => t - d.getTime() < 3_600_000);
  if (ultimaHora.length >= LIMITES_LOGIN.enviosPorHora) {
    const maisAntigo = Math.min(...ultimaHora.map((d) => d.getTime()));
    return { ok: false, aguardarSegundos: Math.ceil((maisAntigo + 3_600_000 - t) / 1000) };
  }
  return { ok: true };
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
