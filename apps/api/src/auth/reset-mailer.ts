import { Injectable } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { emailSchema } from '@agroconecta/contracts';
import { AuthError } from './auth.error';

@Injectable()
export class ResetMailer {
  private readonly transport: Transporter | undefined;
  private readonly from: string;

  constructor() {
    const host = process.env.SMTP_HOST;
    this.from = process.env.SMTP_FROM ?? 'recuperacion@agroconecta.test';
    if (!host) return;
    emailSchema.parse(this.from);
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

  assertConfigured() {
    if (!this.transport) throw new AuthError('DEPENDENCY_UNAVAILABLE', 503);
  }

  async send(email: string, link: string) {
    this.assertConfigured();
    const result = await this.transport!.sendMail({
      from: this.from,
      to: email,
      subject: 'Restablece tu contraseña · AgroConecta',
      text: `Solicitaste cambiar tu contraseña de AgroConecta.\n\n${link}\n\nEl enlace vence en 15 minutos y solo puede usarse una vez. Si no lo solicitaste, ignora este correo. Tu contraseña actual sigue funcionando.`,
    });
    if (result.accepted?.length !== 1 || result.rejected?.length)
      throw new Error('SMTP no aceptó el mensaje');
  }
}
