import { Injectable } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { emailSchema } from '@agroconecta/contracts';
import { AuthError } from './auth.error';

@Injectable()
export class ResetMailer {
  private readonly transport: Transporter | undefined;
  private readonly brevoKey = process.env.BREVO_API_KEY?.trim();
  private readonly from: string;

  constructor() {
    const host = process.env.SMTP_HOST;
    this.from = process.env.SMTP_FROM?.trim() ?? (this.brevoKey ? '' : 'recuperacion@agroconecta.test');
    if (this.from && (this.brevoKey || host)) emailSchema.parse(this.from);
    if (this.brevoKey || !host) return;
    const port = Number(process.env.SMTP_PORT ?? 587);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('SMTP_PORT inválido');
    const local = ['127.0.0.1', 'localhost', '::1'].includes(host);
    const secure = port === 465;
    this.transport = nodemailer.createTransport({
      host,
      port,
      secure,
      requireTLS: process.env.NODE_ENV === 'production' || !local,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      logger: false,
      debug: false,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }

  get configured() {
    return Boolean(this.from && (this.transport || this.brevoKey));
  }

  assertConfigured() {
    if (!this.configured) throw new AuthError('DEPENDENCY_UNAVAILABLE', 503);
  }

  async send(email: string, link: string) {
    const subject = 'Restablece tu contraseña · AgroConecta';
    const text = `Solicitaste cambiar tu contraseña de AgroConecta.\n\n${link}\n\nEl enlace vence en 15 minutos y solo puede usarse una vez. Si no lo solicitaste, ignora este correo. Tu contraseña actual sigue funcionando.`;
    return this.sendTransaction(email, subject, text);
  }

  async sendTransaction(email: string, subject: string, text: string, idempotencyKey?: string) {
    this.assertConfigured();
    if (this.brevoKey) {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': this.brevoKey, 'content-type': 'application/json' },
        body: JSON.stringify({
          sender: { email: this.from },
          to: [{ email }],
          subject,
          textContent: text,
          ...(idempotencyKey ? { headers: { idempotencyKey } } : {}),
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(10_000),
      });
      if (response.ok) {
        await response.body?.cancel();
        return;
      }
      const error = await response.json().catch(() => null) as { code?: string } | null;
      if (idempotencyKey && error?.code === 'duplicate_parameter') return;
      throw new Error(`Brevo API HTTP ${response.status}`);
    }
    const result = await this.transport!.sendMail({
      from: this.from,
      to: email,
      subject,
      text,
    });
    if (result.accepted?.length !== 1 || result.rejected?.length)
      throw new Error('SMTP no aceptó el mensaje');
  }
}
