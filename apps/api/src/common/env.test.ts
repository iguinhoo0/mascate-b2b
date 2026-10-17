import { describe, expect, it } from 'vitest';
import { validarAmbiente } from './env';

describe('validarAmbiente', () => {
  it('em dev não exige nada', () => {
    expect(validarAmbiente({}, false)).toEqual([]);
  });
  it('em produção lista o que falta e recusa segredo curto', () => {
    const p = validarAmbiente({ SESSION_SECRET: 'curto', WEB_URL: 'http://x' }, true);
    expect(p).toContain('DATABASE_URL não definida');
    expect(p).toContain('SESSION_SECRET precisa ter 32 caracteres ou mais');
    expect(p).toContain('WEB_URL precisa começar com https://');
  });
});
