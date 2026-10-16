import { Module } from '@nestjs/common';
import { AdminInteressesController } from './admin-interesses.controller';
import { AdminInteressesService } from './admin-interesses.service';
import { InteressesController } from './interesses.controller';
import { InteressesService } from './interesses.service';

@Module({
  controllers: [InteressesController, AdminInteressesController],
  providers: [InteressesService, AdminInteressesService],
})
export class InteressesModule {}
