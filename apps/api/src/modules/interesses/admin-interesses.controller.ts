import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { atualizarInteresseSchema, type AtualizarInteresse } from '@mascate/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { Papeis, SessaoGuard } from '../auth/sessao.guard';
import { AdminInteressesService } from './admin-interesses.service';

const statusSchema = z.enum(['aguardando', 'aceito', 'recusado']).default('aguardando');

@Controller('admin/interesses')
@UseGuards(SessaoGuard)
@Papeis('admin')
export class AdminInteressesController {
  constructor(private readonly interesses: AdminInteressesService) {}

  @Get('contagem')
  contagem() {
    return this.interesses.contagem();
  }

  @Get()
  listar(@Query('status', new ZodValidationPipe(statusSchema)) status: z.infer<typeof statusSchema>) {
    return this.interesses.listar(status);
  }

  @Patch(':id')
  atualizar(@Param('id') id: string, @Body(new ZodValidationPipe(atualizarInteresseSchema)) body: AtualizarInteresse) {
    return this.interesses.atualizar(id, body);
  }
}
