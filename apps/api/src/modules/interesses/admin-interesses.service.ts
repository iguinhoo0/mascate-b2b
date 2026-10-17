import { Injectable, NotFoundException } from '@nestjs/common';
import type { AtualizarInteresse, ContagemInteressesDto, InteresseAdminDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';

const PRAZO_ACEITE_MS = 24 * 3600_000;

const selectInteresseAdmin = {
  id: true,
  status: true,
  criadoEm: true,
  decididoEm: true,
  vendedorAvisadoEm: true,
  contatoEnviadoEm: true,
  resultadoVenda: true,
  quantidade: true,
  observacao: true,
  precoLeadCentavos: true,
  empresaId: true,
  pregao: { select: { id: true, inicio: true, categoria: { select: { nome: true } } } },
  slot: { select: { fase: true } },
  lote: {
    select: {
      id: true,
      nome: true,
      precoUnitarioCentavos: true,
      unidade: true,
      vendedor: { select: { razaoSocial: true, nomeFantasia: true, cnpj: true, contatoNome: true, whatsapp: true } },
    },
  },
  usuario: { select: { nome: true, email: true, whatsapp: true } },
  empresa: { select: { razaoSocial: true, nomeFantasia: true, cnpj: true, cnaeDescricao: true, porte: true, cidade: true, uf: true, whatsapp: true } },
} as const;

@Injectable()
export class AdminInteressesService {
  constructor(private readonly prisma: PrismaService) {}

  async contagem(): Promise<ContagemInteressesDto> {
    const grupos = await this.prisma.db.interesse.groupBy({ by: ['status'], _count: { _all: true } });
    const n = (s: string) => grupos.find((g) => g.status === s)?._count._all ?? 0;
    return { aguardando: n('aguardando'), aceito: n('aceito'), recusado: n('recusado') };
  }

  async listar(status: InteresseAdminDto['status']): Promise<InteresseAdminDto[]> {
    const db = this.prisma.db;
    const lista = await db.interesse.findMany({
      where: { status },
      orderBy: { criadoEm: status === 'aguardando' ? 'asc' : 'desc' },
      take: 200,
      select: selectInteresseAdmin,
    });
    // Interesses anteriores de cada comprador (entra no perfil anônimo): uma consulta só.
    const historico = await db.interesse.findMany({
      where: { empresaId: { in: [...new Set(lista.map((i) => i.empresaId))] } },
      select: { empresaId: true, criadoEm: true },
    });
    const anteriores = lista.map(
      (i) => historico.filter((h) => h.empresaId === i.empresaId && h.criadoEm.getTime() < i.criadoEm.getTime()).length,
    );
    return lista.map((i, k) => ({
      id: i.id,
      status: i.status,
      criadoEm: i.criadoEm.toISOString(),
      prazo: new Date(i.criadoEm.getTime() + PRAZO_ACEITE_MS).toISOString(),
      decididoEm: i.decididoEm?.toISOString() ?? null,
      vendedorAvisadoEm: i.vendedorAvisadoEm?.toISOString() ?? null,
      contatoEnviadoEm: i.contatoEnviadoEm?.toISOString() ?? null,
      resultadoVenda: i.resultadoVenda,
      quantidade: i.quantidade,
      observacao: i.observacao,
      precoLeadCentavos: i.precoLeadCentavos,
      pregao: { id: i.pregao.id, inicio: i.pregao.inicio.toISOString(), categoria: i.pregao.categoria.nome },
      fase: i.slot.fase,
      lote: { id: i.lote.id, nome: i.lote.nome, precoUnitarioCentavos: i.lote.precoUnitarioCentavos, unidade: i.lote.unidade },
      vendedor: i.lote.vendedor,
      comprador: {
        razaoSocial: i.empresa.razaoSocial,
        nomeFantasia: i.empresa.nomeFantasia,
        cnpj: i.empresa.cnpj,
        responsavel: i.usuario.nome,
        whatsapp: i.usuario.whatsapp ?? i.empresa.whatsapp,
        email: i.usuario.email,
        segmento: i.empresa.cnaeDescricao,
        porte: i.empresa.porte,
        cidade: i.empresa.cidade,
        uf: i.empresa.uf,
        interessesAnteriores: anteriores[k],
      },
    }));
  }

  async atualizar(id: string, dados: AtualizarInteresse, agora = new Date()) {
    const db = this.prisma.db;
    const atual = await db.interesse.findUnique({ where: { id }, select: { status: true } });
    if (!atual) throw new NotFoundException({ mensagem: 'Interesse não encontrado.' });
    await db.interesse.update({
      where: { id },
      data: {
        ...(dados.status ? { status: dados.status, decididoEm: dados.status === 'aguardando' ? null : agora } : {}),
        ...(dados.resultadoVenda ? { resultadoVenda: dados.resultadoVenda } : {}),
        ...(dados.vendedorAvisado ? { vendedorAvisadoEm: agora } : {}),
        ...(dados.contatoEnviado ? { contatoEnviadoEm: agora } : {}),
      },
    });
    return { ok: true };
  }
}
