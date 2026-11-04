import { stockSchema, validateQuantityForScale } from './inputs';
/** Exact comparison within the chosen unit; never converts between units or reserves stock. */
export function checkQuantitySelection(quantity: string, stock: string, scale: 0 | 3) {
  const available = stockSchema.parse(stock);
  const fixed = (value: string) => {
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0'));
  };
  if (fixed(available) === 0n) return { valid: false, reason: 'sold_out' } as const;
  let parsed: string;
  try {
    parsed = validateQuantityForScale(quantity, scale);
  } catch {
    return { valid: false, reason: 'invalid' } as const;
  }
  if (fixed(parsed) === 0n) return { valid: false, reason: 'invalid' } as const;
  if (fixed(parsed) > fixed(available)) return { valid: false, reason: 'exceeds_stock' } as const;
  return { valid: true, quantity: parsed } as const;
}
