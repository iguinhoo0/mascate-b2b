import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { STATUS_LOTE, loteSchema } from '@mascate/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { TIPOS_IMAGEM } from '../arquivos/armazenamento.service';
import { Papeis, SessaoGuard } from '../auth/sessao.guard';
import { LotesService } from './lotes.service';

// O "confirmarAnonimato" vem junto do lote; separa antes de validar o lote.
const corpoLote = z
  .looseObject({ confirmarAnonimato: z.boolean().optional() })
  .transform(({ confirmarAnonimato, ...lote }, ctx) => {
    const r = loteSchema.safeParse(lote);
    if (!r.success) {
      for (const issue of r.error.issues) ctx.addIssue({ ...issue, code: 'custom', message: issue.message, path: issue.path });
      return z.NEVER;
    }
    return { ...r.data, confirmarAnonimato };
  });
type CorpoLote = z.output<typeof corpoLote>;
const statusSchema = z.enum(STATUS_LOTE).optional();

@Controller('admin')
@UseGuards(SessaoGuard)
@Papeis('admin')
export class LotesController {
  constructor(private readonly lotes: LotesService) {}

  @Get('categorias')
  categorias() {
    return this.lotes.categorias();
  }

  @Get('lotes')
  listar(@Query('status', new ZodValidationPipe(statusSchema)) status?: z.infer<typeof statusSchema>) {
    return this.lotes.listar(status);
  }

  @Get('lotes/:id')
  obter(@Param('id') id: string) {
    return this.lotes.obter(id);
  }

  @Post('lotes')
  criar(@Body(new ZodValidationPipe(corpoLote)) body: CorpoLote) {
    const { confirmarAnonimato, ...dados } = body;
    return this.lotes.criar(dados, confirmarAnonimato);
  }

  @Put('lotes/:id')
  atualizar(@Param('id') id: string, @Body(new ZodValidationPipe(corpoLote)) body: CorpoLote) {
    const { confirmarAnonimato, ...dados } = body;
    return this.lotes.atualizar(id, dados, confirmarAnonimato);
  }

  @Post('lotes/:id/duplicar')
  duplicar(@Param('id') id: string) {
    return this.lotes.duplicar(id);
  }

  @Post('lotes/:id/fotos')
  @UseInterceptors(FileInterceptor('foto', { limits: { fileSize: 5 * 1024 * 1024 } }))
  adicionarFoto(@Param('id') id: string, @UploadedFile() foto?: Express.Multer.File) {
    if (!foto) throw new BadRequestException({ mensagem: 'Envie uma imagem.' });
    if (!TIPOS_IMAGEM.includes(foto.mimetype)) {
      throw new BadRequestException({ mensagem: 'Use foto JPG, PNG ou WEBP.' });
    }
    return this.lotes.adicionarFoto(id, foto);
  }

  @Delete('lotes/:id/fotos/:fotoId')
  removerFoto(@Param('id') id: string, @Param('fotoId') fotoId: string) {
    return this.lotes.removerFoto(id, fotoId);
  }
}
