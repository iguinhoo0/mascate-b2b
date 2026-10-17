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
  if (res.status === 401) sessaoExpirou();
  if (!res.ok) {
    const mensagem =
      dados && typeof dados.mensagem === 'string' ? dados.mensagem : 'Algo deu errado. Tente de novo.';
    throw new ErroApi(res.status, { ...(dados ?? {}), mensagem });
  }
  return dados as T;
}

/** Telas que exigem login. Fora delas um 401 é normal (ex.: a home conferindo se há sessão). */
const AREA_LOGADA = /^\/(admin|pregoes|sala|meus-interesses)(\/|$)/;
let redirecionando = false;

/** Sessão vencida ou derrubada: volta para o login, guardando a página para retornar depois. */
export function sessaoExpirou() {
  if (typeof window === 'undefined' || redirecionando) return;
  const { pathname, search } = window.location;
  if (!AREA_LOGADA.test(pathname)) return;
  redirecionando = true;
  window.location.replace(`/login?expirou=1&volta=${encodeURIComponent(pathname + search)}`);
}

export const soDigitos = (v: string) => v.replace(/\D/g, '');

/** CNPJ sem pontuação. Aceita letras (CNPJ alfanumérico, emitido desde julho/2026). */
export const limparCnpjDigitado = (v: string) => v.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);

export function mascaraCnpj(v: string) {
  const c = limparCnpjDigitado(v);
  const partes = [c.slice(0, 2), c.slice(2, 5), c.slice(5, 8), c.slice(8, 12), c.slice(12, 14)];
  const separadores = ['', '.', '.', '/', '-'];
  return partes.reduce((txt, p, i) => (p ? txt + separadores[i] + p : txt), '');
}

export function mascaraTelefone(v: string) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
