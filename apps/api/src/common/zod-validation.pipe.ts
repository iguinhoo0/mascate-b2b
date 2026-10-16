import { BadRequestException, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/** Valida o corpo com um schema Zod de @mascate/shared e devolve o valor já transformado. */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const resultado = this.schema.safeParse(value);
    if (resultado.success) return resultado.data;
    const campos: Record<string, string[]> = {};
    for (const issue of resultado.error.issues) {
      const chave = issue.path.join('.') || '_';
      (campos[chave] ??= []).push(issue.message);
    }
    throw new BadRequestException({ mensagem: 'Confira os campos destacados.', campos });
  }
}
