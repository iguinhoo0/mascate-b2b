import { Module } from '@nestjs/common';
import { PregoesController } from './pregoes.controller';
import { PregoesService } from './pregoes.service';

// Próximos passos: montagem/publicação (admin), job do pregão (@nestjs/schedule)
// e gateway Socket.io com os eventos `slot:changed` e `phase:changed`.
@Module({
  controllers: [PregoesController],
  providers: [PregoesService],
})
export class PregoesModule {}
