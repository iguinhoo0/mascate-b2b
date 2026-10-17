import { BadRequestException, ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import {
  MENSAGEM_RECUSA_INTERESSE,
  motivoRecusaInteresse,
  precoLeadCentavos,
  valorTotalLoteCentavos,
  type MeuInteresseDto,
  type RegistrarInteresse,
  type StatusInteresseComprador,
} from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { UsuarioDaSessao } from '../auth/auth.service';

const situacaoComprador: Record<'aguardando' | 'aceito' | 'recusado', StatusInteresseComprador> = {
  aguardando: 'aguardando',
  aceito: 'vendedor_vai_entrar_em_contato',
  recusado: 'nao_seguiu',
};

@Injectable()
export class InteressesService {
  constructor(private readonly prisma: PrismaService) {}

  /** "Tenho interesse" na sala. Regras em motivoRecusaInteresse (packages/shared). */
  async registrar(pregaoId: string, dados: RegistrarInteresse, usuario: UsuarioDaSessao, agora = new Date()) {
    if (usuario.papel !== 'comprador' || !usuario.empresaId) {
      throw new ForbiddenException({ mensagem: 'Só compradores demonstram interesse.' });
    }
    const db = this.prisma.db;
    const [pregao, slot] = await Promise.all([
      db.pregao.findUnique({ where: { id: pregaoId }, select: { status: true } }),
      db.slot.findUnique({
        where: { id: dados.slotId },
        select: { pregaoId: true, loteId: true, inicio: true, fim: true, lote: { select: { precoUnitarioCentavos: true, quantidadeTotal: true } } },
      }),
    ]);
    if (!pregao) throw new BadRequestException({ mensagem: MENSAGEM_RECUSA_INTERESSE.pregao_fora_do_ar });

    const motivo = motivoRecusaInteresse({
      empresaStatus: usuario.empresa?.status ?? null,
      pregaoStatus: pregao.status,
      pregaoId,
      slot,
      agora,
    });
    if (motivo) {
      const Erro = motivo === 'nao_aprovado' ? ForbiddenException : BadRequestException;
      throw new Erro({ mensagem: MENSAGEM_RECUSA_INTERESSE[motivo], motivo });
    }

    try {
      await db.interesse.create({
        data: {
          pregaoId,
          slotId: dados.slotId,
          loteId: slot!.loteId,
          empresaId: usuario.empresaId,
          usuarioId: usuario.id,
          quantidade: dados.quantidade ?? null,
          observacao: dados.observacao || null,
          precoLeadCentavos: precoLeadCentavos(valorTotalLoteCentavos(slot!.lote.precoUnitarioCentavos, slot!.lote.quantidadeTotal)),
        },
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        throw new ConflictException({ mensagem: 'Você já demonstrou interesse neste lote.' });
      }
      throw e;
    }
    return { ok: true };
  }

  /**
   * Exclusão a pedido do comprador (LGPD): apaga nome e contatos e encerra as sessões.
   * Os interesses ficam sem dados pessoais, só para as métricas. Contatos já repassados
   * a vendedores antes da exclusão não têm como ser recolhidos (dito na política).
   */
  async excluirConta(usuario: UsuarioDaSessao) {
    if (usuario.papel !== 'comprador') throw new ForbiddenException({ mensagem: 'Só a conta de comprador pode ser excluída por aqui.' });
    const db = this.prisma.db;
    const marca = `excluido-${usuario.id}@mascate.invalid`;
    await db.$transaction([
      db.sessao.deleteMany({ where: { usuarioId: usuario.id } }),
      db.usuario.update({ where: { id: usuario.id }, data: { nome: 'Conta excluída', email: marca, whatsapp: null } }),
      ...(usuario.empresaId
        ? [
            db.empresa.update({
              where: { id: usuario.empresaId },
              data: { contatoNome: null, contatoEmail: null, whatsapp: null, status: 'recusada', notasAdmin: 'Conta excluída a pedido do comprador.' },
            }),
            db.interesse.updateMany({ where: { empresaId: usuario.empresaId }, data: { observacao: null } }),
          ]
        : []),
    ]);
    return { ok: true };
  }

  async meus(usuario: UsuarioDaSessao): Promise<MeuInteresseDto[]> {
    if (!usuario.empresaId) return [];
    const lista = await this.prisma.db.interesse.findMany({
      where: { empresaId: usuario.empresaId },
      orderBy: { criadoEm: 'desc' },
      select: {
        id: true,
        quantidade: true,
        observacao: true,
        status: true,
        criadoEm: true,
        pregao: { select: { inicio: true } },
        // Só dados do lote: nada do vendedor (anonimato).
        lote: { select: { nome: true, precoUnitarioCentavos: true, unidade: true, categoria: { select: { nome: true } } } },
      },
    });
    return lista.map((i) => ({
      id: i.id,
      lote: i.lote.nome,
      categoria: i.lote.categoria.nome,
      precoUnitarioCentavos: i.lote.precoUnitarioCentavos,
      unidade: i.lote.unidade,
      quantidade: i.quantidade,
      observacao: i.observacao,
      pregaoInicio: i.pregao.inicio.toISOString(),
      situacao: situacaoComprador[i.status],
      criadoEm: i.criadoEm.toISOString(),
    }));
  }
}
