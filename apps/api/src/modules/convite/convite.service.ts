import { Injectable } from '@nestjs/common';
import type { ConviteDto } from '@mascate/shared';
import { randomInt } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import type { UsuarioDaSessao } from '../auth/auth.service';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I

@Injectable()
export class ConviteService {
  constructor(private readonly prisma: PrismaService) {}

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
