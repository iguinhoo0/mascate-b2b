import 'server-only';
import { cookies } from 'next/headers';
import type { UsuarioSessaoDto } from '@mascate/shared';
import { API_URL } from './api';

/** Usuário logado, consultando a API com o cookie da requisição (Server Components). */
export async function usuarioAtual(): Promise<UsuarioSessaoDto | null> {
  const jar = await cookies();
  const sessao = jar.get('mascate_sessao');
  if (!sessao) return null;
  try {
    const res = await fetch(`${API_URL}/auth/eu`, {
      headers: { cookie: `mascate_sessao=${sessao.value}` },
      cache: 'no-store',
    });
    return res.ok ? ((await res.json()) as UsuarioSessaoDto) : null;
  } catch {
    return null;
  }
}
