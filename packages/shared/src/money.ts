/** Exact conversion of a validated decimal string ("1250.5") to integer centavos. No float math. */
export function toCentavos(amount: string): number {
  const [whole, frac = ''] = amount.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0').slice(0, 2));
}

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export function formatPHP(amount: string | number): string {
  return peso.format(Number(amount));
}
