import { Module } from '@nestjs/common';
import { AdminEmpresasController } from './admin-empresas.controller';
import { AdminEmpresasService } from './admin-empresas.service';
import { EmpresasController } from './empresas.controller';
import { EmpresasService } from './empresas.service';

@Module({
  controllers: [EmpresasController, AdminEmpresasController],
  providers: [EmpresasService, AdminEmpresasService],
  exports: [EmpresasService],
})
export class EmpresasModule {}
