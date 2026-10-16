import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthService, type UsuarioDaSessao } from './auth.service';
import { COOKIE_SESSAO } from './cookie';

const CHAVE_PAPEIS = 'papeis';

/** Restringe a rota a um papel. Ex.: @Papeis('admin') */
export const Papeis = (...papeis: UsuarioDaSessao['papel'][]) => SetMetadata(CHAVE_PAPEIS, papeis);

type RequestComUsuario = Request & { usuario?: UsuarioDaSessao };

/** Exige sessão válida e, se a rota tiver @Papeis, o papel certo. */
@Injectable()
export class SessaoGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<RequestComUsuario>();
    const token = req.cookies?.[COOKIE_SESSAO] as string | undefined;
    const usuario = token ? await this.auth.usuarioPorToken(token) : null;
    if (!usuario) throw new UnauthorizedException({ mensagem: 'Entre para continuar.' });

    const papeis = this.reflector.getAllAndOverride<UsuarioDaSessao['papel'][] | undefined>(CHAVE_PAPEIS, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (papeis?.length && !papeis.includes(usuario.papel)) {
      throw new ForbiddenException({ mensagem: 'Sem permissão.' });
    }
    req.usuario = usuario;
    return true;
  }
}

/** Usuário da sessão, preenchido pelo SessaoGuard. */
export const UsuarioAtual = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest<RequestComUsuario>().usuario;
});
