import { callsOnlyContactSuffix } from '@agroconecta/contracts';

export function dominicanPhone(contact: string) {
  for (const [candidate] of contact.matchAll(/(?:\+[ \t]*|\()?\d(?:[ \t\u00a0().-]*\d)*/g)) {
    const digits = candidate.replace(/\D/g, '');
    if (/^18(?:09|29|49)\d{7}$/.test(digits)) return digits;
    if (!candidate.startsWith('+') && /^8(?:09|29|49)\d{7}$/.test(digits)) return `1${digits}`;
  }
}

export function formatDominicanPhone(value: string) {
  const digits = value.replace(/\D/g, '').replace(/^1(?=8)/, '').slice(0, 10);
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join('-');
}

export function contactAllowsWhatsApp(contact: string) {
  return !contact.endsWith(callsOnlyContactSuffix);
}
