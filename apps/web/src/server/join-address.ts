import type { Locale } from '@thp/i18n';
import { encode } from 'uqr';

/** The address to type on a device, as short as it can be; the site picks the language. */
export const joinAddress = (appUrl: string): string =>
  `${appUrl.replace(/^https?:\/\//u, '').replace(/\/$/u, '')}/play`;

/** What the QR code opens: the join page with the PIN filled in. It says nothing about a student. */
export const joinLink = (appUrl: string, locale: Locale, pin: string): string =>
  `${appUrl.replace(/\/$/u, '')}/${locale}/play?pin=${encodeURIComponent(pin)}`;

/** A QR code as one SVG path, drawn here so no outside service sees the link. */
export function qrPicture(text: string): { readonly size: number; readonly path: string } {
  const { data, size } = encode(text, { border: 4 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${String(x)} ${String(y)}h1v1h-1z` : '')))
    .join('');
  return { size, path };
}
