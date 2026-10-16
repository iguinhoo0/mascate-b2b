import { Injectable, Logger } from '@nestjs/common';
import { AwsClient } from 'aws4fetch';
import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { emProducao } from '../../common/env';

export const PASTA_UPLOADS_LOCAL = path.resolve(__dirname, '../../../uploads');

const EXTENSAO: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const TIPOS_IMAGEM = Object.keys(EXTENSAO);

/**
 * Guarda as fotos dos lotes no Cloudflare R2 (API compatível com S3).
 * Sem as variáveis do R2, em desenvolvimento, grava em apps/api/uploads.
 */
@Injectable()
export class ArmazenamentoService {
  private readonly logger = new Logger(ArmazenamentoService.name);
  private readonly r2 = this.criarClienteR2();

  private criarClienteR2() {
    const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = process.env;
    if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_URL) {
      if (emProducao()) throw new Error('Variáveis do R2 não definidas');
      return null;
    }
    return {
      cliente: new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto' }),
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`,
      publico: R2_PUBLIC_URL.replace(/\/$/, ''),
    };
  }

  /** Salva a imagem e devolve a URL pública. */
  async salvarImagem(pasta: string, conteudo: Buffer, tipo: string): Promise<string> {
    const nome = `${pasta}/${Date.now()}-${randomBytes(6).toString('hex')}.${EXTENSAO[tipo] ?? 'bin'}`;
    if (this.r2) {
      const res = await this.r2.cliente.fetch(`${this.r2.endpoint}/${nome}`, {
        method: 'PUT',
        body: new Uint8Array(conteudo),
        headers: { 'Content-Type': tipo, 'Cache-Control': 'public, max-age=31536000, immutable' },
      });
      if (!res.ok) {
        this.logger.error(`R2 recusou o upload (${res.status}): ${await res.text().catch(() => '')}`);
        throw new Error('Falha ao salvar a foto');
      }
      return `${this.r2.publico}/${nome}`;
    }
    const destino = path.join(PASTA_UPLOADS_LOCAL, nome);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, conteudo);
    const base = process.env.API_PUBLIC_URL ?? `http://localhost:${process.env.API_PORT ?? 3001}`;
    return `${base}/uploads/${nome}`;
  }

  async remover(url: string): Promise<void> {
    try {
      if (this.r2 && url.startsWith(this.r2.publico)) {
        const nome = url.slice(this.r2.publico.length + 1);
        await this.r2.cliente.fetch(`${this.r2.endpoint}/${nome}`, { method: 'DELETE' });
      } else if (url.includes('/uploads/')) {
        await unlink(path.join(PASTA_UPLOADS_LOCAL, url.split('/uploads/')[1]));
      }
    } catch (e) {
      // Foto órfã no armazenamento não quebra nada; só registra.
      this.logger.warn(`Não foi possível remover ${url}: ${String(e)}`);
    }
  }
}
