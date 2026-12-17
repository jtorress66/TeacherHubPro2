import { savedMinutes, type TimeSaved, type TimeSavingAction } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { hoursAndMinutes } from '../server/follow-up-view.ts';

/**
 * TeacherHubPro 2.0: the teacher's estimated time saved this week, always beside how it is
 * counted, so it is never read as a measurement.
 */
export function TimeSavedLine(props: { readonly locale: Locale; readonly saved: TimeSaved }) {
  const t = createTranslator(props.locale);
  const { saved } = props;
  return (
    <section
      className="time-saved-tile"
      aria-labelledby="time-saved-heading"
      data-testid="time-saved"
    >
      <h3 id="time-saved-heading">{t('skills.timeSavedTitle')}</h3>
      <p className={saved.minutes === 0 ? 'time-saved-value is-empty' : 'time-saved-value'}>
        {saved.minutes === 0
          ? t('skills.timeSavedNone')
          : saved.minutes < 60
            ? t('skills.timeSavedShort', { minutes: saved.minutes })
            : t('skills.timeSavedTotal', hoursAndMinutes(saved.minutes))}
      </p>
      <details>
        <summary>{t('skills.timeSavedHow')}</summary>
        <p className="hint">{t('skills.timeSavedMethod')}</p>
        <ul className="time-saved-method">
          {(Object.keys(savedMinutes) as TimeSavingAction[]).map((action) => (
            <li key={action}>
              {t(`skills.timeSaved_${action}`, {
                units: saved.items.find((item) => item.action === action)?.units ?? 0,
                minutes: savedMinutes[action].minutes,
              })}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
