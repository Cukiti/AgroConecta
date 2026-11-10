import { presentationSchema, stockSchema, validateQuantityForScale, type z } from './inputs';

const presentationForms = {
  unidad: ['unidad', 'unidades'],
  docena: ['docena', 'docenas'],
  caja: ['caja', 'cajas'],
  saco: ['saco', 'sacos'],
} as const;
type PresentationName = z.output<typeof presentationSchema>;

export function presentationPlural(presentation: PresentationName) {
  return presentationForms[presentation][1];
}

export function presentationCount(quantity: string, presentation: PresentationName) {
  const [one, many] = presentationForms[presentation];
  return `${quantity} ${quantity === '1' ? one : many}`;
}

export function presentationMoney(quantity: string, presentation: PresentationName, amount: string) {
  return `${presentationCount(quantity, presentation)} · DOP ${amount}`;
}

/** Exact comparison within the chosen unit; never converts between units or reserves stock. */
export function checkQuantitySelection(
  quantity: string,
  stock: string,
  scale: 0 | 3,
  minimum?: string,
) {
  const available = stockSchema.parse(stock);
  const fixed = (value: string) => {
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0'));
  };
  if (fixed(available) === 0n) return { valid: false, reason: 'sold_out', available } as const;
  let parsed: string;
  try {
    parsed = validateQuantityForScale(quantity, scale);
  } catch {
    return { valid: false, reason: 'invalid', available } as const;
  }
  if (fixed(parsed) === 0n) return { valid: false, reason: 'invalid', available } as const;
  if (minimum !== undefined && fixed(parsed) < fixed(stockSchema.parse(minimum)))
    return { valid: false, reason: 'below_minimum', available } as const;
  if (fixed(parsed) > fixed(available))
    return { valid: false, reason: 'exceeds_stock', available } as const;
  return { valid: true, quantity: parsed } as const;
}
