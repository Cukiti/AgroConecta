import { SMTPServer } from 'smtp-server';
import { simpleParser } from 'mailparser';

/** Loopback-only sink: stores test messages in RAM and never forwards email. */
export async function startInbox(port = 0) {
  const messages = [];
  let rejectDelivery = false;
  const smtp = new SMTPServer({
    name: 'localhost',
    authOptional: true,
    disabledCommands: ['AUTH', 'STARTTLS'],
    logger: false,
    size: 128 * 1024,
    onData(stream, _session, callback) {
      simpleParser(stream, { skipHtmlToText: true, skipTextToHtml: true }).then(
        (mail) => {
          if (stream.sizeExceeded || rejectDelivery)
            return callback(new Error('Test inbox rejected delivery'));
          messages.push({
            to: mail.to?.text ?? '',
            subject: mail.subject ?? '',
            text: mail.text ?? '',
          });
          if (messages.length > 100) messages.shift();
          callback();
        },
        () => callback(new Error('Invalid test message')),
      );
    },
  });
  await new Promise((done, reject) => {
    smtp.once('error', reject);
    smtp.listen(port, '127.0.0.1', done);
  });
  return {
    port: smtp.server.address().port,
    messages,
    rejectDelivery(value) {
      rejectDelivery = value;
    },
    close: () => new Promise((done) => smtp.close(done)),
  };
}
