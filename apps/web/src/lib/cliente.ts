'use client';

import type { ErroApiDto } from '@mascate/shared';
import { API_URL } from './api';

export class ErroApi extends Error {
  constructor(
    public status: number,
    public dados: ErroApiDto,
  ) {
    super(dados.mensagem);
  }
}

/** Chamada à API a partir do navegador, sempre com o cookie de sessão. */
export async function chamarApi<T>(caminho: string, opcoes: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${caminho}`, {
      method: opcoes.method ?? (opcoes.body ? 'POST' : 'GET'),
      credentials: 'include',
      headers: opcoes.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opcoes.body ? JSON.stringify(opcoes.body) : undefined,
    });
  } catch {
    throw new ErroApi(0, { mensagem: 'Sem conexão com o servidor. Confira sua internet e tente de novo.' });
  }
  const dados = await res.json().catch(() => null);
  if (!res.ok) {
    const mensagem =
      dados && typeof dados.mensagem === 'string' ? dados.mensagem : 'Algo deu errado. Tente de novo.';
    throw new ErroApi(res.status, { ...(dados ?? {}), mensagem });
  }
  return dados as T;
}

export const soDigitos = (v: string) => v.replace(/\D/g, '');

export function mascaraCnpj(v: string) {
  const d = soDigitos(v).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function mascaraTelefone(v: string) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
