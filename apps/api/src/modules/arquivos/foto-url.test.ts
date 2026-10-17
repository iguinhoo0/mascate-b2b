import { afterEach, describe, expect, it } from 'vitest';
import { chaveDaFoto, urlDaFoto } from './armazenamento.service';

const original = { ...process.env };
afterEach(() => {
  process.env = { ...original };
});

describe('urlDaFoto', () => {
  it('monta a URL com o endereço público atual do R2', () => {
    process.env.R2_PUBLIC_URL = 'https://pub-abc.r2.dev/';
    expect(urlDaFoto('lotes/x/1.webp')).toBe('https://pub-abc.r2.dev/lotes/x/1.webp');
  });
  it('conserta fotos antigas gravadas com URL inteira', () => {
    process.env.R2_PUBLIC_URL = 'https://fotos.mascateb2b.com.br';
    expect(urlDaFoto('https://conta.r2.cloudflarestorage.com/mascate-lotes/lotes/x/1.webp')).toBe('https://fotos.mascateb2b.com.br/lotes/x/1.webp');
    expect(chaveDaFoto('http://localhost:3001/uploads/lotes/x/1.webp')).toBe('lotes/x/1.webp');
  });
  it('sem R2 usa a pasta local da API', () => {
    delete process.env.R2_PUBLIC_URL;
    delete process.env.API_PUBLIC_URL;
    expect(urlDaFoto('lotes/x/1.webp')).toBe('http://localhost:3001/uploads/lotes/x/1.webp');
  });
});
