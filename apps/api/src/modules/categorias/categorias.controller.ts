import { Controller, Get } from '@nestjs/common';
import type { CategoriaDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Controller('categorias')
export class CategoriasController {
  constructor(private readonly prisma: PrismaService) {}

  /** Público: lista do cadastro ("O que você compra?"). */
  @Get()
  async listar(): Promise<CategoriaDto[]> {
    return this.prisma.db.categoria.findMany({
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
      select: { id: true, nome: true, ativa: true },
    });
  }
}
