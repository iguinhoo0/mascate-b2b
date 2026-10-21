import { Global, Injectable, Module } from '@nestjs/common';

/**
 * Cache em memória das respostas públicas (página inicial, próximos pregões, categorias).
 * Visitas e robôs não chegam ao banco: o Neon pode hibernar entre pregões.
 * Quem altera os dados chama `invalidar` (admin publicando, motor mudando fase etc.).
 * Vale para uma instância da API (o MVP roda uma só no Railway).
 */
@Injectable()
export class CachePublicoService {
  private readonly itens = new Map<string, { valor: unknown; expira: number }>();

  async obter<T>(chave: string, validadeMs: number, carregar: () => Promise<T>): Promise<T> {
    const agora = Date.now();
    const atual = this.itens.get(chave);
    if (atual && atual.expira > agora) return atual.valor as T;
    const valor = await carregar();
    this.itens.set(chave, { valor, expira: agora + validadeMs });
    return valor;
  }

  invalidar(chave: string) {
    this.itens.delete(chave);
    // A página pública de cada pregão (/p/<id>) muda junto com a lista de próximos.
    if (chave === CACHE_PROXIMOS) {
      this.itens.delete(CACHE_PROXIMOS_COMPRADOR);
      for (const k of this.itens.keys()) if (k.startsWith(PREFIXO_PREGAO_PUBLICO)) this.itens.delete(k);
    }
  }
}

export const CACHE_PROXIMOS = 'pregoes:proximos';
/** Mesma lista, mas com preço — só servida a quem está logado. Nunca cruza com CACHE_PROXIMOS. */
export const CACHE_PROXIMOS_COMPRADOR = 'pregoes:proximos:comprador';
export const CACHE_CATEGORIAS = 'categorias';
export const PREFIXO_PREGAO_PUBLICO = 'pregao:';

@Global()
@Module({ providers: [CachePublicoService], exports: [CachePublicoService] })
export class CacheModule {}
