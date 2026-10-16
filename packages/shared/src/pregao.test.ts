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
