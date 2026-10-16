import type { CookieOptions } from 'express';
import { emProducao } from '../../common/env';

export const COOKIE_SESSAO = 'mascate_sessao';

/** Cookie httpOnly compartilhado entre web e API (domínio .mascateb2b.com.br em produção). */
export function opcoesCookieSessao(expiraEm?: Date): CookieOptions {
  return {
    httpOnly: true,
    secure: emProducao(),
    sameSite: 'lax',
    path: '/',
    domain: process.env.COOKIE_DOMAIN || undefined,
    expires: expiraEm,
  };
}
