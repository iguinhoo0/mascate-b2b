import { describe, expect, it } from 'vitest';
import { formatarDuracao, formatarPct, mediana, perfilAnonimo, razao, situacaoMeta } from './metricas';

describe('métricas', () => {
  it('mediana', () => {
    expect(mediana([])).toBeNull();
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([4, 1, 2, 3])).toBe(2.5);
  });
  it('razão e porcentagem', () => {
    expect(razao(1, 0)).toBeNull();
    expect(formatarPct(razao(3, 8))).toBe('38%');
    expect(formatarPct(null)).toBe('—');
  });
  it('duração', () => {
    expect(formatarDuracao(45 * 60_000)).toBe('45 min');
    expect(formatarDuracao(310 * 60_000)).toBe('5h10');
    expect(formatarDuracao(120 * 60_000)).toBe('2h');
  });
  it('meta', () => {
    expect(situacaoMeta(0.75, 0.7)).toBe('atingida');
    expect(situacaoMeta(5 * 3600_000, 4 * 3600_000, false)).toBe('abaixo');
    expect(situacaoMeta(null, 1)).toBe('sem_dados');
  });
});

describe('perfilAnonimo', () => {
  it('não inclui nome, CNPJ nem contato', () => {
    const p = perfilAnonimo({
      razaoSocial: 'SEGREDO LTDA', nomeFantasia: 'Segredo', cnpj: '12345678000190', responsavel: 'Maria',
      whatsapp: '17999990000', email: 'maria@segredo.com.br', segmento: 'Comércio atacadista', porte: '10 a 49 funcionários',
      cidade: 'Campinas', uf: 'SP', interessesAnteriores: 2,
    });
    expect(p).toBe('Comércio atacadista · 10 a 49 funcionários · Campinas/SP · 2 interesse(s) anteriores');
    for (const s of ['SEGREDO', 'Segredo', '1234', 'Maria', '9999', '@']) expect(p).not.toContain(s);
  });
});
