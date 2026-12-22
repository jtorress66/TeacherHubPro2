import type { ObservationLog } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { ObservationForm } from './observation-form.tsx';
import { ObservationPatterns, TriedResults } from './observation-patterns.tsx';
import { ObservationTimeline } from './observation-timeline.tsx';

/** The observation log: a quick entry first, then what keeps coming up, then every entry. */
export function ObservationsTab(props: {
  readonly locale: Locale;
  readonly path: string;
  readonly log: ObservationLog;
  readonly today: string;
  readonly saved: boolean;
  readonly edit: string | undefined;
}) {
  const { locale, log, path } = props;
  const t = createTranslator(locale);
  const tabHref = `${path}?tab=observations`;
  const printHref = `${path}/observations/print`;
  const ids = { locale, classId: log.cls.id, studentId: log.student.id };
  const entry = log.observations.find((one) => one.id === props.edit) ?? null;
  return (
    <>
      <section
        id="observe"
        className="card stack profile-card observe-card"
        aria-labelledby="observe-heading"
      >
        <div>
          <p className="profile-eyebrow">{t('observe.title')}</p>
          <h2 id="observe-heading">
            {t(entry === null ? 'observe.quickTitle' : 'observe.editTitle')}
          </h2>
          <p className="hint">{t(entry === null ? 'observe.quickHint' : 'observe.intro')}</p>
        </div>
        {props.saved ? (
          <p className="notice" role="status">
            {t('observe.saved')}
          </p>
        ) : null}
        {/* A saved entry starts the form again, empty, ready for the next one. */}
        <ObservationForm
          key={`${String(log.observations.length)}-${entry?.id ?? 'new'}`}
          {...ids}
          today={props.today}
          entry={entry}
          cancelHref={tabHref}
        />
        <p className="hint observe-privacy">🔒 {t('observe.privacy')}</p>
      </section>
      <p className="notice observe-always">{t('observe.always')}</p>
      <ObservationPatterns
        locale={locale}
        patterns={log.patterns}
        profileHref={path}
        printHref={printHref}
      />
      {log.observations.length === 0 ? null : <TriedResults locale={locale} tried={log.tried} />}
      <ObservationTimeline
        {...ids}
        observations={log.observations}
        tabHref={tabHref}
        printHref={printHref}
      />
    </>
  );
}
