import type { FamilyCardView, FamilyProgress } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/**
 * TeacherHubPro 2.0: one shared skill as a family reads it, in plain words with an activity to
 * try at home; on the portal also with the child's progress in an encouraging word. The same
 * card is the teacher's preview.
 */
export function FamilyCardItem(props: {
  readonly locale: Locale;
  readonly view: FamilyCardView;
  /** The child's progress; null in the teacher's preview. */
  readonly progress: FamilyProgress | null;
}) {
  const { locale, view, progress } = props;
  const t = createTranslator(locale);
  return (
    <article
      className={`family-card ${progress === null ? '' : `family-${progress}`}`}
      data-testid="family-card"
    >
      <div className="family-card-head">
        <h3 lang={view.language}>{view.title}</h3>
        {progress === null ? null : (
          <span className="family-progress" data-testid="family-progress">
            <span className="family-progress-dot" aria-hidden="true" />
            {t(`skills.familyProgress_${progress}`)}
          </span>
        )}
      </div>
      <p lang={view.language}>{view.meaning}</p>
      <details className="family-home">
        <summary>{t('skills.familyTryAtHome', { minutes: view.minutes })}</summary>
        <ol lang={view.language}>
          {view.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </details>
      {view.translated ? (
        <p className="hint family-translated">{t('skills.familyTranslated')}</p>
      ) : null}
    </article>
  );
}
