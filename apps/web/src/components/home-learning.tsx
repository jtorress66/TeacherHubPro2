import Link from 'next/link';
import type { PublishedPostItem } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { postPath } from '../server/blog.ts';
import { tourScreens } from '../server/demo-tour.ts';
import { homeRecords, homeWeek, recordImage } from '../server/home-learning.ts';
import { HomeWeek } from './home-week.tsx';

// The homeschool page's own sections. The people are invented: AI pictures, and the page says so.

interface Picture {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly first?: boolean;
}

function FamilyPicture({ locale, ...picture }: Picture & { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <figure className="home-picture">
      <img
        src={picture.src}
        alt={picture.alt}
        width={picture.width}
        height={picture.height}
        {...(picture.first === true
          ? { fetchPriority: 'high' as const }
          : { loading: 'lazy' as const, decoding: 'async' as const })}
      />
      <figcaption>{t('positioning.sceneNote')}</figcaption>
    </figure>
  );
}

/** What the page promises, beside a parent teaching two children at the kitchen table. */
export function HomeIntro({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section m-intro home-split">
      <div>
        <p className="m-position">{t('marketing.useCases.homeschool.title')}</p>
        <h1>{t('homeLearning.headline')}</h1>
        <p className="tagline">{t('homeLearning.intro')}</p>
        <p className="home-actions">
          <Link href={`/${locale}/signup`} className="button accent large">
            {t('marketing.nav.startTrial')}
          </Link>
          <Link href={`/${locale}/try`} className="button large secondary">
            {t('sampleSchool.tryButton')}
          </Link>
        </p>
      </div>
      <FamilyPicture
        locale={locale}
        src="/brand/people/home-table.webp"
        alt={t('homeLearning.familyAlt')}
        width={1200}
        height={800}
        first
      />
    </section>
  );
}

/** A week for two children in different grades, day by day. */
export function HomeWeekSection({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="home-week-heading">
      <h2 id="home-week-heading">{t('homeLearning.weekTitle')}</h2>
      <p className="tagline">{t('homeLearning.weekIntro')}</p>
      <HomeWeek text={homeWeek(locale)} />
    </section>
  );
}

/** Each child at their own pace, with learning paths. */
export function HomePace({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section home-split home-split-flip" aria-labelledby="home-pace-heading">
      <div>
        <h2 id="home-pace-heading">{t('homeLearning.paceTitle')}</h2>
        <p className="tagline">{t('homeLearning.paceText')}</p>
        <p>
          <Link href={`/${locale}/features/learning-paths`} className="button large secondary">
            {t('homeLearning.paceLink')}
          </Link>
        </p>
      </div>
      <FamilyPicture
        locale={locale}
        src="/brand/people/home-own-pace.webp"
        alt={t('homeLearning.paceAlt')}
        width={800}
        height={800}
      />
    </section>
  );
}

/** The records a parent keeps: attendance, grades and a report card, on real screens. */
export function HomeRecords({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const { width, height } = tourScreens.desktop;
  return (
    <section className="m-section" aria-labelledby="home-records-heading">
      <div className="home-split">
        <div>
          <h2 id="home-records-heading">{t('homeLearning.recordsTitle')}</h2>
          <p className="tagline">{t('homeLearning.recordsIntro')}</p>
          <p className="home-rule">{t('homeLearning.recordsRule')}</p>
        </div>
        <FamilyPicture
          locale={locale}
          src="/brand/people/home-project.webp"
          alt={t('homeLearning.recordsAlt')}
          width={1000}
          height={667}
        />
      </div>
      <ul className="m-grid m-grid-3 home-records">
        {homeRecords.map(({ id, title, text, alt }) => (
          <li key={id} className="card m-card">
            <a
              href={recordImage(locale, id)}
              aria-label={t('demo.enlarge', { title: t(title) })}
              className="home-record-shot"
            >
              <img
                src={recordImage(locale, id)}
                alt={t(alt)}
                width={width}
                height={height}
                loading="lazy"
                decoding="async"
              />
            </a>
            <h3>{t(title)}</h3>
            <p>{t(text)}</p>
          </li>
        ))}
      </ul>
      <p className="hint">{t('demo.madeUp')}</p>
    </section>
  );
}

/**
 * Articles and printables for homeschool families. `language` is theirs: the page's own, or
 * English while the page's language has none, and then the section says so.
 */
export function HomeReading(props: {
  readonly locale: Locale;
  readonly language: Locale;
  readonly items: readonly PublishedPostItem[];
}) {
  const { locale, language, items } = props;
  const t = createTranslator(locale);
  if (items.length === 0) return null;
  const foreign = language !== locale;
  return (
    <section className="m-section" aria-labelledby="home-reading-heading">
      <h2 id="home-reading-heading">{t('homeLearning.readTitle')}</h2>
      <p className="tagline">
        {t('homeLearning.readIntro')}
        {foreign ? ` ${t('homeLearning.inEnglish')}` : ''}
      </p>
      <ul className="m-grid m-grid-3 home-reading">
        {items.map(({ post, translation }) => (
          <li key={post.id} className="card m-card">
            <p className={post.kind === 'resource' ? 'home-kind home-kind-game' : 'home-kind'}>
              {t(post.kind === 'resource' ? 'homeLearning.printable' : 'homeLearning.article')}
            </p>
            <h3 {...(foreign ? { lang: language } : {})}>
              <Link href={postPath(post.kind, language, translation.slug)}>
                {translation.title}
              </Link>
            </h3>
            <p {...(foreign ? { lang: language } : {})}>{translation.description}</p>
          </li>
        ))}
      </ul>
      <p className="home-more">
        <Link href={`/${language}/resources`}>{t('homeLearning.allPrintables')} →</Link>
        <Link href={`/${language}/blog`}>{t('homeLearning.allArticles')} →</Link>
      </p>
    </section>
  );
}
