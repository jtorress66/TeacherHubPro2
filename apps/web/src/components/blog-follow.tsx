'use client';

import { useState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { feedlyFollowUrl } from '../server/blog.ts';
import { socialLinks } from '../server/social-links.ts';

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

/**
 * "Follow the blog": one-click Feedly, LinkedIn, and the feed link to copy for other readers.
 * The raw feed is for reader apps; a browser shows it as code, so people start here instead.
 */
export function BlogFollow(props: { readonly locale: Locale; readonly feedUrl: string }) {
  const t = createTranslator(props.locale);
  const [copied, setCopied] = useState(false);
  return (
    <section className="m-section card stack blog-follow" aria-labelledby="follow-heading">
      <h2 id="follow-heading">{t('blog.follow.title')}</h2>
      <p>{t('blog.follow.intro')}</p>
      <div className="button-row">
        <a href={feedlyFollowUrl(props.feedUrl)} {...external} className="button">
          {t('blog.follow.feedly')}
        </a>
        <a href={socialLinks.linkedin} {...external} className="button secondary">
          {t('blog.follow.linkedin')}
        </a>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            void navigator.clipboard.writeText(props.feedUrl).then(() => {
              setCopied(true);
            });
          }}
        >
          {copied ? t('blog.follow.copied') : t('blog.follow.copy')}
        </button>
      </div>
      <p className="hint">
        {t('blog.follow.readerHint')} <a href={props.feedUrl}>{t('blog.follow.feed')}</a>
      </p>
    </section>
  );
}
