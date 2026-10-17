import { Controller, Get, UseGuards } from '@nestjs/common';
import type { UsuarioDaSessao } from '../auth/auth.service';
import { SessaoGuard, UsuarioAtual } from '../auth/sessao.guard';
import { ConviteService } from './convite.service';

@Controller('comprador')
@UseGuards(SessaoGuard)
export class ConviteController {
  constructor(private readonly convites: ConviteService) {}

  /** Comprador aprovado: link de convite. `null` para quem ainda não foi aprovado. */
  @Get('convite')
  async convite(@UsuarioAtual() usuario: UsuarioDaSessao) {
    return { convite: await this.convites.convite(usuario) };
  }
}
