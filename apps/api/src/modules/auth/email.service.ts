import { Injectable, Logger } from '@nestjs/common';
import { emProducao } from '../../common/env';

/** Único e-mail do MVP: o código de login. Envio pela API HTTP do Resend. */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async enviarCodigo(para: string, codigo: string): Promise<void> {
    const chave = process.env.RESEND_API_KEY;
    if (!chave) {
      if (emProducao()) throw new Error('RESEND_API_KEY não definida');
      this.logger.warn(`[dev] Código de login para ${para}: ${codigo}`);
      return;
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? 'Mascate B2B <onboarding@resend.dev>',
        to: [para],
        subject: `${codigo} é o seu código do Mascate B2B`,
        text: `Seu código de acesso ao Mascate B2B é ${codigo}. Ele vale por 10 minutos.\n\nSe não foi você que pediu, ignore este e-mail.`,
        html: `<div style="font-family:Arial,sans-serif;color:#111">
<p>Seu código de acesso ao <strong>Mascate B2B</strong>:</p>
<p style="font-size:32px;font-weight:800;letter-spacing:6px;background:#FFD400;display:inline-block;padding:8px 16px">${codigo}</p>
<p>Ele vale por 10 minutos. Se não foi você que pediu, ignore este e-mail.</p>
</div>`,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const corpo = await res.text().catch(() => '');
      this.logger.error(`Resend recusou o envio (${res.status}): ${corpo}`);
      throw new Error('Falha ao enviar o e-mail');
    }
  }
}
