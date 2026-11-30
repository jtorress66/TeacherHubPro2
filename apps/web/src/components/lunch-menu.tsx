import type { LunchDay } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { lunchDayName } from '../server/lunch-display.ts';

/** Days with a lunch: the day, the menu, and the allergy notes when there are any. */
export function LunchDayItems({
  days,
  locale,
  label,
}: {
  readonly days: readonly LunchDay[];
  readonly locale: Locale;
  readonly label: string;
}) {
  const t = createTranslator(locale);
  return (
    <ul className="list" aria-label={label}>
      {days.map((day) => (
        <li key={day.date} data-testid="lunch">
          <strong>{lunchDayName(day.date, locale)}</strong>
          <br />
          {day.menu}
          {day.allergyNotes === null ? null : (
            <>
              <br />
              <span className="hint">
                {t('lunchMenu.allergyLabel', { notes: day.allergyNotes })}
              </span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
