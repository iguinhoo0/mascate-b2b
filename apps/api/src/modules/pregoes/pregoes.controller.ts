import { Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import type { UsuarioDaSessao } from '../auth/auth.service';
import { SessaoGuard, UsuarioAtual } from '../auth/sessao.guard';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { PregoesService } from './pregoes.service';

const idSchema = z.string().regex(/^[a-z0-9]{10,40}$/, 'Pregão não encontrado');
import { SalaService } from './sala.service';

@Controller('pregoes')
export class PregoesController {
  constructor(
    private readonly pregoes: PregoesService,
    private readonly sala: SalaService,
  ) {}

  /** Público, sem preço: usado na página inicial e no link de divulgação. */
  @Get('proximos')
  proximos() {
    return this.pregoes.proximos();
  }

  /** Mesma lista, com preço — exige login (qualquer papel). Usado em "Próximos pregões" do comprador. */
  @Get('proximos/comprador')
  @UseGuards(SessaoGuard)
  proximosComprador() {
    return this.pregoes.proximosComprador();
  }

  /** Público: página do pregão para divulgação (/p/<id>). */
  @Get(':id/publico')
  publico(@Param('id', new ZodValidationPipe(idSchema)) id: string) {
    return this.pregoes.publico(id);
  }

  /** Estado da sala (lote no palco, cronômetro). Exige login; pendente também assiste. */
  @Get(':id/sala')
  @UseGuards(SessaoGuard)
  estado(@Param('id') id: string, @UsuarioAtual() usuario: UsuarioDaSessao) {
    return this.sala.estado(id, usuario);
  }

  @Post(':id/presenca')
  @HttpCode(200)
  @UseGuards(SessaoGuard)
  presenca(@Param('id') id: string, @UsuarioAtual() usuario: UsuarioDaSessao) {
    return this.sala.registrarPresenca(id, usuario);
  }
}
