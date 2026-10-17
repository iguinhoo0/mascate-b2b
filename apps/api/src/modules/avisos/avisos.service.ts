import { Injectable } from '@nestjs/common';
import type { AvisoAdminDto, AvisoCategoriaEntrada, ConviteDto } from '@mascate/shared';
import { randomInt } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import type { UsuarioDaSessao } from '../auth/auth.service';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I

@Injectable()
export class AvisosService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * "Avise-me desta categoria". Resposta sempre igual (não revela quem já se inscreveu
   * nem quem já é cadastrado). Repetir o pedido só atualiza o WhatsApp.
   */
  async inscrever(dados: AvisoCategoriaEntrada): Promise<{ ok: true }> {
    const db = this.prisma.db;
    const categoria = await db.categoria.findUnique({ where: { id: dados.categoriaId }, select: { id: true } });
    if (!categoria) return { ok: true };
    await db.avisoCategoria.upsert({
      where: { cnpj_categoriaId: { cnpj: dados.cnpj, categoriaId: categoria.id } },
      create: {
        cnpj: dados.cnpj,
        categoriaId: categoria.id,
        whatsapp: dados.whatsapp,
        nome: dados.nome || null,
        origem: dados.origem ?? null,
      },
      update: { whatsapp: dados.whatsapp, ...(dados.nome ? { nome: dados.nome } : {}) },
    });
    return { ok: true };
  }

  /** Admin: lista para chamar no WhatsApp antes do pregão da categoria. */
  async listar(categoriaId?: string): Promise<AvisoAdminDto[]> {
    const db = this.prisma.db;
    const avisos = await db.avisoCategoria.findMany({
      where: categoriaId ? { categoriaId } : {},
      orderBy: { criadoEm: 'desc' },
      take: 2000,
      select: {
        id: true,
        cnpj: true,
        nome: true,
        whatsapp: true,
        origem: true,
        criadoEm: true,
        categoria: { select: { nome: true } },
      },
    });
    const cadastrados = new Set(
      (
        await db.empresa.findMany({
          where: { cnpj: { in: [...new Set(avisos.map((a) => a.cnpj))] } },
          select: { cnpj: true },
        })
      ).map((e) => e.cnpj),
    );
    return avisos.map((a) => ({
      id: a.id,
      categoria: a.categoria.nome,
      cnpj: a.cnpj,
      nome: a.nome,
      whatsapp: a.whatsapp,
      origem: a.origem,
      criadoEm: a.criadoEm.toISOString(),
      jaCadastrado: cadastrados.has(a.cnpj),
    }));
  }

  /** Link de convite do comprador aprovado. O código é criado na primeira vez. */
  async convite(usuario: UsuarioDaSessao): Promise<ConviteDto | null> {
    const db = this.prisma.db;
    if (!usuario.empresaId) return null;
    const empresa = await db.empresa.findUnique({
      where: { id: usuario.empresaId },
      select: { status: true, papel: true, codigoConvite: true, _count: { select: { indicados: true } } },
    });
    if (!empresa || empresa.papel !== 'comprador' || empresa.status !== 'aprovada') return null;

    let codigo = empresa.codigoConvite;
    for (let tentativa = 0; !codigo && tentativa < 5; tentativa++) {
      const novo = Array.from({ length: 8 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
      try {
        const r = await db.empresa.updateMany({ where: { id: usuario.empresaId, codigoConvite: null }, data: { codigoConvite: novo } });
        codigo = r.count === 1 ? novo : await this.codigoAtual(usuario.empresaId);
      } catch {
        // Colisão (raríssima) ou outro acesso gerou antes: relê e tenta de novo.
        codigo = await this.codigoAtual(usuario.empresaId);
      }
    }
    if (!codigo) return null;
    const web = process.env.WEB_URL ?? 'http://localhost:3000';
    return { codigo, link: `${web}/cadastro?convite=${codigo}`, indicados: empresa._count.indicados };
  }

  private async codigoAtual(empresaId: string) {
    const e = await this.prisma.db.empresa.findUnique({ where: { id: empresaId }, select: { codigoConvite: true } });
    return e?.codigoConvite ?? null;
  }
}
