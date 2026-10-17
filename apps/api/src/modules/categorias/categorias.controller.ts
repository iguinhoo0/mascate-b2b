import { Controller, Get } from '@nestjs/common';
import type { CategoriaDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { CACHE_CATEGORIAS, CachePublicoService } from '../cache/cache-publico.service';

@Controller('categorias')
export class CategoriasController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CachePublicoService,
  ) {}

  /** Público: lista do cadastro ("O que você compra?"). */
  @Get()
  listar(): Promise<CategoriaDto[]> {
    // Categorias só mudam pelo seed: cache de 24h.
    return this.cache.obter(CACHE_CATEGORIAS, 24 * 3_600_000, () =>
      this.prisma.db.categoria.findMany({
        orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
        select: { id: true, nome: true, ativa: true },
      }),
    );
  }
}
