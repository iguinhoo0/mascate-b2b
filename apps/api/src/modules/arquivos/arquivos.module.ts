import { Global, Module } from '@nestjs/common';
import { ArmazenamentoService } from './armazenamento.service';

@Global()
@Module({ providers: [ArmazenamentoService], exports: [ArmazenamentoService] })
export class ArquivosModule {}
