import { Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import type { UsuarioDaSessao } from '../auth/auth.service';
import { SessaoGuard, UsuarioAtual } from '../auth/sessao.guard';
import { PregoesService } from './pregoes.service';
import { SalaService } from './sala.service';

@Controller('pregoes')
export class PregoesController {
  constructor(
    private readonly pregoes: PregoesService,
    private readonly sala: SalaService,
  ) {}

  /** Público: usado na página inicial e em "Próximos pregões". */
  @Get('proximos')
  proximos() {
    return this.pregoes.proximos();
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
