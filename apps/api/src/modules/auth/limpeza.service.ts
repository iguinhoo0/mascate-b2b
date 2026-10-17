import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';

const DIA = 86_400_000;
/** Presença alimenta as métricas da validação: guarda pouco mais de um ano. */
const RETENCAO_PRESENCA_DIAS = 400;
/** Avise-me: quem não virou cadastro em um ano sai da lista (LGPD: guardar só o necessário). */
const RETENCAO_AVISO_DIAS = 365;

/** Limpeza diária das tabelas que só crescem. Roda de madrugada (acorda o Neon uma vez por dia). */
@Injectable()
export class LimpezaService {
  private readonly logger = new Logger(LimpezaService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('10 4 * * *', { timeZone: 'America/Sao_Paulo' })
  async limpar(agora = new Date()) {
    if (!process.env.DATABASE_URL) return;
    const db = this.prisma.db;
    const [sessoes, codigos, presencas, avisos] = await Promise.all([
      db.sessao.deleteMany({ where: { expiraEm: { lt: agora } } }),
      // Códigos ficam 2 dias: os limites de envio olham as últimas 24h.
      db.codigoLogin.deleteMany({ where: { criadoEm: { lt: new Date(agora.getTime() - 2 * DIA) } } }),
      db.presencaSala.deleteMany({ where: { entrouEm: { lt: new Date(agora.getTime() - RETENCAO_PRESENCA_DIAS * DIA) } } }),
      db.avisoCategoria.deleteMany({ where: { criadoEm: { lt: new Date(agora.getTime() - RETENCAO_AVISO_DIAS * DIA) } } }),
    ]);
    this.logger.log(`Limpeza: ${sessoes.count} sessões, ${codigos.count} códigos, ${presencas.count} presenças, ${avisos.count} avise-me.`);
  }
}
