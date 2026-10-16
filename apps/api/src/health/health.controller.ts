import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  /** Usado pelo Railway para saber se a API subiu. Não toca no banco. */
  @Get()
  check() {
    return { ok: true, agora: new Date().toISOString() };
  }
}
