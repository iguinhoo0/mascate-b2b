import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { prepararFoto } from './lotes.service';

describe('prepararFoto', () => {
  it('converte para WEBP, reduz e remove metadados (GPS, aparelho)', async () => {
    const original = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#ffd400' } })
      .jpeg()
      .withExif({ IFD0: { Make: 'CelularDoVendedor', Copyright: 'Empresa Secreta' } })
      .toBuffer();
    expect((await sharp(original).metadata()).exif).toBeDefined();
    const pronta = await prepararFoto(original);
    const meta = await sharp(pronta).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(1600);
    expect(meta.exif).toBeUndefined();
    expect(pronta.toString('latin1')).not.toContain('CelularDoVendedor');
  });

  it('recusa arquivo que não é imagem', async () => {
    await expect(prepararFoto(Buffer.from('<html><script>alert(1)</script></html>'))).rejects.toThrow();
  });
});
