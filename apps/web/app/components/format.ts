const money = new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' });
const plurals = new Intl.PluralRules('es-DO');

export function formatMoney(amount: string | number) {
  return money.format(amount as number | `${number}`);
}

export function pluralize(count: string | number, singular: string, plural = `${singular}s`) {
  return `${count} ${plurals.select(Number(count)) === 'one' ? singular : plural}`;
}
