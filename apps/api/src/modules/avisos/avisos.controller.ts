import { Body, Controller, Get, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { avisoCategoriaSchema, type AvisoCategoriaEntrada } from '@mascate/shared';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { LIMITE_CADASTRO } from '../../common/limites';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { UsuarioDaSessao } from '../auth/auth.service';
import { Papeis, SessaoGuard, UsuarioAtual } from '../auth/sessao.guard';
import { AvisosService } from './avisos.service';

@Controller()
export class AvisosController {
  constructor(private readonly avisos: AvisosService) {}

  /** Público: "Avise-me desta categoria". */
  @Throttle(LIMITE_CADASTRO)
  @Post('avisos')
  @HttpCode(200)
  inscrever(@Body(new ZodValidationPipe(avisoCategoriaSchema)) body: AvisoCategoriaEntrada) {
    return this.avisos.inscrever(body);
  }

  /** Comprador aprovado: link de convite. `null` para quem ainda não foi aprovado. */
  @Get('comprador/convite')
  @UseGuards(SessaoGuard)
  async convite(@UsuarioAtual() usuario: UsuarioDaSessao) {
    return { convite: await this.avisos.convite(usuario) };
  }
}

@Controller('admin')
@UseGuards(SessaoGuard)
@Papeis('admin')
export class AdminAvisosController {
  constructor(private readonly avisos: AvisosService) {}

  @Get('avisos')
  listar(@Query('categoriaId', new ZodValidationPipe(z.string().max(40).optional())) categoriaId?: string) {
    return this.avisos.listar(categoriaId);
  }
}
