import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { cadastroCompradorSchema, cnpjSchema, type CadastroComprador } from '@mascate/shared';
import { Throttle } from '@nestjs/throttler';
import { LIMITE_CADASTRO, LIMITE_CONSULTA_CNPJ } from '../../common/limites';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { EmpresasService } from './empresas.service';

@Controller('empresas')
export class EmpresasController {
  constructor(private readonly empresas: EmpresasService) {}

  /** Público: passo 1 do cadastro. */
  @Throttle(LIMITE_CONSULTA_CNPJ)
  @Get('cnpj/:cnpj')
  consultar(@Param('cnpj', new ZodValidationPipe(cnpjSchema)) cnpj: string) {
    return this.empresas.consultar(cnpj);
  }

  /** Público: cadastro do comprador. Responde com o e-mail para onde o código foi enviado. */
  @Throttle(LIMITE_CADASTRO)
  @Post('cadastro')
  cadastrar(@Body(new ZodValidationPipe(cadastroCompradorSchema)) body: CadastroComprador) {
    return this.empresas.cadastrarComprador(body);
  }
}
