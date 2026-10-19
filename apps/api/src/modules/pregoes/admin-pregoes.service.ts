import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { planejarSlots, type PregaoAdminDto, type PregaoEntrada } from '@mascate/shared';
import type { Prisma } from '@mascate/db';
import { PrismaService } from '../../prisma/prisma.service';
import { urlDaFoto } from '../arquivos/armazenamento.service';
import { CACHE_PROXIMOS, CachePublicoService } from '../cache/cache-publico.service';
import { MotorPregaoService } from './motor.service';

const selectPregaoAdmin = {
  id: true,
  titulo: true,
  inicio: true,
  status: true,
  duracaoLoteSegundos: true,
  duracaoRepescagemSegundos: true,
  maxLotesRepescagem: true,
  categoria: { select: { id: true, nome: true } },
  slots: {
    orderBy: [{ fase: 'asc' }, { ordem: 'asc' }],
    select: {
      id: true,
      fase: true,
      ordem: true,
      inicio: true,
      fim: true,
      lote: {
        select: {
          id: true,
          nome: true,
          subcategoria: { select: { nome: true } },
          vendedor: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
        },
      },
      _count: { select: { interesses: true } },
    },
  },
  _count: { select: { interesses: true } },
  presencas: { select: { usuarioId: true }, distinct: ['usuarioId'] as ['usuarioId'] },
} satisfies Prisma.PregaoSelect;

type PregaoSelecionado = {
  id: string;
  titulo: string | null;
  inicio: Date;
  status: PregaoAdminDto['status'];
  duracaoLoteSegundos: number;
  duracaoRepescagemSegundos: number;
  maxLotesRepescagem: number;
  categoria: { id: string; nome: string };
  slots: {
    id: string;
    fase: 'principal' | 'repescagem';
    ordem: number;
    inicio: Date;
    fim: Date;
    lote: { id: string; nome: string; subcategoria: { nome: string } | null; vendedor: { id: string; razaoSocial: string; nomeFantasia: string | null } };
    _count: { interesses: number };
  }[];
  _count: { interesses: number };
  presencas: { usuarioId: string }[];
};


export function paraPregaoAdminDto(p: PregaoSelecionado): PregaoAdminDto {
  const principais = p.slots.filter((s) => s.fase === 'principal');
  return {
    id: p.id,
    categoria: p.categoria,
    titulo: p.titulo,
    inicio: p.inicio.toISOString(),
    fimPrincipal: principais.length ? new Date(Math.max(...principais.map((s) => s.fim.getTime()))).toISOString() : null,
    status: p.status,
    duracaoLoteSegundos: p.duracaoLoteSegundos,
    duracaoRepescagemSegundos: p.duracaoRepescagemSegundos,
    maxLotesRepescagem: p.maxLotesRepescagem,
    slots: p.slots.map((s) => ({
      id: s.id,
      fase: s.fase,
      ordem: s.ordem,
      inicio: s.inicio.toISOString(),
      fim: s.fim.toISOString(),
      lote: {
        id: s.lote.id,
        nome: s.lote.nome,
        subcategoria: s.lote.subcategoria?.nome ?? null,
        vendedorId: s.lote.vendedor.id,
        vendedor: s.lote.vendedor.nomeFantasia ?? s.lote.vendedor.razaoSocial,
      },
      interesses: s._count.interesses,
    })),
    interesses: p._count.interesses,
    presentes: p.presencas.length,
  };
}

@Injectable()
export class AdminPregoesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly motor: MotorPregaoService,
    private readonly cache: CachePublicoService,
  ) {}

  async listar(): Promise<PregaoAdminDto[]> {
    const lista = await this.prisma.db.pregao.findMany({ orderBy: { inicio: 'desc' }, take: 100, select: selectPregaoAdmin });
    return lista.map(paraPregaoAdminDto);
  }

  async obter(id: string): Promise<PregaoAdminDto> {
    const p = await this.prisma.db.pregao.findUnique({ where: { id }, select: selectPregaoAdmin });
    if (!p) throw new NotFoundException({ mensagem: 'Pregão não encontrado.' });
    return paraPregaoAdminDto(p);
  }

  /** Lotes aprovados da categoria, para montar o pregão. */
  async lotesDisponiveis(categoriaId: string) {
    return this.prisma.db.lote.findMany({
      where: { status: 'aprovado', categoriaId },
      orderBy: { nome: 'asc' },
      select: {
        id: true,
        nome: true,
        subcategoria: { select: { nome: true } },
        vendedor: { select: { id: true, razaoSocial: true, nomeFantasia: true } },
        fotos: { select: { url: true }, orderBy: { ordem: 'asc' }, take: 1 },
        _count: { select: { slots: true } },
      },
    }).then((l) =>
      l.map((x) => ({
        id: x.id,
        nome: x.nome,
        subcategoria: x.subcategoria?.nome ?? null,
        vendedorId: x.vendedor.id,
        vendedor: x.vendedor.nomeFantasia ?? x.vendedor.razaoSocial,
        foto: x.fotos[0] ? urlDaFoto(x.fotos[0].url) : null,
        vezesEmPregao: x._count.slots,
      })),
    );
  }

  private async validar(dados: PregaoEntrada, agora: Date) {
    const inicio = new Date(dados.inicio);
    if (inicio.getTime() <= agora.getTime()) {
      throw new BadRequestException({ mensagem: 'O início do pregão precisa ser no futuro.', campos: { inicio: ['Escolha um horário futuro'] } });
    }
    if (new Set(dados.loteIds).size !== dados.loteIds.length) {
      throw new BadRequestException({ mensagem: 'Um lote está repetido na ordem.' });
    }
    const lotes = await this.prisma.db.lote.findMany({
      where: { id: { in: dados.loteIds } },
      select: { id: true, status: true, categoriaId: true, nome: true },
    });
    for (const id of dados.loteIds) {
      const l = lotes.find((x) => x.id === id);
      if (!l) throw new BadRequestException({ mensagem: 'Lote não encontrado.' });
      if (l.status !== 'aprovado') throw new BadRequestException({ mensagem: `"${l.nome}" não está aprovado.` });
      if (l.categoriaId !== dados.categoriaId) {
        throw new BadRequestException({ mensagem: `"${l.nome}" é de outra categoria. Cada pregão tem uma única categoria.` });
      }
    }
    return inicio;
  }

  private dadosPregao(dados: PregaoEntrada, inicio: Date) {
    return {
      categoriaId: dados.categoriaId,
      titulo: dados.titulo || null,
      inicio,
      duracaoLoteSegundos: dados.duracaoLoteSegundos,
      duracaoRepescagemSegundos: dados.duracaoRepescagemSegundos,
      maxLotesRepescagem: dados.maxLotesRepescagem,
    };
  }

  async criar(dados: PregaoEntrada, agora = new Date()): Promise<PregaoAdminDto> {
    const inicio = await this.validar(dados, agora);
    const plano = planejarSlots(inicio, dados.loteIds, dados.duracaoLoteSegundos);
    const p = await this.prisma.db.pregao.create({
      data: {
        ...this.dadosPregao(dados, inicio),
        slots: { create: plano.map((s) => ({ loteId: s.loteId, fase: 'principal' as const, ordem: s.ordem, inicio: s.inicio, fim: s.fim })) },
      },
      select: { id: true },
    });
    return this.obter(p.id);
  }

  /** Edita data, parâmetros e ordem. Só antes de o pregão começar. */
  async atualizar(id: string, dados: PregaoEntrada, agora = new Date()): Promise<PregaoAdminDto> {
    const atual = await this.prisma.db.pregao.findUnique({ where: { id }, select: { status: true, inicio: true } });
    if (!atual) throw new NotFoundException({ mensagem: 'Pregão não encontrado.' });
    if (!['rascunho', 'publicado'].includes(atual.status) || atual.inicio.getTime() <= agora.getTime()) {
      throw new BadRequestException({ mensagem: 'Pregão já começou: a ordem está travada.' });
    }
    const inicio = await this.validar(dados, agora);
    if (atual.status === 'publicado' && !dados.loteIds.length) {
      throw new BadRequestException({ mensagem: 'Pregão publicado precisa de pelo menos 1 lote.' });
    }
    const plano = planejarSlots(inicio, dados.loteIds, dados.duracaoLoteSegundos);
    await this.prisma.db.$transaction([
      this.prisma.db.slot.deleteMany({ where: { pregaoId: id } }),
      this.prisma.db.pregao.update({
        where: { id },
        data: {
          ...this.dadosPregao(dados, inicio),
          slots: { create: plano.map((s) => ({ loteId: s.loteId, fase: 'principal' as const, ordem: s.ordem, inicio: s.inicio, fim: s.fim })) },
        },
      }),
    ]);
    if (atual.status === 'publicado') await this.motor.reagendar();
    this.cache.invalidar(CACHE_PROXIMOS);
    return this.obter(id);
  }

  /** Copia categoria, parâmetros e os lotes ainda aprovados como um rascunho novo, pra agilizar a montagem. */
  async duplicar(id: string, agora = new Date()): Promise<PregaoAdminDto> {
    const original = await this.prisma.db.pregao.findUnique({
      where: { id },
      select: {
        categoriaId: true,
        titulo: true,
        duracaoLoteSegundos: true,
        duracaoRepescagemSegundos: true,
        maxLotesRepescagem: true,
        slots: { where: { fase: 'principal' }, orderBy: { ordem: 'asc' }, select: { loteId: true, lote: { select: { status: true } } } },
      },
    });
    if (!original) throw new NotFoundException({ mensagem: 'Pregão não encontrado.' });
    const loteIds = original.slots.filter((s) => s.lote.status === 'aprovado').map((s) => s.loteId);
    // Data só pra passar da validação (precisa ser futura); o admin ajusta antes de publicar.
    const inicio = new Date(agora.getTime() + 24 * 3600_000);
    return this.criar(
      {
        categoriaId: original.categoriaId,
        titulo: original.titulo ? `${original.titulo} (cópia)` : null,
        inicio: inicio.toISOString(),
        duracaoLoteSegundos: original.duracaoLoteSegundos,
        duracaoRepescagemSegundos: original.duracaoRepescagemSegundos,
        maxLotesRepescagem: original.maxLotesRepescagem,
        loteIds,
      },
      agora,
    );
  }

  async publicar(id: string, agora = new Date()): Promise<PregaoAdminDto> {
    const p = await this.obter(id);
    if (p.status !== 'rascunho') throw new BadRequestException({ mensagem: 'Só um rascunho pode ser publicado.' });
    if (new Date(p.inicio).getTime() <= agora.getTime()) {
      throw new BadRequestException({ mensagem: 'O horário de início já passou. Ajuste a data antes de publicar.' });
    }
    if (!p.slots.length) throw new BadRequestException({ mensagem: 'Adicione pelo menos 1 lote antes de publicar.' });
    await this.prisma.db.pregao.update({ where: { id }, data: { status: 'publicado', publicadoEm: agora } });
    await this.motor.reagendar();
    this.cache.invalidar(CACHE_PROXIMOS);
    return this.obter(id);
  }

  async despublicar(id: string, agora = new Date()): Promise<PregaoAdminDto> {
    const r = await this.prisma.db.pregao.updateMany({
      where: { id, status: 'publicado', inicio: { gt: agora } },
      data: { status: 'rascunho', publicadoEm: null },
    });
    if (!r.count) throw new BadRequestException({ mensagem: 'Só dá para despublicar antes do início.' });
    await this.motor.reagendar();
    this.cache.invalidar(CACHE_PROXIMOS);
    return this.obter(id);
  }

  async excluir(id: string): Promise<{ ok: true }> {
    const r = await this.prisma.db.pregao.deleteMany({ where: { id, status: 'rascunho' } });
    if (!r.count) throw new BadRequestException({ mensagem: 'Só rascunhos podem ser excluídos.' });
    return { ok: true };
  }
}
