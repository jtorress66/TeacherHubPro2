import { createTranslator, type Locale } from '@thp/i18n';
import { MarketingArt } from './marketing-art.tsx';

// Both people are invented: pictures generated with AI for this page, and the page says so.
const teacher = { src: '/brand/people/teacher.webp', width: 800, height: 1200 } as const;
const parent = { src: '/brand/people/parent.webp', width: 160, height: 160 } as const;

/**
 * The home page's picture: a teacher in her classroom, and around her what the app did: a plan to
 * review, who needs practice, an approved support plan and a family kept informed.
 */
export function HeroScene({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <figure className="hero-art">
      <div className="hero-stage">
        <span className="hero-sparkle" aria-hidden="true" />
        <img
          className="hero-photo"
          src={teacher.src}
          alt={t('positioning.sceneAlt')}
          width={teacher.width}
          height={teacher.height}
          fetchPriority="high"
        />
        <ul className="hero-notes">
          <li className="hero-note hero-note-plan">
            <MarketingArt name="lesson_planner" />
            <p>
              <strong>{t('positioning.scenePlan')}</strong>
              {t('positioning.scenePlanText')}
            </p>
          </li>
          <li className="hero-note hero-note-practice">
            <p>
              <strong>{t('positioning.scenePractice')}</strong>
              {t('positioning.scenePracticeText')}
              <span className="hero-bar" aria-hidden="true">
                <span />
              </span>
            </p>
          </li>
          <li className="hero-note hero-note-approved">
            <span className="hero-check" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" focusable="false">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <p>
              <strong>{t('positioning.sceneApproved')}</strong>
              {t('positioning.sceneApprovedText')}
            </p>
          </li>
          <li className="hero-note hero-note-family">
            <img src={parent.src} alt="" width={parent.width} height={parent.height} />
            <p>
              <strong>{t('positioning.sceneFamily')}</strong>
              {t('positioning.sceneFamilyText')}
            </p>
          </li>
        </ul>
      </div>
      <figcaption>{t('positioning.sceneNote')}</figcaption>
    </figure>
  );
}
