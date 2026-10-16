import { describe, expect, it } from 'vitest';
import { textoParaValidade, validadeParaTexto } from './lotes.mapper';

describe('validade mês/ano', () => {
  it('ida e volta sem mudar o mês por causa do fuso', () => {
    const d = textoParaValidade('2027-03');
    expect(d?.toISOString()).toBe('2027-03-01T00:00:00.000Z');
    expect(validadeParaTexto(d!)).toBe('2027-03');
    expect(textoParaValidade(null)).toBeNull();
  });
});
