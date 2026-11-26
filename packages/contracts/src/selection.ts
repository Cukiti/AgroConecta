import { presentationSchema, stockSchema, validateQuantityForScale, type WholesaleTier, type z } from './inputs';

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
  return `${presentationCount(quantity, presentation)} · RD$ ${amount}`;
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

function milli(value: string) {
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0').slice(0, 3));
}

export function purchaseUnitPrice(price: string, tiers: WholesaleTier[] | undefined, quantity: string) {
  const units = milli(quantity);
  return tiers?.filter((tier) => milli(tier.minimum) <= units).at(-1)?.price ?? price;
}

export function purchaseSubtotal(price: string, quantity: string) {
  const priceCents = milli(price) / 10n;
  return (priceCents * milli(quantity) + 500n) / 1000n;
}

export function formatCents(cents: bigint) {
  return `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`;
}

function fromMilli(value: bigint, scale: 0 | 3) {
  if (value < 0n) value = 0n;
  const whole = value / 1000n;
  const fraction = value % 1000n;
  if (scale === 0 || fraction === 0n) return whole.toString();
  return `${whole}.${fraction.toString().padStart(3, '0').replace(/0+$/, '')}`;
}

/** Moves one whole unit up or down, staying inside the minimum and the stock. */
export function stepQuantity(
  current: string,
  direction: 1 | -1,
  stock: string,
  scale: 0 | 3,
  minimum?: string,
) {
  const trimmed = current.trim();
  if (!trimmed) {
    if (direction < 0) return current;
    const start = minimum && minimum !== '0' ? minimum : '1';
    const check = checkQuantitySelection(start, stock, scale, minimum);
    return check.valid ? check.quantity : current;
  }
  let next = trimmed;
  try {
    const parsed = stockSchema.parse(trimmed);
    next = fromMilli(milli(parsed) + BigInt(direction) * 1000n, scale);
  } catch {
    next = minimum && minimum !== '0' ? minimum : '1';
  }
  const check = checkQuantitySelection(next, stock, scale, minimum);
  return check.valid ? check.quantity : current;
}
