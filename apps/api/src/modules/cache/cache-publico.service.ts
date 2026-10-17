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
  }
}

export const CACHE_PROXIMOS = 'pregoes:proximos';
export const CACHE_CATEGORIAS = 'categorias';

@Global()
@Module({ providers: [CachePublicoService], exports: [CachePublicoService] })
export class CacheModule {}
