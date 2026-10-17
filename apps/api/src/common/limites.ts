import { ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerLimitDetail } from '@nestjs/throttler';

/**
 * Limites de chamadas por IP. Dois relógios valem para toda rota:
 *  - minuto: 120 chamadas por minuto
 *  - hora: 2.000 chamadas por hora
 * Rotas sensíveis apertam esses números com @Throttle (ver LIMITE_*).
 */
export const LIMITES_PADRAO = [
  { name: 'minuto', ttl: 60_000, limit: 120 },
  { name: 'hora', ttl: 3_600_000, limit: 2_000 },
];

const regra = (porMinuto: number, porHora: number) => ({
  minuto: { ttl: 60_000, limit: porMinuto },
  hora: { ttl: 3_600_000, limit: porHora },
});

export const LIMITE_PEDIR_CODIGO = regra(5, 20);
export const LIMITE_ENTRAR = regra(10, 60);
export const LIMITE_CONSULTA_CNPJ = regra(10, 60);
export const LIMITE_CADASTRO = regra(3, 10);
export const LIMITE_INTERESSE = regra(30, 400);

/** Mesmo guard do throttler, com a mensagem no formato da API. */
@Injectable()
export class LimiteGuard extends ThrottlerGuard {
  protected async throwThrottlingException(_ctx: ExecutionContext, detalhe: ThrottlerLimitDetail): Promise<void> {
    throw new HttpException(
      { mensagem: 'Muitas tentativas seguidas. Aguarde um pouco e tente de novo.', aguardarSegundos: Math.max(1, Math.ceil(detalhe.timeToBlockExpire)) }, // o throttler já entrega em segundos
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
