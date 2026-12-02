import type { Translate } from '@thp/i18n';
import { socialLinks } from '../server/social-links.ts';

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** LinkedIn's "in" mark, drawn simply. */
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="currentColor" />
    <path
      d="M7 10v7M7 7v.01M11 17v-7m0 3.2c0-1.9 1.2-3.2 2.9-3.2S17 11.1 17 13v4"
      stroke="var(--social-mark, var(--surface, #fff))"
      strokeWidth="2"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

/** A play button, YouTube style. */
const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <rect x="1.5" y="5" width="21" height="14" rx="4" fill="currentColor" />
    <path d="M10 9l5 3-5 3z" fill="var(--social-mark, var(--surface, #fff))" />
  </svg>
);

/**
 * The public site footer's LinkedIn and YouTube buttons: a visible "Follow" line over named,
 * brand-coloured buttons, so they are easy to spot.
 */
export function SocialLinks(props: { readonly t: Translate }) {
  const { t } = props;
  return (
    <div className="m-footer-follow">
      <p id="footer-follow" className="m-footer-follow-title">
        {t('marketing.footer.follow')}
      </p>
      <ul className="m-footer-social" aria-labelledby="footer-follow">
        <li>
          <a
            href={socialLinks.linkedin}
            {...external}
            className="m-social linkedin"
            aria-label={t('marketing.footer.linkedin')}
          >
            <LinkedInIcon />
            LinkedIn
          </a>
        </li>
        <li>
          <a
            href={socialLinks.youtube}
            {...external}
            className="m-social youtube"
            aria-label={t('marketing.footer.youtube')}
          >
            <YouTubeIcon />
            YouTube
          </a>
        </li>
      </ul>
    </div>
  );
}

/** A "More videos on our YouTube channel" link, under the home page and /demo videos. */
export function YouTubeChannelLink(props: { readonly t: Translate }) {
  return (
    <p className="demo-youtube">
      <a href={socialLinks.youtube} {...external}>
        <YouTubeIcon />
        {props.t('demo.youtube')} <span aria-hidden="true">→</span>
      </a>
    </p>
  );
}
