import { localeInfo, locales, type Locale } from '@thp/i18n';

export function LanguagePicker({
  current,
  label,
  path = '',
}: {
  readonly current: Locale;
  readonly label: string;
  /** The page to open in each language (after the language); the home page by default. */
  readonly path?: string;
}) {
  return (
    <nav aria-label={label} className="language-picker">
      <ul>
        {locales.map((locale) => (
          <li key={locale}>
            <a
              href={`/${locale}${path}`}
              hrefLang={locale}
              lang={locale}
              aria-current={locale === current ? 'page' : undefined}
            >
              {localeInfo[locale].nativeName}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
