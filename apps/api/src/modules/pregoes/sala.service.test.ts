import { describe, expect, it } from 'vitest';
import { paraLoteCompradorDto, selectLoteComprador } from './sala.service';

describe('anonimato do lote para o comprador', () => {
  it('a consulta do comprador não busca nada do vendedor', () => {
    expect(Object.keys(selectLoteComprador)).not.toContain('vendedor');
    expect(Object.keys(selectLoteComprador)).not.toContain('vendedorId');
  });

  it('o DTO só tem campos do lote', () => {
    const dto = paraLoteCompradorDto({
      nome: 'Chocolate', descricao: 'Caixas', precoUnitarioCentavos: 289, unidade: 'Caixa', quantidadeTotal: 10,
      quantidadeMinima: 1, formasPagamento: ['Pix'], frete: 'FOB', cidadeOrigem: 'Campinas', ufOrigem: 'SP',
      disponibilidade: 'Pronta', validade: null, conservacao: null, registroSanitario: null, marca: null,
      categoria: { nome: 'Alimentos' }, subcategoria: null, fotos: [{ url: 'x' }],
      // Mesmo que a consulta trouxesse o vendedor, o DTO não repassa.
      ...({ vendedor: { razaoSocial: 'SEGREDO LTDA' } } as object),
    } as Parameters<typeof paraLoteCompradorDto>[0]);
    expect(JSON.stringify(dto)).not.toContain('SEGREDO');
  });
});
