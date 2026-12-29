import { createTranslator, type Locale } from '@thp/i18n';

/** The photo's words are real text on the page, so they translate and stay sharp on phones. */
const photo = { src: '/brand/blog-header.webp', width: 1672, height: 941 } as const;

/** The blog's opening: a teacher's desk beside the blog's name and promise. */
export function BlogHeader({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section blog-header-section">
      <div className="blog-header">
        <img
          src={photo.src}
          width={photo.width}
          height={photo.height}
          alt=""
          fetchPriority="high"
        />
        <div className="blog-header-text">
          <h1>
            <span className="blog-header-kicker">{t('blog.headerKicker')}</span>{' '}
            <span className="blog-header-line">{t('blog.headerTitle')}</span>{' '}
            <span className="blog-header-line blog-header-accent">{t('blog.headerAccent')}</span>
          </h1>
          <p>{t('blog.intro')}</p>
        </div>
      </div>
    </section>
  );
}
