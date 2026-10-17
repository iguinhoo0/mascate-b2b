import { Injectable } from '@nestjs/common';
import type { MetricasDto, Periodo } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { calcularMetricas, calcularOrigens } from './metricas.calculo';

const SEMANA_MS = 7 * 86_400_000;

@Injectable()
export class MetricasService {
  constructor(private readonly prisma: PrismaService) {}

  async calcular(periodo: Periodo, agora = new Date()): Promise<MetricasDto> {
    const db = this.prisma.db;
    const desde = periodo === 'semana' ? new Date(agora.getTime() - SEMANA_MS) : new Date(0);
    const semana = new Date(agora.getTime() - SEMANA_MS);

    const [pregoes, presencasSemana, interesses, vendedores, aprovados, pendentes, ativos, compradores] = await Promise.all([
      db.pregao.findMany({
        where: { status: 'encerrado', inicio: { gte: desde } },
        select: {
          id: true,
          inicio: true,
          categoria: { select: { nome: true } },
          presencas: { select: { usuarioId: true }, distinct: ['usuarioId'] },
          slots: {
            select: {
              fase: true,
              lote: { select: { vendedorId: true } },
              _count: { select: { interesses: true } },
              interesses: { where: { status: 'aceito' }, select: { id: true } },
            },
          },
        },
      }),
      db.presencaSala.findMany({ where: { entrouEm: { gte: semana } }, select: { usuarioId: true, pregaoId: true } }),
      db.interesse.findMany({ where: { criadoEm: { gte: desde } }, select: { status: true, criadoEm: true, decididoEm: true, resultadoVenda: true } }),
      db.empresa.findMany({ where: { papel: 'vendedor' }, select: { disposicaoPagar: true } }),
      db.empresa.count({ where: { papel: 'comprador', status: 'aprovada' } }),
      db.empresa.count({ where: { papel: 'comprador', status: 'pendente' } }),
      db.empresa.count({ where: { papel: 'vendedor', lotes: { some: { slots: { some: { inicio: { gte: semana } } } } } } }),
      db.empresa.findMany({
        where: { papel: 'comprador', criadaEm: { gte: desde } },
        select: {
          origem: true,
          status: true,
          _count: { select: { interesses: true } },
          usuarios: { select: { _count: { select: { presencas: true } } } },
        },
      }),
    ]);

    const porUsuario = new Map<string, Set<string>>();
    for (const p of presencasSemana) {
      if (!porUsuario.has(p.usuarioId)) porUsuario.set(p.usuarioId, new Set());
      porUsuario.get(p.usuarioId)!.add(p.pregaoId);
    }

    const { metricas, pregoes: lista } = calcularMetricas({
      pregoes: pregoes.map((p) => ({
        id: p.id,
        inicio: p.inicio,
        categoria: p.categoria.nome,
        presentes: p.presencas.map((x) => x.usuarioId),
        slots: p.slots.map((s) => ({ fase: s.fase, interesses: s._count.interesses, aceitos: s.interesses.length, vendedorId: s.lote.vendedorId })),
      })),
      presencasSemana: porUsuario,
      interesses,
      vendedores,
      compradores: { aprovados, pendentes },
      vendedoresAtivosSemana: ativos,
    });
    const origens = calcularOrigens(
      compradores.map((c) => ({
        origem: c.origem,
        status: c.status,
        interesses: c._count.interesses,
        presencas: c.usuarios.reduce((n, u) => n + u._count.presencas, 0),
      })),
    );
    return { periodo, metricas, pregoes: lista, origens };
  }
}
