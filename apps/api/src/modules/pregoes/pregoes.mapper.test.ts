import { describe, expect, it } from 'vitest';
import { montarListaPrevia } from './pregoes.mapper';

describe('montarListaPrevia', () => {
  it('ordena por nome e expõe só nome e subcategoria', () => {
    const lista = montarListaPrevia([
      { nome: 'Queijo muçarela', subcategoria: { nome: 'Laticínios e Queijos' } },
      { nome: 'Arroz tipo 1', subcategoria: { nome: 'Mercearia Seca' } },
      { nome: 'Chocolate ao leite 90g', subcategoria: { nome: 'Bomboniere e Doces' } },
    ]);
    expect(lista.map((i) => i.nome)).toEqual(['Arroz tipo 1', 'Chocolate ao leite 90g', 'Queijo muçarela']);
    expect(Object.keys(lista[0]).sort()).toEqual(['nome', 'subcategoria']);
  });
});
