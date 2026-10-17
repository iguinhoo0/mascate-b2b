import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { LIMITES_PADRAO, LimiteGuard } from './common/limites';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { ArquivosModule } from './modules/arquivos/arquivos.module';
import { CacheModule } from './modules/cache/cache-publico.service';
import { AuthModule } from './modules/auth/auth.module';
import { EmpresasModule } from './modules/empresas/empresas.module';
import { CategoriasModule } from './modules/categorias/categorias.module';
import { LotesModule } from './modules/lotes/lotes.module';
import { PregoesModule } from './modules/pregoes/pregoes.module';
import { InteressesModule } from './modules/interesses/interesses.module';
import { MetricasModule } from './modules/metricas/metricas.module';
import { ConviteModule } from './modules/convite/convite.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot(LIMITES_PADRAO),
    PrismaModule,
    ArquivosModule,
    CacheModule,
    AuthModule,
    EmpresasModule,
    CategoriasModule,
    LotesModule,
    PregoesModule,
    InteressesModule,
    MetricasModule,
    ConviteModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: LimiteGuard }],
})
export class AppModule {}
