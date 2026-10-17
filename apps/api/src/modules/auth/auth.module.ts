import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { LimpezaService } from './limpeza.service';
import { SessaoGuard } from './sessao.guard';

// Global: outros módulos usam SessaoGuard e AuthService sem importar.
@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, EmailService, SessaoGuard, LimpezaService],
  exports: [AuthService, SessaoGuard],
})
export class AuthModule {}
