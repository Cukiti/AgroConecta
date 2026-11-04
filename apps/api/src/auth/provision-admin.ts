import { emailSchema, passwordSchema, z } from '@agroconecta/contracts';
import type { PrismaService } from '../prisma.service';
import { PasswordService } from './password.service';

export const adminInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  email: emailSchema,
  password: passwordSchema,
});
/** Internal-only provisioning. Existing accounts are never promoted or overwritten. */
export async function provisionAdmin(prisma: PrismaService, input: unknown) {
  const value = adminInputSchema.parse(input);
  const passwords = new PasswordService();
  const passwordHash = await passwords.hash(value.password);
  const user = await prisma.user.create({
    data: { name: value.name, emailCanonical: value.email, passwordHash, role: 'admin' },
  });
  return { id: user.id, role: user.role };
}
