import { Module } from '@nestjs/common';
import { AdminPregoesController } from './admin-pregoes.controller';
import { AdminPregoesService } from './admin-pregoes.service';
import { MotorPregaoService } from './motor.service';
import { PregaoGateway } from './pregao.gateway';
import { PregoesController } from './pregoes.controller';
import { PregoesService } from './pregoes.service';
import { SalaService } from './sala.service';

@Module({
  controllers: [PregoesController, AdminPregoesController],
  providers: [PregoesService, SalaService, AdminPregoesService, MotorPregaoService, PregaoGateway],
  exports: [PregoesService, PregaoGateway],
})
export class PregoesModule {}
