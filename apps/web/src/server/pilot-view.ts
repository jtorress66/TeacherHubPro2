import type { UseCaseError } from '@thp/application';
import { pilotGoalUnits, type PilotGoalKind } from '@thp/domain';
import type { Locale, MessageKey, Translate } from '@thp/i18n';

const dash = '—';

const number = (value: number, locale: Locale): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);

/** A goal's value in its unit: a share, plans or hours. */
export function pilotValue(
  kind: PilotGoalKind,
  value: number | null,
  locale: Locale,
  t: Translate,
): string {
  if (value === null) return dash;
  return t(`skills.pilotUnit_${pilotGoalUnits[kind]}`, { value: number(value, locale) });
}

/** The change from before to after, signed; a share changes in points. */
export function pilotChange(
  kind: PilotGoalKind,
  change: number | null,
  locale: Locale,
  t: Translate,
): string {
  if (change === null) return dash;
  const signed = `${change > 0 ? '+' : ''}${number(change, locale)}`;
  const unit = pilotGoalUnits[kind];
  return t(unit === 'percent' ? 'skills.pilotUnit_points' : `skills.pilotUnit_${unit}`, {
    value: signed,
  });
}

/** Pilot rules said in the pilot's own words rather than the general message. */
export function pilotErrorKey(error: UseCaseError): MessageKey | null {
  if (!('field' in error)) return null;
  if (error.field === 'pilot') return 'skills.pilotErrorRunning';
  if (error.field === 'startDate' && error.code === 'not_allowed') return 'skills.pilotErrorStart';
  if (error.field === 'endDate' && (error.code === 'too_short' || error.code === 'too_long')) {
    return 'skills.pilotErrorLength';
  }
  return null;
}
