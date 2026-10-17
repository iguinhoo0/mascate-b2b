import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { slotNoPalco, type LoteCompradorDto, type SalaEstadoDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { urlDaFoto } from '../arquivos/armazenamento.service';
import type { UsuarioDaSessao } from '../auth/auth.service';
import { validadeParaTexto } from '../lotes/lotes.mapper';

/**
 * Campos do lote que o COMPRADOR pode ver. Nada do vendedor aqui
 * (regra de anonimato): não adicione relação com `vendedor`.
 */
export const selectLoteComprador = {
  nome: true,
  descricao: true,
  precoUnitarioCentavos: true,
  unidade: true,
  quantidadeTotal: true,
  tipoMinimo: true,
  quantidadeMinima: true,
  valorMinimoCentavos: true,
  formasPagamento: true,
  frete: true,
  cidadeOrigem: true,
  ufOrigem: true,
  disponibilidade: true,
  validade: true,
  conservacao: true,
  registroSanitario: true,
  marca: true,
  categoria: { select: { nome: true } },
  subcategoria: { select: { nome: true } },
  fotos: { select: { url: true }, orderBy: { ordem: 'asc' as const } },
} as const;

type LoteComprador = {
  nome: string;
  descricao: string;
  precoUnitarioCentavos: number;
  unidade: string;
  quantidadeTotal: number;
  tipoMinimo: 'quantidade' | 'valor';
  quantidadeMinima: number | null;
  valorMinimoCentavos: number | null;
  formasPagamento: string[];
  frete: string;
  cidadeOrigem: string;
  ufOrigem: string;
  disponibilidade: string;
  validade: Date | null;
  conservacao: string | null;
  registroSanitario: string | null;
  marca: string | null;
  categoria: { nome: string };
  subcategoria: { nome: string } | null;
  fotos: { url: string }[];
};

export function paraLoteCompradorDto(l: LoteComprador): LoteCompradorDto {
  return {
    nome: l.nome,
    categoria: l.categoria.nome,
    subcategoria: l.subcategoria?.nome ?? null,
    descricao: l.descricao,
    fotos: l.fotos.map((f) => urlDaFoto(f.url)),
    precoUnitarioCentavos: l.precoUnitarioCentavos,
    unidade: l.unidade,
    quantidadeTotal: l.quantidadeTotal,
    tipoMinimo: l.tipoMinimo,
    quantidadeMinima: l.quantidadeMinima,
    valorMinimoCentavos: l.valorMinimoCentavos,
    formasPagamento: l.formasPagamento,
    frete: l.frete,
    cidadeOrigem: l.cidadeOrigem,
    ufOrigem: l.ufOrigem,
    disponibilidade: l.disponibilidade,
    validade: validadeParaTexto(l.validade),
    conservacao: l.conservacao,
    registroSanitario: l.registroSanitario,
    marca: l.marca,
  };
}

@Injectable()
export class SalaService {
  constructor(private readonly prisma: PrismaService) {}

  /** Estado da sala para o comprador. Sempre lido do banco. */
  async estado(pregaoId: string, usuario: UsuarioDaSessao, agora = new Date()): Promise<SalaEstadoDto> {
    if (usuario.empresa?.status === 'recusada') {
      throw new ForbiddenException({ mensagem: 'Seu cadastro não foi aprovado. Fale com a gente pelo WhatsApp.' });
    }
    const db = this.prisma.db;
    const p = await db.pregao.findUnique({
      where: { id: pregaoId },
      select: {
        id: true,
        inicio: true,
        status: true,
        categoria: { select: { nome: true } },
        slots: { select: { id: true, loteId: true, fase: true, ordem: true, inicio: true, fim: true }, orderBy: { inicio: 'asc' } },
      },
    });
    if (!p || p.status === 'rascunho') throw new NotFoundException({ mensagem: 'Pregão não encontrado.' });

    const slot = p.status === 'encerrado' ? undefined : slotNoPalco(p.slots, agora);
    const daFase = slot ? p.slots.filter((s) => s.fase === slot.fase) : [];
    const restantes = p.slots.filter((s) => s.inicio.getTime() > agora.getTime()).length;

    let lote: LoteCompradorDto | null = null;
    let jaDemonstrouInteresse = false;
    if (slot) {
      const [l, interesse] = await Promise.all([
        db.lote.findUnique({ where: { id: slot.loteId }, select: selectLoteComprador }),
        usuario.empresaId
          ? db.interesse.findUnique({
              where: { pregaoId_loteId_empresaId: { pregaoId: p.id, loteId: slot.loteId, empresaId: usuario.empresaId } },
              select: { id: true },
            })
          : null,
      ]);
      lote = l ? paraLoteCompradorDto(l) : null;
      jaDemonstrouInteresse = !!interesse;
    }

    return {
      pregaoId: p.id,
      categoria: p.categoria.nome,
      inicio: p.inicio.toISOString(),
      status: p.status,
      fase: slot?.fase ?? null,
      slotId: slot?.id ?? null,
      slotInicio: slot?.inicio.toISOString() ?? null,
      slotFim: slot?.fim.toISOString() ?? null,
      agoraServidor: agora.toISOString(),
      posicao: slot ? slot.ordem : 0,
      totalFase: daFase.length,
      lotesRestantes: restantes,
      lote,
      jaDemonstrouInteresse,
      podeDemonstrarInteresse: usuario.empresa?.status === 'aprovada',
    };
  }

  /** Registra a entrada do comprador na sala (métrica de presença). */
  async registrarPresenca(pregaoId: string, usuario: UsuarioDaSessao, agora = new Date()) {
    if (usuario.empresa?.status === 'recusada') return { ok: false };
    const db = this.prisma.db;
    // Uma presença por usuário a cada 10 min basta para a métrica.
    const recente = await db.presencaSala.findFirst({
      where: { pregaoId, usuarioId: usuario.id, entrouEm: { gt: new Date(agora.getTime() - 600_000) } },
      select: { id: true },
    });
    if (!recente) await db.presencaSala.create({ data: { pregaoId, usuarioId: usuario.id, entrouEm: agora } });
    return { ok: true };
  }
}
