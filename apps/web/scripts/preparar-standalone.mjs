// O build standalone do Next não copia os arquivos estáticos nem a pasta public.
// Este passo deixa .next/standalone pronto para rodar com `node server.js`.
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const destino = path.join(raiz, '.next/standalone/apps/web');
if (!existsSync(destino)) {
  console.error('Build standalone não encontrado em', destino);
  process.exit(1);
}
cpSync(path.join(raiz, '.next/static'), path.join(destino, '.next/static'), { recursive: true });
cpSync(path.join(raiz, 'public'), path.join(destino, 'public'), { recursive: true });
console.log('Standalone pronto:', path.relative(raiz, destino));
