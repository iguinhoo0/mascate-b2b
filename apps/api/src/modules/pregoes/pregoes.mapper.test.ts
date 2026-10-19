import { describe, expect, it } from 'vitest';
import { montarListaPrevia } from './pregoes.mapper';

describe('montarListaPrevia', () => {
  it('ordena por nome e expõe nome, subcategoria e foto', () => {
    const lista = montarListaPrevia([
      { nome: 'Queijo muçarela', subcategoria: { nome: 'Laticínios e Queijos' }, fotos: [] },
      { nome: 'Arroz tipo 1', subcategoria: { nome: 'Mercearia Seca' }, fotos: [{ url: 'lotes/1/a.webp' }] },
      { nome: 'Chocolate ao leite 90g', subcategoria: { nome: 'Bomboniere e Doces' }, fotos: [] },
    ]);
    expect(lista.map((i) => i.nome)).toEqual(['Arroz tipo 1', 'Chocolate ao leite 90g', 'Queijo muçarela']);
    expect(Object.keys(lista[0]).sort()).toEqual(['foto', 'nome', 'subcategoria']);
    expect(lista[0].foto).toContain('lotes/1/a.webp');
    expect(lista[1].foto).toBeNull();
  });
});
