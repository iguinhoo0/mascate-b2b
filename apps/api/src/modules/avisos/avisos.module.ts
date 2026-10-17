import { Module } from '@nestjs/common';
import { AdminAvisosController, AvisosController } from './avisos.controller';
import { AvisosService } from './avisos.service';

@Module({
  controllers: [AvisosController, AdminAvisosController],
  providers: [AvisosService],
})
export class AvisosModule {}
