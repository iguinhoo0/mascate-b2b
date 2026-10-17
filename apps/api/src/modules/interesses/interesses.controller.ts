import { Body, Controller, Delete, Get, Param, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { COOKIE_SESSAO, opcoesCookieSessao } from '../auth/cookie';
import { registrarInteresseSchema, type RegistrarInteresse } from '@mascate/shared';
import { Throttle } from '@nestjs/throttler';
import { LIMITE_INTERESSE } from '../../common/limites';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { UsuarioDaSessao } from '../auth/auth.service';
import { SessaoGuard, UsuarioAtual } from '../auth/sessao.guard';
import { InteressesService } from './interesses.service';

@Controller()
@UseGuards(SessaoGuard)
export class InteressesController {
  constructor(private readonly interesses: InteressesService) {}

  @Throttle(LIMITE_INTERESSE)
  @Post('pregoes/:id/interesses')
  registrar(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(registrarInteresseSchema)) body: RegistrarInteresse,
    @UsuarioAtual() usuario: UsuarioDaSessao,
  ) {
    return this.interesses.registrar(id, body, usuario);
  }

  /** LGPD: o comprador exclui a própria conta. */
  @Delete('comprador/conta')
  async excluirConta(@UsuarioAtual() usuario: UsuarioDaSessao, @Res({ passthrough: true }) res: Response) {
    await this.interesses.excluirConta(usuario);
    res.clearCookie(COOKIE_SESSAO, opcoesCookieSessao());
    return { ok: true };
  }

  @Get('comprador/interesses')
  meus(@UsuarioAtual() usuario: UsuarioDaSessao) {
    return this.interesses.meus(usuario);
  }
}
