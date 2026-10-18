import { describe, expect, it } from 'vitest';
import {
  papelEfetivo,
  codigoConfere,
  gerarCodigo,
  hashCodigo,
  situacaoCodigo,
  verificarLimiteEnvio,
} from './auth.rules';

const agora = new Date('2026-11-03T12:00:00Z');
const seg = (s: number) => new Date(agora.getTime() - s * 1000);

describe('gerarCodigo', () => {
  it('gera sempre 6 dígitos', () => {
    for (let i = 0; i < 200; i++) expect(gerarCodigo()).toMatch(/^\d{6}$/);
  });
});

describe('hash do código', () => {
  it('confere o mesmo código e recusa outro', () => {
    const h = hashCodigo('voce@empresa.com.br', '123456', 's');
    expect(codigoConfere(h, hashCodigo('VOCE@empresa.com.br', '123456', 's'))).toBe(true);
    expect(codigoConfere(h, hashCodigo('voce@empresa.com.br', '123457', 's'))).toBe(false);
    expect(codigoConfere(h, hashCodigo('voce@empresa.com.br', '123456', 'outro'))).toBe(false);
  });
});

describe('verificarLimiteEnvio', () => {
  const env = (s: number, queimado = false) => ({ criadoEm: seg(s), queimado });
  it('libera o primeiro envio', () => {
    expect(verificarLimiteEnvio([], agora)).toEqual({ ok: true });
  });
  it('bloqueia o segundo envio no mesmo minuto e diz quanto esperar', () => {
    expect(verificarLimiteEnvio([env(12)], agora)).toEqual({ ok: false, aguardarSegundos: 48 });
  });
  it('libera depois de 1 minuto', () => {
    expect(verificarLimiteEnvio([env(60)], agora)).toEqual({ ok: true });
  });
  it('bloqueia o sexto envio na mesma hora', () => {
    const envios = [env(3000), env(2400), env(1800), env(1200), env(600)];
    expect(verificarLimiteEnvio(envios, agora)).toEqual({ ok: false, aguardarSegundos: 600 });
  });
  it('bloqueia o 11º envio em 24h', () => {
    const envios = Array.from({ length: 10 }, (_, i) => env(4000 + i * 7000));
    const r = verificarLimiteEnvio(envios, agora);
    expect(r.ok).toBe(false);
  });
  it('trava 24h depois de 3 códigos queimados', () => {
    const envios = [env(20000, true), env(10000, true), env(5000, true)];
    expect(verificarLimiteEnvio(envios, agora)).toEqual({ ok: false, aguardarSegundos: 86400 - 5000 });
    expect(verificarLimiteEnvio([env(20000, true), env(10000, true)], agora)).toEqual({ ok: true });
  });
});

describe('papelEfetivo', () => {
  it('admin só com um e-mail listado em ADMIN_EMAIL', () => {
    expect(papelEfetivo('admin', 'Igor@Mascate.com', 'igor@mascate.com')).toBe('admin');
    expect(papelEfetivo('admin', 'outro@mascate.com', 'igor@mascate.com')).toBe('comprador');
    expect(papelEfetivo('admin', 'igor@mascate.com', undefined)).toBe('comprador');
    expect(papelEfetivo('comprador', 'igor@mascate.com', 'igor@mascate.com')).toBe('comprador');
  });

  it('aceita vários e-mails separados por vírgula', () => {
    expect(papelEfetivo('admin', 'eduarda@mascate.com', 'igor@mascate.com, Eduarda@Mascate.com')).toBe('admin');
    expect(papelEfetivo('admin', 'igor@mascate.com', 'igor@mascate.com,eduarda@mascate.com')).toBe('admin');
    expect(papelEfetivo('admin', 'terceiro@mascate.com', 'igor@mascate.com,eduarda@mascate.com')).toBe('comprador');
  });
});

describe('situacaoCodigo', () => {
  const base = { expiraEm: new Date(agora.getTime() + 60_000), tentativas: 0, usadoEm: null };
  it('código novo é utilizável', () => {
    expect(situacaoCodigo(base, agora)).toBe('utilizavel');
  });
  it('expira em 10 minutos', () => {
    expect(situacaoCodigo({ ...base, expiraEm: agora }, agora)).toBe('expirado');
  });
  it('bloqueia depois de 5 tentativas', () => {
    expect(situacaoCodigo({ ...base, tentativas: 4 }, agora)).toBe('utilizavel');
    expect(situacaoCodigo({ ...base, tentativas: 5 }, agora)).toBe('bloqueado');
  });
  it('não aceita código já usado', () => {
    expect(situacaoCodigo({ ...base, usadoEm: seg(5) }, agora)).toBe('usado');
  });
});
