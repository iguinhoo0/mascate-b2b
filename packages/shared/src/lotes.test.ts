import { describe, expect, it } from 'vitest';
import { alertasAnonimato, formatarCentavos, lerReaisEmCentavos, loteSchema } from './lotes';

describe('dinheiro', () => {
  it('lê valores em reais', () => {
    expect(lerReaisEmCentavos('R$ 2,89')).toBe(289);
    expect(lerReaisEmCentavos('1.234,5')).toBe(123450);
    expect(lerReaisEmCentavos('10')).toBe(1000);
    expect(lerReaisEmCentavos('abc')).toBeNull();
    expect(lerReaisEmCentavos('')).toBeNull();
  });
  it('formata centavos', () => {
    expect(formatarCentavos(289).replace(/\s/g, ' ')).toBe('R$ 2,89');
  });
});

describe('alertasAnonimato', () => {
  it('aceita texto limpo', () => {
    expect(alertasAnonimato('Chocolate ao leite 90g, caixas com 24 unidades. Validade 03/2027.')).toEqual([]);
  });
  it('acha telefone, e-mail, site e pedido de contato', () => {
    expect(alertasAnonimato('Ligue (17) 99999-0000')).toEqual(expect.arrayContaining(['telefone', 'pedido de contato']));
    expect(alertasAnonimato('vendas@empresa.com.br')).toContain('e-mail');
    expect(alertasAnonimato('veja www.empresa.com.br')).toContain('site');
    expect(alertasAnonimato('chama no whats')).toContain('pedido de contato');
  });
  it('acha o nome do vendedor, ignorando palavras genéricas', () => {
    expect(alertasAnonimato('Lote da Doceria Bonsabor', ['BONSABOR ALIMENTOS LTDA'])).toContain('nome do vendedor');
    expect(alertasAnonimato('Alimentos variados', ['BONSABOR ALIMENTOS LTDA'])).toEqual([]);
  });
});

describe('loteSchema', () => {
  const base = {
    vendedorId: 'v', categoriaId: 'c', nome: 'Chocolate 90g', descricao: 'Caixas fechadas com 24 un.',
    precoUnitarioCentavos: 289, unidade: 'Caixa 24 un.', quantidadeTotal: 2000, quantidadeMinima: 50,
    formasPagamento: ['Pix'], frete: 'FOB', cidadeOrigem: 'Campinas', ufOrigem: 'sp', disponibilidade: 'Pronta entrega',
  };
  it('aceita um lote válido e normaliza a UF', () => {
    const r = loteSchema.parse(base);
    expect(r.ufOrigem).toBe('SP');
    expect(r.status).toBe('rascunho');
  });
  it('recusa mínimo maior que o lote', () => {
    expect(loteSchema.safeParse({ ...base, quantidadeMinima: 3000 }).success).toBe(false);
  });
});
