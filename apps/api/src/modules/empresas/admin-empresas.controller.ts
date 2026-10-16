import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import {
  atualizarEmpresaSchema,
  cadastroVendedorSchema,
  type AtualizarEmpresa,
  type CadastroVendedor,
} from '@mascate/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { Papeis, SessaoGuard } from '../auth/sessao.guard';
import { AdminEmpresasService } from './admin-empresas.service';

const papelSchema = z.enum(['comprador', 'vendedor']).default('comprador');

@Controller('admin')
@UseGuards(SessaoGuard)
@Papeis('admin')
export class AdminEmpresasController {
  constructor(private readonly admin: AdminEmpresasService) {}

  /** Números do menu lateral (badges). */
  @Get('contagem')
  contagem() {
    return this.admin.contagem();
  }

  @Get('empresas')
  listar(@Query('papel', new ZodValidationPipe(papelSchema)) papel: 'comprador' | 'vendedor') {
    return this.admin.listar(papel);
  }

  @Post('empresas/vendedores')
  cadastrarVendedor(@Body(new ZodValidationPipe(cadastroVendedorSchema)) body: CadastroVendedor) {
    return this.admin.cadastrarVendedor(body);
  }

  @Patch('empresas/:id')
  atualizar(@Param('id') id: string, @Body(new ZodValidationPipe(atualizarEmpresaSchema)) body: AtualizarEmpresa) {
    return this.admin.atualizar(id, body);
  }
}
