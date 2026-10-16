import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { ArquivosModule } from './modules/arquivos/arquivos.module';
import { AuthModule } from './modules/auth/auth.module';
import { EmpresasModule } from './modules/empresas/empresas.module';
import { CategoriasModule } from './modules/categorias/categorias.module';
import { LotesModule } from './modules/lotes/lotes.module';
import { PregoesModule } from './modules/pregoes/pregoes.module';
import { InteressesModule } from './modules/interesses/interesses.module';
import { MetricasModule } from './modules/metricas/metricas.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    ArquivosModule,
    AuthModule,
    EmpresasModule,
    CategoriasModule,
    LotesModule,
    PregoesModule,
    InteressesModule,
    MetricasModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
