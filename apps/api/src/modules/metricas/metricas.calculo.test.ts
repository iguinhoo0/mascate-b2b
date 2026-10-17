import { describe, expect, it } from 'vitest';
import { calcularMetricas, calcularOrigens, type DadosMetricas } from './metricas.calculo';

const h = (x: number) => new Date(Date.UTC(2026, 10, 3, x));

describe('calcularMetricas', () => {
  const dados: DadosMetricas = {
    pregoes: [
      {
        id: 'p1', inicio: h(11), categoria: 'Alimentos', presentes: ['a', 'b', 'c'],
        slots: [
          { fase: 'principal', interesses: 3, aceitos: 2, vendedorId: 'v1' },
          { fase: 'principal', interesses: 0, aceitos: 0, vendedorId: 'v2' },
          { fase: 'principal', interesses: 1, aceitos: 1, vendedorId: 'v1' },
          { fase: 'repescagem', interesses: 1, aceitos: 0, vendedorId: 'v2' },
        ],
      },
      { id: 'p2', inicio: h(15), categoria: 'Alimentos', presentes: ['a'], slots: [{ fase: 'principal', interesses: 0, aceitos: 0, vendedorId: 'v1' }] },
    ],
    presencasSemana: new Map([['a', new Set(['p1', 'p2'])], ['b', new Set(['p1'])]]),
    interesses: [
      { status: 'aceito', criadoEm: h(11), decididoEm: h(13), resultadoVenda: 'vendeu' },
      { status: 'aceito', criadoEm: h(11), decididoEm: h(15), resultadoVenda: 'nao_sei' },
      { status: 'recusado', criadoEm: h(11), decididoEm: h(12), resultadoVenda: 'nao_sei' },
      { status: 'aguardando', criadoEm: h(11), decididoEm: null, resultadoVenda: 'nao_sei' },
    ],
    vendedores: [{ disposicaoPagar: 'sim' }, { disposicaoPagar: 'nao' }, { disposicaoPagar: null }],
    compradores: { aprovados: 5, pendentes: 2 },
    vendedoresAtivosSemana: 2,
  };
  const { metricas, pregoes } = calcularMetricas(dados);
  const m = Object.fromEntries(metricas.map((x) => [x.chave, x]));

  it('calcula as métricas da validação', () => {
    expect(m.presentes.valor).toBe('2');
    expect(m.retorno.valor).toBe('50%');
    expect(m.lotes_interesse.valor).toBe('50%'); // 2 de 4 principais
    expect(m.interesses_lote.valor).toBe('2');
    expect(m.repescagem.valor).toBe('100%');
    expect(m.aceite.valor).toBe('67%');
    expect(m.tempo_aceite.valor).toBe('2h'); // mediana de 2h, 4h, 1h
    expect(m.tempo_aceite.situacao).toBe('atingida');
    expect(m.vendas.valor).toBe('1 de 2');
    expect(m.pagariam.valor).toBe('1 de 2');
  });

  it('lista os pregões do mais recente para o mais antigo', () => {
    expect(pregoes.map((p) => p.id)).toEqual(['p2', 'p1']);
    expect(pregoes[1]).toMatchObject({ compradores: 3, lotes: 3, comInteresse: 3, interesses: 5, aceitos: 3 });
  });

  it('sem dados não inventa número', () => {
    const vazio = calcularMetricas({ pregoes: [], presencasSemana: new Map(), interesses: [], vendedores: [], compradores: { aprovados: 0, pendentes: 0 }, vendedoresAtivosSemana: 0 });
    expect(vazio.metricas.find((x) => x.chave === 'aceite')?.situacao).toBe('sem_dados');
  });
});

describe('calcularOrigens', () => {
  it('agrupa por origem, junta convites e conta o funil', () => {
    const r = calcularOrigens([
      { origem: null, status: 'aprovada', presencas: 1, interesses: 0 },
      { origem: 'receita-beleza', status: 'aprovada', presencas: 2, interesses: 3 },
      { origem: 'receita-beleza', status: 'pendente', presencas: 0, interesses: 0 },
      { origem: 'convite-abc', status: 'aprovada', presencas: 0, interesses: 0 },
      { origem: 'convite-xyz', status: 'recusada', presencas: 0, interesses: 0 },
    ]);
    expect(r).toEqual([
      { origem: 'convite', cadastros: 2, aprovados: 1, presentes: 0, interesses: 0 },
      { origem: 'receita-beleza', cadastros: 2, aprovados: 1, presentes: 1, interesses: 1 },
      { origem: 'direto', cadastros: 1, aprovados: 1, presentes: 1, interesses: 0 },
    ]);
  });
});
