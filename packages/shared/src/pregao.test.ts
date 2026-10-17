import { describe, expect, it } from 'vitest';
import { planejarSlots, slotNoPalco } from './pregao';

describe('planejarSlots', () => {
  it('cria um slot de 5 min por lote, em sequência', () => {
    const inicio = new Date('2026-11-03T11:00:00Z');
    const slots = planejarSlots(inicio, ['a', 'b', 'c'], 300);
    expect(slots).toHaveLength(3);
    expect(slots[2].ordem).toBe(3);
    expect(slots[2].inicio.toISOString()).toBe('2026-11-03T11:10:00.000Z');
    expect(slots[2].fim.toISOString()).toBe('2026-11-03T11:15:00.000Z');
  });
});

describe('slotNoPalco', () => {
  const slots = planejarSlots(new Date('2026-11-03T11:00:00Z'), ['a', 'b'], 300);
  it('acha o slot cujo intervalo contém o instante', () => {
    expect(slotNoPalco(slots, new Date('2026-11-03T11:04:59Z'))?.loteId).toBe('a');
    expect(slotNoPalco(slots, new Date('2026-11-03T11:05:00Z'))?.loteId).toBe('b');
  });
  it('não devolve nada antes do início ou depois do fim', () => {
    expect(slotNoPalco(slots, new Date('2026-11-03T10:59:59Z'))).toBeUndefined();
    expect(slotNoPalco(slots, new Date('2026-11-03T11:10:00Z'))).toBeUndefined();
  });
});

import {
  acaoDoMotor,
  dataHoraSaoPaulo,
  intercalarPorVendedor,
  partesSaoPaulo,
  planejarRepescagem,
  proximoMarco,
  vendedoresSeguidos,
  type SlotMotor,
} from './pregao';

describe('datas em São Paulo', () => {
  it('converte data e hora locais para UTC e de volta', () => {
    const d = dataHoraSaoPaulo('2026-10-16', '15:30');
    expect(d.toISOString()).toBe('2026-10-16T18:30:00.000Z');
    expect(partesSaoPaulo(d)).toEqual({ data: '2026-10-16', hora: '15:30' });
  });
  it('respeita o horário de verão quando ele existe (dez/2018 era UTC−2)', () => {
    expect(dataHoraSaoPaulo('2018-12-01', '15:30').toISOString()).toBe('2018-12-01T17:30:00.000Z');
    expect(partesSaoPaulo(new Date('2018-12-01T17:30:00Z'))).toEqual({ data: '2018-12-01', hora: '15:30' });
  });
});

describe('ordem por vendedor', () => {
  const l = (id: string, v: string) => ({ id, vendedorId: v });
  it('aponta vendedor repetido em sequência', () => {
    expect(vendedoresSeguidos([l('1', 'A'), l('2', 'A'), l('3', 'B'), l('4', 'B')])).toEqual([1, 3]);
  });
  it('intercala sem repetir quando possível', () => {
    const r = intercalarPorVendedor([l('1', 'A'), l('2', 'A'), l('3', 'A'), l('4', 'B'), l('5', 'B'), l('6', 'C')]);
    expect(vendedoresSeguidos(r)).toEqual([]);
    expect(r.filter((x) => x.vendedorId === 'A').map((x) => x.id)).toEqual(['1', '2', '3']);
  });
});

describe('motor do pregão', () => {
  const ini = new Date('2026-11-03T11:00:00Z');
  const min = (m: number) => new Date(ini.getTime() + m * 60_000);
  const principais: SlotMotor[] = planejarSlots(ini, ['a', 'b', 'c'], 300).map((s, i) => ({ ...s, id: `p${i}`, fase: 'principal' }));

  it('inicia na hora do primeiro lote', () => {
    expect(acaoDoMotor('publicado', principais, min(-1))).toBeNull();
    expect(acaoDoMotor('publicado', principais, min(0))).toBe('iniciar');
  });
  it('abre a repescagem quando o último lote principal termina', () => {
    expect(acaoDoMotor('ao_vivo', principais, min(14))).toBeNull();
    expect(acaoDoMotor('ao_vivo', principais, min(15))).toBe('abrir_repescagem');
  });
  it('encerra quando a repescagem termina ou se não houver repescagem', () => {
    const rep: SlotMotor[] = [{ id: 'r', loteId: 'a', fase: 'repescagem', ordem: 1, inicio: min(15), fim: min(17) }];
    expect(acaoDoMotor('repescagem', [...principais, ...rep], min(16))).toBeNull();
    expect(acaoDoMotor('repescagem', [...principais, ...rep], min(17))).toBe('encerrar');
    expect(acaoDoMotor('repescagem', principais, min(15))).toBe('encerrar');
  });
  it('pregão encerrado ou rascunho não tem ação', () => {
    expect(acaoDoMotor('encerrado', principais, min(30))).toBeNull();
    expect(acaoDoMotor('rascunho', principais, min(5))).toBeNull();
  });

  it('repescagem só com lotes sem interesse, 2 min cada, depois do último principal', () => {
    const r = planejarRepescagem(principais, new Set(['b']), 120, 10, () => 0);
    expect(r.map((s) => s.loteId).sort()).toEqual(['a', 'c']);
    expect(r[0].inicio.toISOString()).toBe(min(15).toISOString());
    expect(r[1].fim.toISOString()).toBe(min(19).toISOString());
  });
  it('limita a repescagem ao máximo', () => {
    expect(planejarRepescagem(principais, new Set(), 120, 2)).toHaveLength(2);
  });

  it('próximo marco é a próxima virada de slot', () => {
    expect(proximoMarco(principais, min(2))?.toISOString()).toBe(min(5).toISOString());
    expect(proximoMarco(principais, min(20))).toBeNull();
  });
});

import { motivoRecusaInteresse } from './pregao';

describe('motivoRecusaInteresse', () => {
  const agora = new Date('2026-11-03T11:02:00Z');
  const slot = { pregaoId: 'p', inicio: new Date('2026-11-03T11:00:00Z'), fim: new Date('2026-11-03T11:05:00Z') };
  const ok = { empresaStatus: 'aprovada' as const, pregaoStatus: 'ao_vivo' as const, pregaoId: 'p', slot, agora };

  it('aceita comprador aprovado com o lote no palco', () => {
    expect(motivoRecusaInteresse(ok)).toBeNull();
    expect(motivoRecusaInteresse({ ...ok, pregaoStatus: 'repescagem' })).toBeNull();
  });
  it('recusa comprador pendente ou recusado', () => {
    expect(motivoRecusaInteresse({ ...ok, empresaStatus: 'pendente' })).toBe('nao_aprovado');
    expect(motivoRecusaInteresse({ ...ok, empresaStatus: 'recusada' })).toBe('nao_aprovado');
  });
  it('recusa fora do horário do lote', () => {
    expect(motivoRecusaInteresse({ ...ok, agora: new Date('2026-11-03T11:05:00Z') })).toBe('lote_fora_do_palco');
    expect(motivoRecusaInteresse({ ...ok, agora: new Date('2026-11-03T10:59:59Z') })).toBe('lote_fora_do_palco');
  });
  it('recusa pregão que não está ao vivo e slot de outro pregão', () => {
    expect(motivoRecusaInteresse({ ...ok, pregaoStatus: 'encerrado' })).toBe('pregao_fora_do_ar');
    expect(motivoRecusaInteresse({ ...ok, slot: { ...slot, pregaoId: 'outro' } })).toBe('slot_de_outro_pregao');
  });
});
