import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { acaoDoMotor, planejarRepescagem, proximoMarco, slotNoPalco, type SlotMotor } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { CACHE_PROXIMOS, CachePublicoService } from '../cache/cache-publico.service';
import { PregaoGateway } from './pregao.gateway';

/**
 * Motor do pregão. Não guarda estado do pregão: a cada marco (virada de slot ou
 * de fase) lê o banco, aplica a transição e agenda o próximo marco.
 * Fora dos horários de pregão não consulta o banco, para o Neon hibernar.
 */
@Injectable()
export class MotorPregaoService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MotorPregaoService.name);
  /** Próximo instante (ms) em que o motor precisa olhar o banco. Só um agendamento, não é estado do pregão. */
  private proximo: number | null = null;
  private processando = false;
  /** Último slot avisado por pregão, só para não repetir o evento. */
  private ultimoSlotAvisado = new Map<string, string | null>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PregaoGateway,
    private readonly cache: CachePublicoService,
  ) {}

  async onApplicationBootstrap() {
    if (!process.env.DATABASE_URL) return;
    await this.processar().catch((e) => this.logger.error(`Falha ao iniciar o motor: ${String(e)}`));
  }

  /** Chamado pelo admin depois de publicar, editar ou despublicar um pregão. */
  async reagendar() {
    await this.processar();
  }

  @Interval(1000)
  async tick() {
    if (this.proximo === null || Date.now() < this.proximo) return;
    await this.processar().catch((e) => {
      this.logger.error(`Falha no motor: ${String(e)}`);
      this.proximo = Date.now() + 5000; // tenta de novo em 5 s
    });
  }

  async processar(agora = new Date()) {
    if (this.processando) return;
    this.processando = true;
    try {
      const db = this.prisma.db;
      const pregoes = await db.pregao.findMany({
        where: { status: { in: ['publicado', 'ao_vivo', 'repescagem'] } },
        select: {
          id: true,
          status: true,
          duracaoRepescagemSegundos: true,
          maxLotesRepescagem: true,
          slots: { select: { id: true, loteId: true, fase: true, ordem: true, inicio: true, fim: true } },
        },
      });

      let proximo: number | null = null;
      for (const p of pregoes) {
        let status = p.status;
        let slots: SlotMotor[] = p.slots;
        // Aplica as transições pendentes (pode haver mais de uma se a API ficou fora do ar).
        for (let i = 0; i < 3; i++) {
          const acao = acaoDoMotor(status, slots, agora);
          if (!acao) break;
          ({ status, slots } = await this.aplicar(p, acao, slots, agora));
        }

        const noPalco = slotNoPalco(slots, agora)?.id ?? null;
        if (this.ultimoSlotAvisado.get(p.id) !== noPalco) {
          if (this.ultimoSlotAvisado.has(p.id)) this.gateway.slotMudou(p.id);
          this.ultimoSlotAvisado.set(p.id, noPalco);
        }
        if (status === 'encerrado') {
          this.ultimoSlotAvisado.delete(p.id);
          continue;
        }
        const marco = proximoMarco(slots, agora)?.getTime() ?? agora.getTime() + 1000;
        proximo = proximo === null ? marco : Math.min(proximo, marco);
      }
      this.proximo = proximo;
    } finally {
      this.processando = false;
    }
  }

  private async aplicar(
    p: { id: string; duracaoRepescagemSegundos: number; maxLotesRepescagem: number },
    acao: 'iniciar' | 'abrir_repescagem' | 'encerrar',
    slots: SlotMotor[],
    agora: Date,
  ): Promise<{ status: 'ao_vivo' | 'repescagem' | 'encerrado'; slots: SlotMotor[] }> {
    const db = this.prisma.db;
    // Toda mudança de fase muda a lista pública de próximos pregões.
    this.cache.invalidar(CACHE_PROXIMOS);

    if (acao === 'iniciar') {
      await db.pregao.updateMany({ where: { id: p.id, status: 'publicado' }, data: { status: 'ao_vivo' } });
      this.gateway.faseMudou(p.id, 'ao_vivo');
      return { status: 'ao_vivo', slots };
    }

    if (acao === 'encerrar') {
      await db.pregao.updateMany({
        where: { id: p.id, status: { in: ['publicado', 'ao_vivo', 'repescagem'] } },
        data: { status: 'encerrado', encerradoEm: agora },
      });
      this.gateway.faseMudou(p.id, 'encerrado');
      return { status: 'encerrado', slots };
    }

    // Repescagem: lotes do principal sem nenhum interesse.
    const principais = slots.filter((s) => s.fase === 'principal');
    const comInteresse = await db.interesse.findMany({
      where: { pregaoId: p.id, slot: { fase: 'principal' } },
      select: { loteId: true },
      distinct: ['loteId'],
    });
    const plano = planejarRepescagem(
      principais,
      new Set(comInteresse.map((i) => i.loteId)),
      p.duracaoRepescagemSegundos,
      p.maxLotesRepescagem,
    );

    const novos = await db.$transaction(async (tx) => {
      // Só um processo abre a repescagem (proteção se houver mais de uma instância).
      const mudou = await tx.pregao.updateMany({
        where: { id: p.id, status: 'ao_vivo' },
        data: { status: 'repescagem' },
      });
      if (mudou.count === 0) return null;
      await tx.slot.createMany({
        data: plano.map((s) => ({ pregaoId: p.id, loteId: s.loteId, fase: 'repescagem' as const, ordem: s.ordem, inicio: s.inicio, fim: s.fim })),
      });
      return tx.slot.findMany({
        where: { pregaoId: p.id },
        select: { id: true, loteId: true, fase: true, ordem: true, inicio: true, fim: true },
      });
    });

    this.gateway.faseMudou(p.id, 'repescagem');
    if (!novos) {
      const atuais = await db.slot.findMany({
        where: { pregaoId: p.id },
        select: { id: true, loteId: true, fase: true, ordem: true, inicio: true, fim: true },
      });
      return { status: 'repescagem', slots: atuais };
    }
    return { status: 'repescagem', slots: novos };
  }
}
