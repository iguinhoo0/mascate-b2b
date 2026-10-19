import { Injectable, NotFoundException } from '@nestjs/common';
import type { PregaoPublicoDto, PregaoResumoDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { CACHE_PROXIMOS, CachePublicoService, PREFIXO_PREGAO_PUBLICO } from '../cache/cache-publico.service';
import { montarListaPrevia } from './pregoes.mapper';

@Injectable()
export class PregoesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CachePublicoService,
  ) {}

  /** Público e muito acessado: vem do cache; o banco só é lido depois de alguma mudança. */
  proximos(): Promise<PregaoResumoDto[]> {
    // Validade longa de segurança; as mudanças reais invalidam na hora.
    return this.cache.obter(CACHE_PROXIMOS, 6 * 3_600_000, () => this.buscarProximos());
  }

  /**
   * Página pública do pregão (link das campanhas e do WhatsApp). Mostra o mesmo que a lista
   * prévia: categoria, horário e nome/subcategoria dos itens. Rascunho não existe para o público.
   * Só pregões encontrados entram no cache, para ids inventados não encherem a memória.
   */
  async publico(id: string): Promise<PregaoPublicoDto> {
    const chave = PREFIXO_PREGAO_PUBLICO + id;
    const p = await this.cache.obter(chave, 3_600_000, () => this.buscarPublico(id));
    if (!p) {
      this.cache.invalidar(chave);
      throw new NotFoundException({ mensagem: 'Pregão não encontrado.' });
    }
    return p;
  }

  private async buscarPublico(id: string): Promise<PregaoPublicoDto | null> {
    const p = await this.prisma.db.pregao.findFirst({
      where: { id, status: { in: ['publicado', 'ao_vivo', 'repescagem', 'encerrado'] } },
      select: {
        id: true,
        inicio: true,
        status: true,
        categoriaId: true,
        categoria: { select: { nome: true } },
        slots: {
          where: { fase: 'principal' },
          select: { fim: true, lote: { select: { nome: true, subcategoria: { select: { nome: true } }, fotos: { select: { url: true }, orderBy: { ordem: 'asc' }, take: 1 } } } },
        },
      },
    });
    if (!p) return null;
    const fins = p.slots.map((s) => s.fim.getTime());
    return {
      id: p.id,
      categoriaId: p.categoriaId,
      categoria: p.categoria.nome,
      inicio: p.inicio.toISOString(),
      fim: fins.length ? new Date(Math.max(...fins)).toISOString() : null,
      status: p.status as PregaoPublicoDto['status'],
      itens: montarListaPrevia(p.slots.map((s) => s.lote)),
    };
  }

  /** Pregões publicados que ainda não terminaram, com a lista prévia dos itens. */
  private async buscarProximos(): Promise<PregaoResumoDto[]> {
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
          select: { lote: { select: { nome: true, subcategoria: { select: { nome: true } }, fotos: { select: { url: true }, orderBy: { ordem: 'asc' }, take: 1 } } } },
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
