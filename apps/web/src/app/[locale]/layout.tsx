import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { createTranslator, isLocale, locales } from '@thp/i18n';
import '@fontsource-variable/manrope';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/700.css';
import './globals.css';
import './theme.css';
import './courses.css';

interface LocaleParams {
  readonly params: Promise<{ locale: string }>;
}

export function generateStaticParams(): { locale: string }[] {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = createTranslator(locale);
  return {
    title: t('app.name'),
    description: t('home.tagline'),
    // Proves to Bing Webmaster Tools that the site is ours (public by design, not a secret).
    verification: { other: { 'msvalidate.01': 'BBD44B08BA0082D76BB72B4B11B0DE39' } },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleParams & { readonly children: ReactNode }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
