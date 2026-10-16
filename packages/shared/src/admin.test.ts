import { describe, expect, it } from 'vitest';
import { formatarCnpj, formatarTelefone, linkWhatsapp } from './admin';

describe('formatação', () => {
  it('formata CNPJ', () => {
    expect(formatarCnpj('12345678000190')).toBe('12.345.678/0001-90');
  });
  it('formata telefone com e sem DDI', () => {
    expect(formatarTelefone('17999990000')).toBe('(17) 99999-0000');
    expect(formatarTelefone('5517999990000')).toBe('(17) 99999-0000');
    expect(formatarTelefone('1733330000')).toBe('(17) 3333-0000');
  });
  it('monta o link do WhatsApp com DDI 55', () => {
    expect(linkWhatsapp('(17) 99999-0000', 'Olá!')).toBe('https://wa.me/5517999990000?text=Ol%C3%A1!');
  });
});
