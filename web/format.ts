import type { Product } from '../shared/contracts';

export function formatPrice({ amount, currency }: Product['price']): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}

/** "men's clothing" becomes "Men's Clothing". */
export function formatCategory(name: string): string {
  return name.replace(/(^|\s)\S/g, (start) => start.toUpperCase());
}
