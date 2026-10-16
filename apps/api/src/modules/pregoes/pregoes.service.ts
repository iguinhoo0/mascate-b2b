import { Injectable } from '@nestjs/common';
import type { PregaoResumoDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { montarListaPrevia } from './pregoes.mapper';

@Injectable()
export class PregoesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Pregões publicados que ainda não terminaram, com a lista prévia dos itens. */
  async proximos(): Promise<PregaoResumoDto[]> {
    const pregoes = await this.prisma.db.pregao.findMany({
      where: { status: { in: ['publicado', 'ao_vivo', 'repescagem'] } },
      orderBy: { inicio: 'asc' },
      select: {
        id: true,
        inicio: true,
        status: true,
        categoriaId: true,
        categoria: { select: { nome: true } },
        slots: {
          where: { fase: 'principal' },
          // Só os campos da lista prévia: nada do vendedor.
          select: { lote: { select: { nome: true, subcategoria: { select: { nome: true } } } } },
        },
      },
    });

    return pregoes.map((p) => ({
      id: p.id,
      categoriaId: p.categoriaId,
      categoria: p.categoria.nome,
      inicio: p.inicio.toISOString(),
      status: p.status as PregaoResumoDto['status'],
      itens: montarListaPrevia(p.slots.map((s) => s.lote)),
    }));
  }
}
