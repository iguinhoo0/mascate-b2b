import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { pregaoSchema, type PregaoEntrada } from '@mascate/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { Papeis, SessaoGuard } from '../auth/sessao.guard';
import { AdminPregoesService } from './admin-pregoes.service';

@Controller('admin/pregoes')
@UseGuards(SessaoGuard)
@Papeis('admin')
export class AdminPregoesController {
  constructor(private readonly pregoes: AdminPregoesService) {}

  @Get()
  listar() {
    return this.pregoes.listar();
  }

  @Get('lotes-disponiveis')
  lotesDisponiveis(@Query('categoriaId', new ZodValidationPipe(z.string().min(1))) categoriaId: string) {
    return this.pregoes.lotesDisponiveis(categoriaId);
  }

  @Get(':id')
  obter(@Param('id') id: string) {
    return this.pregoes.obter(id);
  }

  @Post()
  criar(@Body(new ZodValidationPipe(pregaoSchema)) body: PregaoEntrada) {
    return this.pregoes.criar(body);
  }

  @Put(':id')
  atualizar(@Param('id') id: string, @Body(new ZodValidationPipe(pregaoSchema)) body: PregaoEntrada) {
    return this.pregoes.atualizar(id, body);
  }

  @Post(':id/duplicar')
  duplicar(@Param('id') id: string) {
    return this.pregoes.duplicar(id);
  }

  @Post(':id/publicar')
  publicar(@Param('id') id: string) {
    return this.pregoes.publicar(id);
  }

  @Post(':id/despublicar')
  despublicar(@Param('id') id: string) {
    return this.pregoes.despublicar(id);
  }

  @Delete(':id')
  excluir(@Param('id') id: string) {
    return this.pregoes.excluir(id);
  }
}
