export const emProducao = () => process.env.NODE_ENV === 'production';

/** Segredo usado no hash do código de login. Em dev aceita um padrão. */
export function segredoSessao(): string {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (emProducao()) throw new Error('SESSION_SECRET não definido');
  return 'dev-segredo-nao-use-em-producao';
}
