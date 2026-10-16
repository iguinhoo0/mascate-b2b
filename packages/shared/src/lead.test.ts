import { describe, expect, it } from 'vitest';
import { precoLeadCentavos, valorTotalLoteCentavos } from './lead';

describe('precoLeadCentavos', () => {
  it('aplica a faixa até R$ 10 mil', () => {
    expect(precoLeadCentavos(0)).toBe(2900);
    expect(precoLeadCentavos(10_000_00)).toBe(2900);
  });
  it('aplica as faixas intermediárias', () => {
    expect(precoLeadCentavos(10_000_01)).toBe(7900);
    expect(precoLeadCentavos(50_000_00)).toBe(7900);
    expect(precoLeadCentavos(50_000_01)).toBe(14900);
    expect(precoLeadCentavos(200_000_00)).toBe(14900);
  });
  it('aplica a faixa acima de R$ 200 mil', () => {
    expect(precoLeadCentavos(200_000_01)).toBe(24900);
  });
  it('recusa valor negativo', () => {
    expect(() => precoLeadCentavos(-1)).toThrow();
  });
  it('calcula o valor total do lote', () => {
    expect(valorTotalLoteCentavos(12_50, 2000)).toBe(25_000_00);
  });
});
