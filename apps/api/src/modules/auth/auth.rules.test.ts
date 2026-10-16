import { describe, expect, it } from 'vitest';
import {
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
  it('libera o primeiro envio', () => {
    expect(verificarLimiteEnvio([], agora)).toEqual({ ok: true });
  });
  it('bloqueia o segundo envio no mesmo minuto e diz quanto esperar', () => {
    expect(verificarLimiteEnvio([seg(12)], agora)).toEqual({ ok: false, aguardarSegundos: 48 });
  });
  it('libera depois de 1 minuto', () => {
    expect(verificarLimiteEnvio([seg(60)], agora)).toEqual({ ok: true });
  });
  it('bloqueia o sexto envio na mesma hora', () => {
    const envios = [seg(3000), seg(2400), seg(1800), seg(1200), seg(600)];
    expect(verificarLimiteEnvio(envios, agora)).toEqual({ ok: false, aguardarSegundos: 600 });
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
