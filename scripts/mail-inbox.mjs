import { createServer } from 'node:http';
import { startInbox } from './testing/smtp-inbox.mjs';

const inbox = await startInbox(Number(process.env.LOCAL_SMTP_PORT ?? 1025));
const escape = (value) =>
  value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const web = createServer((request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  );
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (request.method !== 'GET' || request.url !== '/') {
    response.writeHead(404).end();
    return;
  }
  const mails = inbox.messages
    .toReversed()
    .map((mail) => {
      const link = mail.text.match(
        /http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/restablecer-contrasena#token=[a-f0-9]{64}/,
      )?.[0];
      return `<article><h2>${escape(mail.subject)}</h2><p>Para: ${escape(mail.to)}</p><pre>${escape(mail.text)}</pre>${link ? `<a href="${escape(link)}" rel="noreferrer">Restablecer contraseña</a>` : ''}</article>`;
    })
    .join('<hr>');
  response.end(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Buzón local · AgroConecta</title><h1>Buzón de pruebas local</h1><p>Solo desarrollo. Recarga para ver nuevos mensajes; se guardan en memoria y no se reenvían.</p>${mails || '<p>Sin mensajes todavía.</p>'}</html>`,
  );
});
await new Promise((done, reject) => {
  web.once('error', reject);
  web.listen(Number(process.env.LOCAL_INBOX_PORT ?? 8025), '127.0.0.1', done);
});
console.log(`SMTP local: 127.0.0.1:${inbox.port}; buzón: http://127.0.0.1:${web.address().port}`);
let closing = false;
const close = async () => {
  if (closing) return;
  closing = true;
  await Promise.all([inbox.close(), new Promise((done) => web.close(done))]);
};
process.once('SIGINT', close);
process.once('SIGTERM', close);
