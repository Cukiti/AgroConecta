import { randomUUID } from 'node:crypto';
import { adminInputSchema } from '../auth/provision-admin';
import { PasswordService } from '../auth/password.service';
import type { MarketplaceStore } from './marketplace-store';
import { digest } from './auth.service';
import type { EmailIndex, User } from './models';

/** Trusted operator only. Never promotes an existing account. */
export async function provisionFireAdmin(store: MarketplaceStore, input: unknown) {
  const value = adminInputSchema.parse(input);
  const passwordHash = await new PasswordService().hash(value.password);
  return store.run(async (tx) => {
    const emailId = digest(value.email);
    if (await tx.get<EmailIndex>('emails', emailId)) throw new Error('Correo no disponible');
    const id = randomUUID(),
      now = Date.now();
    tx.put<User>('users', {
      id,
      name: value.name,
      emailCanonical: value.email,
      passwordHash,
      role: 'admin',
      active: true,
      producerId: null,
      credentialVersion: 1,
      failedLoginCount: 0,
      failureWindowStartedAt: null,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now,
    });
    tx.put<EmailIndex>('emails', { id: emailId, userId: id });
    return { id, role: 'admin' };
  });
}
