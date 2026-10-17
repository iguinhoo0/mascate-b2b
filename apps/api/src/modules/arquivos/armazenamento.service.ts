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
 * O banco guarda só a chave da foto (ex.: lotes/<id>/<arquivo>.webp); a URL é montada na leitura
 * com o endereço público atual. Trocar R2_PUBLIC_URL (ou o domínio do bucket) não quebra fotos antigas.
 * Fotos gravadas antes com a URL inteira também funcionam: a chave é extraída dela.
 */
export function chaveDaFoto(armazenado: string): string {
  if (!/^https?:\/\//.test(armazenado)) return armazenado.replace(/^\/+/, '');
  const i = armazenado.indexOf('/lotes/');
  return i >= 0 ? armazenado.slice(i + 1) : armazenado;
}

export function baseDasFotos(): string {
  const r2 = process.env.R2_PUBLIC_URL?.trim().replace(/\/$/, '');
  if (r2) return r2;
  const api = process.env.API_PUBLIC_URL ?? `http://localhost:${process.env.API_PORT ?? 3001}`;
  return `${api.replace(/\/$/, '')}/uploads`;
}

export function urlDaFoto(armazenado: string): string {
  const chave = chaveDaFoto(armazenado);
  return /^https?:\/\//.test(chave) ? chave : `${baseDasFotos()}/${chave}`;
}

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
    // Erro comum: usar o endpoint S3 (privado) como endereço público. O navegador recebe 400/403.
    if (/r2\.cloudflarestorage\.com/.test(R2_PUBLIC_URL) || !R2_PUBLIC_URL.startsWith('https://')) {
      this.logger.error(
        'R2_PUBLIC_URL precisa ser o endereço público do bucket (https://pub-xxxx.r2.dev ou um domínio seu), ' +
          'não o endpoint r2.cloudflarestorage.com. Sem isso as fotos ficam quebradas.',
      );
    }
    return {
      cliente: new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto' }),
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`,
    };
  }

  /** Salva a imagem e devolve a chave para guardar no banco (a URL sai de `urlDaFoto`). */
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
      return nome;
    }
    const destino = path.join(PASTA_UPLOADS_LOCAL, nome);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, conteudo);
    return nome;
  }

  async remover(armazenado: string): Promise<void> {
    const nome = chaveDaFoto(armazenado);
    if (!nome.startsWith('lotes/')) return;
    try {
      if (this.r2) {
        await this.r2.cliente.fetch(`${this.r2.endpoint}/${nome}`, { method: 'DELETE' });
      } else {
        await unlink(path.join(PASTA_UPLOADS_LOCAL, nome));
      }
    } catch (e) {
      // Foto órfã no armazenamento não quebra nada; só registra.
      this.logger.warn(`Não foi possível remover ${nome}: ${String(e)}`);
    }
  }

}
