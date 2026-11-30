import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { notificationsSchema, paginationMeta, type PaginationQuery } from '@agroconecta/contracts';
import { AuthError } from '../auth/auth.error';
import { ResetMailer } from '../auth/reset-mailer';
import { FireAuth } from './auth.service';
import type { UnitOfWork } from './marketplace-store';
import type { Context, Notification, User } from './models';

export const orderRegisteredTitle = 'Pedido registrado';

function notificationTitle(row: Notification) {
  return row.kind === 'payment_approved' ? orderRegisteredTitle : row.title;
}

@Injectable()
export class FireNotifications implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FireNotifications.name);
  private timer?: NodeJS.Timeout;
  private work?: Promise<void>;

  constructor(
    private readonly auth: FireAuth,
    private readonly mailer: ResetMailer,
  ) {}

  add(
    tx: UnitOfWork,
    notification: Pick<Notification, 'recipientId' | 'kind' | 'title' | 'href'> & {
      detail?: string;
    },
    email = false,
  ) {
    tx.put<Notification>('notifications', {
      ...notification,
      id: randomUUID(),
      detail: notification.detail ?? null,
      createdAt: this.auth.now(),
      readAt: null,
      ...(email ? { emailPending: true, emailNextAt: 0, emailAttempt: 0 } : {}),
    });
  }

  async message(tx: UnitOfWork, recipientId: string, senderId: string, author: string, href: string, at: number) {
    const notifications = await tx.list<Notification>('notifications', [['recipientId', recipientId]]);
    const oldHref = href.replace('/mensajes/', '/pedidos/') + '#chat';
    const previous = notifications.filter((row) => row.kind === 'message' &&
      (row.messageSenderId === senderId || row.href === oldHref || row.href === href))
      .sort((a, b) => b.createdAt - a.createdAt);
    for (const row of previous.slice(1)) {
      if (row.readAt === null) tx.put('notifications', { ...row, readAt: at });
    }
    tx.put<Notification>('notifications', {
      id: previous[0]?.id ?? randomUUID(), recipientId, messageSenderId: senderId,
      kind: 'message', title: 'Mensaje de ' + author, detail: null, href, createdAt: at, readAt: null,
    });
  }

  async readChat(tx: UnitOfWork, recipientId: string, href: string, at: number) {
    const rows = await tx.list<Notification>('notifications', [['recipientId', recipientId]]);
    for (const row of rows) {
      if (row.kind === 'message' && row.readAt === null && row.createdAt <= at &&
        (row.href === href || row.href === href.replace('/mensajes/', '/pedidos/') + '#chat')) {
        tx.put('notifications', { ...row, readAt: at });
      }
    }
  }

  async list(context: Context, query: PaginationQuery) {
    return this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context);
      const rows = await tx.list<Notification>('notifications', [['recipientId', user.id]]);
      rows.sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id));
      return notificationsSchema.parse({
        data: rows
          .slice((query.page - 1) * query.pageSize, query.page * query.pageSize)
          .map((row) => ({
            ...row,
            title: notificationTitle(row),
            href: row.kind === 'message' ? row.href.replace('/pedidos/', '/mensajes/').replace(/#chat$/, '') : row.href,
            createdAt: new Date(row.createdAt).toISOString(),
            readAt: row.readAt === null ? null : new Date(row.readAt).toISOString(),
          })),
        meta: {
          ...paginationMeta(query.page, query.pageSize, rows.length),
          unread: rows.filter((row) => row.readAt === null).length,
          unreadEvents: rows.filter((row) => row.readAt === null && row.kind !== 'message').length,
        },
      });
    });
  }

  async read(context: Context, id: string) {
    await this.auth.store.run(async (tx) => {
      const { user } = await this.auth.actor(tx, context);
      const row = await tx.get<Notification>('notifications', id);
      if (row?.recipientId !== user.id) throw new AuthError('NOT_FOUND', 404);
      if (row.readAt === null) tx.put('notifications', { ...row, readAt: this.auth.now() });
    });
  }

  async readAll(context: Context) {
    const cutoff = this.auth.now();
    const batchSize = 200;
    let changed: number;
    do {
      changed = await this.auth.store.run(async (tx) => {
        const { user } = await this.auth.actor(tx, context);
        const rows = await tx.list<Notification>('notifications', [['recipientId', user.id]]);
        const unread = rows.filter((row) => row.readAt === null && row.createdAt <= cutoff).slice(0, batchSize);
        for (const row of unread) tx.put('notifications', { ...row, readAt: cutoff });
        return unread.length;
      });
    } while (changed === batchSize);
  }

  onModuleInit() {
    if (!this.mailer.configured) return;
    this.timer = setInterval(() => this.flush(), 30_000);
    this.timer.unref();
  }

  async onModuleDestroy() {
    clearInterval(this.timer);
    await this.work;
  }

  flush() {
    if (!this.mailer.configured || this.work) return this.work;
    this.work = this.dispatch()
      .catch(() => {
        this.logger.warn('ORDER_EMAIL_QUEUE_FAILED');
      })
      .finally(() => {
        this.work = undefined;
      });
    return this.work;
  }

  private async dispatch() {
    const rows = await this.auth.store.run((tx) =>
      tx.list<Notification>('notifications', [['emailPending', true]]),
    );
    const due = rows
      .filter((row) => (row.emailNextAt ?? 0) <= this.auth.now())
      .sort((a, b) => a.createdAt - b.createdAt)
      .slice(0, 8);
    await Promise.all(due.map((row) => this.deliver(row.id)));
  }

  private async deliver(id: string) {
    const claimed = await this.auth.store.run(async (tx) => {
      const row = await tx.get<Notification>('notifications', id);
      if (!row?.emailPending || (row.emailNextAt ?? 0) > this.auth.now()) return null;
      const user = await tx.get<User>('users', row.recipientId);
      if (!user?.active) {
        tx.put('notifications', { ...row, emailPending: false });
        return null;
      }
      const lease = this.auth.now() + 60_000;
      tx.put('notifications', { ...row, emailNextAt: lease });
      return { row, email: user.emailCanonical, lease };
    });
    if (!claimed) return;
    const { row, email, lease } = claimed;
    const title = notificationTitle(row);
    let delivered = false;
    try {
      await this.mailer.sendTransaction(
        email,
        `${title} · AgroConecta`,
        [title, row.detail, `${this.auth.settings.webOrigin}${row.href}`]
          .filter(Boolean)
          .join('\n\n'),
        row.id,
      );
      delivered = true;
    } catch {
      this.logger.warn('ORDER_EMAIL_SEND_FAILED');
    }
    await this.auth.store.run(async (tx) => {
      const current = await tx.get<Notification>('notifications', id);
      if (!current?.emailPending || current.emailNextAt !== lease) return;
      const attempt = (row.emailAttempt ?? 0) + 1;
      tx.put('notifications', {
        ...current,
        emailPending: !delivered && attempt < 5,
        emailAttempt: attempt,
        emailNextAt: this.auth.now() + Math.min(8, 2 ** (attempt - 1)) * 60_000,
      });
    });
  }
}
