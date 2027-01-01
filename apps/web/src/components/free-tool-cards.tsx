import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';
import { freeToolText } from '../app/[locale]/(marketing)/free-tools/free-tool-text.ts';
import { freeToolSlugs, toolImage, type FreeToolSlug } from '../server/marketing-pages.ts';

const alts = {
  'grade-calculator': 'reading.gradeAlt',
  'group-maker': 'reading.groupAlt',
  'rubric-maker': 'reading.rubricAlt',
} as const satisfies Readonly<Record<FreeToolSlug, string>>;

/** The free tools' own page: a real screen of each tool, what it does, and the way in. */
export function FreeToolCards({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <ul className="tool-cards">
      {freeToolSlugs.map((slug) => (
        <li key={slug} className="card">
          <img src={toolImage(locale, slug)} alt={t(alts[slug])} width={760} height={475} />
          <div>
            <h2>
              <Link href={`/${locale}/free-tools/${slug}`}>{t(freeToolText[slug].name)}</Link>
            </h2>
            <p>{t(freeToolText[slug].summary)}</p>
            {/* The whole card is the link above; this only shows that it opens. */}
            <p aria-hidden="true">
              <span className="button accent">{t('reading.openTool')}</span>
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
