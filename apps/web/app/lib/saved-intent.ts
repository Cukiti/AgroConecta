import { uuidSchema } from '@agroconecta/contracts';

export const savedPath = '/cuenta/guardados';
const pendingKey = 'agroconecta:pending-favorite';

export function readSavedIntent(returnTo: unknown, productId: unknown) {
  if (returnTo !== savedPath) return undefined;
  return { productId: uuidSchema.safeParse(productId).data };
}

export function savedLogin(productId?: string, path = '/iniciar-sesion') {
  const params = new URLSearchParams({ volver: savedPath });
  if (productId) params.set('guardar', productId);
  return `${path}?${params}`;
}

export function rememberSavedProduct(productId: string) {
  try {
    sessionStorage.setItem(pendingKey, JSON.stringify({ productId, expiresAt: Date.now() + 30 * 60 * 1000 }));
  } catch {
    // Login can still return to Guardados when storage is unavailable.
  }
}

export function consumeSavedProduct(productId: string) {
  try {
    const value = JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null');
    if (value?.productId !== productId) return false;
    sessionStorage.removeItem(pendingKey);
    return typeof value.expiresAt === 'number' && value.expiresAt > Date.now();
  } catch {
    return false;
  }
}
