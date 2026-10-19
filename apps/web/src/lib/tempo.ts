const fuso = 'America/Sao_Paulo';
const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, hour: '2-digit', minute: '2-digit' });
const fmtDia = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, weekday: 'long', day: '2-digit', month: '2-digit' });
const fmtChave = new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' });

export const hora = (iso: string | Date) => fmtHora.format(new Date(iso));

/** "Hoje", "Amanhã" ou "sexta-feira, 20/11". */
export function dia(iso: string | Date, agora = new Date()) {
  const d = new Date(iso);
  const hoje = fmtChave.format(agora);
  const amanha = fmtChave.format(new Date(agora.getTime() + 86_400_000));
  const ontem = fmtChave.format(new Date(agora.getTime() - 86_400_000));
  const k = fmtChave.format(d);
  if (k === hoje) return 'Hoje';
  if (k === amanha) return 'Amanhã';
  if (k === ontem) return 'Ontem';
  const t = fmtDia.format(d);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function contagem(ms: number, comHoras = true) {
  // Com mais de 1 dia pela frente, mostra em dias; HH:MM:SS fica só pra última reta.
  if (ms > 86_400_000) {
    const dias = Math.floor(ms / 86_400_000);
    return `${dias} dia${dias > 1 ? 's' : ''}`;
  }
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  if (!comHoras && h === 0) return `${p(Math.floor(s / 60))}:${p(s % 60)}`;
  return `${p(h)}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

/** Data sem "hoje/amanhã", para textos que ficam guardados (prévia de link no WhatsApp). */
export function diaFixo(iso: string | Date) {
  const t = fmtDia.format(new Date(iso));
  return t.charAt(0).toUpperCase() + t.slice(1);
}
