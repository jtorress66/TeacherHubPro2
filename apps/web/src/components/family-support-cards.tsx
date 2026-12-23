import type { StudentSupport } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/**
 * What helps a child, as their family reads it: what each support does at school and one idea for
 * home. Fixed words, no AI; the teacher's preview shows the same cards.
 */
export function FamilySupportCards(props: {
  readonly locale: Locale;
  readonly supports: readonly StudentSupport[];
  /** The level of each card's heading, to fit the page around it. */
  readonly heading: 'h3' | 'h4';
}) {
  const t = createTranslator(props.locale);
  const Heading = props.heading;
  return (
    <div className="family-cards">
      {props.supports.map((support) => (
        <article key={support} className="family-card" data-testid="family-support">
          <Heading>{t(`skills.support_${support}`)}</Heading>
          <p>
            <strong className="family-support-label">{t('familySupports.atSchool')}</strong>
            {t(`familySupports.school_${support}`)}
          </p>
          <p className="family-support-home">
            <strong className="family-support-label">{t('familySupports.atHome')}</strong>
            {t(`familySupports.home_${support}`)}
          </p>
        </article>
      ))}
    </div>
  );
}
