import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { pedirCodigoSchema, validarCodigoSchema } from '@mascate/shared';
import { z } from 'zod';
import { Throttle } from '@nestjs/throttler';
import { LIMITE_ENTRAR, LIMITE_PEDIR_CODIGO } from '../../common/limites';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { AuthService, type UsuarioDaSessao } from './auth.service';
import { COOKIE_SESSAO, opcoesCookieSessao } from './cookie';
import { SessaoGuard, UsuarioAtual } from './sessao.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Throttle(LIMITE_PEDIR_CODIGO)
  @Post('codigo')
  @HttpCode(200)
  async pedirCodigo(@Body(new ZodValidationPipe(pedirCodigoSchema)) body: z.infer<typeof pedirCodigoSchema>) {
    await this.auth.pedirCodigo(body.email);
    return { ok: true };
  }

  @Throttle(LIMITE_ENTRAR)
  @Post('entrar')
  @HttpCode(200)
  async entrar(
    @Body(new ZodValidationPipe(validarCodigoSchema)) body: z.infer<typeof validarCodigoSchema>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, expiraEm, usuario } = await this.auth.entrar(body.email, body.codigo);
    res.cookie(COOKIE_SESSAO, token, opcoesCookieSessao(expiraEm));
    return AuthService.paraDto(usuario);
  }

  @Post('sair')
  @HttpCode(200)
  async sair(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[COOKIE_SESSAO] as string | undefined;
    if (token) await this.auth.sair(token);
    res.clearCookie(COOKIE_SESSAO, opcoesCookieSessao());
    return { ok: true };
  }

  @Get('eu')
  @UseGuards(SessaoGuard)
  eu(@UsuarioAtual() usuario: UsuarioDaSessao) {
    return AuthService.paraDto(usuario);
  }
}
