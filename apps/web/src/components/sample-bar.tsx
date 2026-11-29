import type { SampleSchool } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { leaveSampleSchoolAction } from '../app/_lib/sample-school-actions.ts';
import { sampleBar } from '../server/sample-school.ts';

/** On every app page of a sample school: time and AI tries left, and the way to a real trial. */
export function SampleBar(props: {
  readonly locale: Locale;
  readonly sample: SampleSchool;
  readonly now: Date;
}) {
  const t = createTranslator(props.locale);
  const { ends, tries } = sampleBar(props.sample, props.now, props.locale);
  return (
    <section
      className="notice sample-bar no-print"
      aria-label={t('sampleSchool.barLabel')}
      data-testid="sample-bar"
    >
      <p>
        <strong>{t('sampleSchool.barLabel')}</strong> <span>{ends}</span>{' '}
        <span data-testid="sample-tries">{tries}</span>{' '}
        <strong>{t('sampleSchool.barPrivate')}</strong>
      </p>
      <form action={leaveSampleSchoolAction}>
        <input type="hidden" name="locale" value={props.locale} />
        <button type="submit" className="button accent">
          {t('sampleSchool.barTrial')}
        </button>
      </form>
    </section>
  );
}

/** In place of what a sample school cannot do: email, payments and connections. */
export function SampleLocked({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <p role="status" className="notice" data-testid="sample-locked">
      {t('sampleSchool.locked')}
    </p>
  );
}
