import { describe, expect, it } from 'vitest';
import { montarListaPrevia } from './pregoes.mapper';

describe('montarListaPrevia', () => {
  const lotes = [
    { nome: 'Queijo muçarela', subcategoria: { nome: 'Laticínios e Queijos' }, fotos: [], precoUnitarioCentavos: 1200, unidade: 'kg' },
    { nome: 'Arroz tipo 1', subcategoria: { nome: 'Mercearia Seca' }, fotos: [{ url: 'lotes/1/a.webp' }], precoUnitarioCentavos: 2500, unidade: 'Fardo 6 un.' },
    { nome: 'Chocolate ao leite 90g', subcategoria: { nome: 'Bomboniere e Doces' }, fotos: [], precoUnitarioCentavos: 459, unidade: 'Caixa 20 un.' },
  ];

  it('ordena por nome e expõe nome, subcategoria e foto, sem preço por padrão', () => {
    const lista = montarListaPrevia(lotes);
    expect(lista.map((i) => i.nome)).toEqual(['Arroz tipo 1', 'Chocolate ao leite 90g', 'Queijo muçarela']);
    expect(Object.keys(lista[0]).sort()).toEqual(['foto', 'nome', 'precoUnitarioCentavos', 'subcategoria', 'unidade']);
    expect(lista[0].foto).toContain('lotes/1/a.webp');
    expect(lista[1].foto).toBeNull();
    expect(lista.every((i) => i.precoUnitarioCentavos === null && i.unidade === null)).toBe(true);
  });

  it('com comPreco=true, inclui preço e unidade', () => {
    const lista = montarListaPrevia(lotes, true);
    const arroz = lista.find((i) => i.nome === 'Arroz tipo 1');
    expect(arroz?.precoUnitarioCentavos).toBe(2500);
    expect(arroz?.unidade).toBe('Fardo 6 un.');
  });
});
