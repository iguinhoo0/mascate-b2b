/** Produção: NODE_ENV=production ou rodando no Railway (mesmo se NODE_ENV for esquecido). */
export const emProducao = () =>
  process.env.NODE_ENV === 'production' || !!process.env.RAILWAY_ENVIRONMENT_NAME || !!process.env.RAILWAY_ENVIRONMENT;

/** Segredo usado no hash do código de login. Em dev aceita um padrão. */
export function segredoSessao(): string {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (emProducao()) throw new Error('SESSION_SECRET não definido');
  return 'dev-segredo-nao-use-em-producao';
}

const OBRIGATORIAS_PRODUCAO = [
  'DATABASE_URL',
  'SESSION_SECRET',
  'RESEND_API_KEY',
  'EMAIL_FROM',
  'WEB_URL',
  'COOKIE_DOMAIN',
  'ADMIN_EMAIL',
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET',
  'R2_PUBLIC_URL',
] as const;

/**
 * Confere as variáveis antes de subir. Em produção, falta de qualquer uma impede o início
 * (melhor não subir do que subir com cookie inseguro, código no log ou segredo padrão).
 */
export function validarAmbiente(env: NodeJS.ProcessEnv = process.env, producao = emProducao()): string[] {
  const problemas: string[] = [];
  if (producao) {
    for (const k of OBRIGATORIAS_PRODUCAO) if (!env[k]?.trim()) problemas.push(`${k} não definida`);
    if (env.SESSION_SECRET && env.SESSION_SECRET.length < 32) problemas.push('SESSION_SECRET precisa ter 32 caracteres ou mais');
    if (env.WEB_URL && !env.WEB_URL.startsWith('https://')) problemas.push('WEB_URL precisa começar com https://');
  }
  return problemas;
}
