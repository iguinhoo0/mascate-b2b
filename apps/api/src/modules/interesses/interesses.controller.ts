import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { registrarInteresseSchema, type RegistrarInteresse } from '@mascate/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { UsuarioDaSessao } from '../auth/auth.service';
import { SessaoGuard, UsuarioAtual } from '../auth/sessao.guard';
import { InteressesService } from './interesses.service';

@Controller()
@UseGuards(SessaoGuard)
export class InteressesController {
  constructor(private readonly interesses: InteressesService) {}

  @Post('pregoes/:id/interesses')
  registrar(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(registrarInteresseSchema)) body: RegistrarInteresse,
    @UsuarioAtual() usuario: UsuarioDaSessao,
  ) {
    return this.interesses.registrar(id, body, usuario);
  }

  @Get('comprador/interesses')
  meus(@UsuarioAtual() usuario: UsuarioDaSessao) {
    return this.interesses.meus(usuario);
  }
}
