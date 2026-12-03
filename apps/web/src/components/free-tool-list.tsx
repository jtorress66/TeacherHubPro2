import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';
import { freeToolText } from '../app/[locale]/(marketing)/free-tools/free-tool-text.ts';
import { freeToolSlugs, type FreeToolSlug } from '../server/marketing-pages.ts';
import { MarketingArt, type ArtName } from './marketing-art.tsx';
import '../app/[locale]/(marketing)/free-tools/free-tools.css';

const art: Readonly<Record<FreeToolSlug, ArtName>> = {
  'grade-calculator': 'gradebook',
  'group-maker': 'games',
  'rubric-maker': 'assignments',
};

/** The free tools as cards, each linking to its page; `level` is the cards' heading level. */
export function FreeToolList(props: { readonly locale: Locale; readonly level: 'h2' | 'h3' }) {
  const t = createTranslator(props.locale);
  const Heading = props.level;
  return (
    <ul className="m-grid free-tool-list">
      {freeToolSlugs.map((slug) => (
        <li key={slug} className="card m-card">
          <MarketingArt name={art[slug]} />
          <Heading>
            <Link href={`/${props.locale}/free-tools/${slug}`}>{t(freeToolText[slug].name)}</Link>
          </Heading>
          <p>{t(freeToolText[slug].summary)}</p>
        </li>
      ))}
    </ul>
  );
}
