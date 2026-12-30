import { displayDcAddress } from './address-format';
import type { SalesRecord } from './market-search';

/** How a recorded sale is written on every page that shows one. */
export const usd = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
export const shortDay = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
export const salePlace = (sale: SalesRecord) =>
  sale.market !== 'maryland'
    ? `Washington, DC ${sale.zip}`
    : `${sale.city ? `${displayDcAddress(sale.city)}, ` : ''}MD ${sale.zip}`;
export const saleRooms = (sale: SalesRecord) =>
  sale.beds === null
    ? 'Not recorded'
    : `${sale.beds === 0 ? (sale.market === 'dc-condos' ? 'Studio' : '0 bd') : `${sale.beds} bd`} · ${sale.baths} ba`;
