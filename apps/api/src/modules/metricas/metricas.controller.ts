import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { Papeis, SessaoGuard } from '../auth/sessao.guard';
import { MetricasService } from './metricas.service';

const periodoSchema = z.enum(['semana', 'tudo']).default('semana');

@Controller('admin/metricas')
@UseGuards(SessaoGuard)
@Papeis('admin')
export class MetricasController {
  constructor(private readonly metricas: MetricasService) {}

  @Get()
  calcular(@Query('periodo', new ZodValidationPipe(periodoSchema)) periodo: z.infer<typeof periodoSchema>) {
    return this.metricas.calcular(periodo);
  }
}
