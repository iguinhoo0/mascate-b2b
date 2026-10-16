import { describe, expect, it } from 'vitest';
import { mapearBrasilApi } from './brasilapi';

describe('mapearBrasilApi', () => {
  it('mapeia os campos usados no cadastro', () => {
    const d = mapearBrasilApi({
      cnpj: '12345678000190',
      razao_social: 'DISTRIBUIDORA EXEMPLO LTDA',
      nome_fantasia: '',
      cnae_fiscal: 4691500,
      cnae_fiscal_descricao: 'Comércio atacadista de mercadorias em geral',
      municipio: 'SAO JOSE DO RIO PRETO',
      uf: 'sp',
      descricao_situacao_cadastral: 'ATIVA',
    });
    expect(d).toMatchObject({
      cnpj: '12345678000190',
      razaoSocial: 'DISTRIBUIDORA EXEMPLO LTDA',
      nomeFantasia: null,
      cnae: '4691500',
      cidade: 'Sao Jose do Rio Preto',
      uf: 'SP',
      ativa: true,
    });
  });

  it('marca como inativa quando a situação não é ATIVA', () => {
    expect(mapearBrasilApi({ descricao_situacao_cadastral: 'BAIXADA' }).ativa).toBe(false);
  });
});
