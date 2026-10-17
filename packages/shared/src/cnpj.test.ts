import { describe, expect, it } from 'vitest';
import { cnpjValido, limparCnpj, origemSchema } from './schemas';

describe('cnpjValido', () => {
  it('aceita CNPJ numérico com dígitos certos', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11222333000181')).toBe(true);
  });
  it('recusa dígito errado e sequências repetidas', () => {
    expect(cnpjValido('11.222.333/0001-82')).toBe(false);
    expect(cnpjValido('11111111111111')).toBe(false);
    expect(cnpjValido('123')).toBe(false);
  });
  it('aceita o formato alfanumérico', () => {
    // Exemplo publicado pela Receita para o CNPJ alfanumérico.
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12ABC34501DE36')).toBe(false);
    expect(limparCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35');
  });
});

describe('origemSchema', () => {
  it('normaliza e descarta origem inválida sem erro', () => {
    expect(origemSchema.parse('Receita-Beleza-Onda1')).toBe('receita-beleza-onda1');
    expect(origemSchema.parse('<script>')).toBeUndefined();
    expect(origemSchema.parse(undefined)).toBeUndefined();
  });
});
