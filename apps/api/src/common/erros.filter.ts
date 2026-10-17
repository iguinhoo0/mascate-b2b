import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';

/**
 * Erros que não são HttpException (Prisma, bugs) viram respostas genéricas,
 * sem detalhes internos. O detalhe fica só no log.
 */
@Catch()
export class ErrosFilter extends BaseExceptionFilter {
  private readonly logger = new Logger('Erros');

  catch(erro: unknown, host: ArgumentsHost) {
    if (erro instanceof HttpException || host.getType() !== 'http') return super.catch(erro, host);
    const res = host.switchToHttp().getResponse<Response>();
    const codigo = (erro as { code?: string }).code;
    if (codigo === 'P2002') return res.status(HttpStatus.CONFLICT).json({ mensagem: 'Esse registro já existe.' });
    if (codigo === 'P2025') return res.status(HttpStatus.NOT_FOUND).json({ mensagem: 'Registro não encontrado.' });
    if (codigo === 'P2003') return res.status(HttpStatus.BAD_REQUEST).json({ mensagem: 'Referência inválida.' });
    this.logger.error(erro instanceof Error ? erro.stack ?? erro.message : String(erro));
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ mensagem: 'Erro inesperado. Tente de novo em instantes.' });
  }
}
