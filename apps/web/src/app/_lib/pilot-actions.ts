'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { UseCaseError } from '@thp/application';
import { pilotGoalKinds, targetField, type PilotId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { pilotErrorKey } from '../../server/pilot-view.ts';
import { requireUser } from './auth.ts';
import { teacherTimeZone } from './time-zone.ts';

export interface PilotFormState {
  /** What was sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
}

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const texts = (data: FormData, key: string): string[] =>
  data.getAll(key).flatMap((value) => (typeof value === 'string' ? [value] : []));

const localeOf = (data: FormData): Locale => {
  const raw = data.get('locale');
  return isLocale(raw) ? raw : 'en';
};

async function caller(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  return { locale, actor: user, page: `/${locale}/app/pilot`, timeZone: await teacherTimeZone() };
}

function done(page: string, what: string, anchor = ''): never {
  revalidatePath(page);
  redirect(`${page}?done=${what}${anchor}`);
}

function refused(error: UseCaseError, locale: Locale, data: FormData): PilotFormState {
  const form = rejectedForm(error, locale, data);
  const key = pilotErrorKey(error);
  if (key === null || !('field' in error)) return form;
  return { ...form, errors: { [error.field]: createTranslator(locale)(key) } };
}

/** Sets up the school's pilot: dates, classes (none ticked means all) and up to three goals. */
export async function createPilotAction(
  _state: PilotFormState,
  data: FormData,
): Promise<PilotFormState> {
  const { locale, actor, page, timeZone } = await caller(data);
  const chosen = new Set(texts(data, 'goal'));
  const pilot = await getAppContainer().createPilot.execute({
    actor,
    timeZone,
    input: {
      name: text(data, 'name'),
      startDate: text(data, 'startDate'),
      endDate: text(data, 'endDate'),
      classIds: texts(data, 'classIds'),
      goals: [
        ...pilotGoalKinds
          .filter((kind) => chosen.has(kind))
          .map((kind) => ({ kind, target: text(data, targetField(kind)) })),
        // A goal sent that isn't on the list is refused by the rules, not dropped here.
        ...[...chosen]
          .filter((kind) => !(pilotGoalKinds as readonly string[]).includes(kind))
          .map((kind) => ({ kind, target: '' })),
      ],
    },
  });
  if (!pilot.ok) return refused(pilot.error, locale, data);
  done(page, 'created', '#pilot-current');
}

/** Finishes the pilot now, freezing its report. */
export async function finishPilotAction(
  _state: PilotFormState,
  data: FormData,
): Promise<PilotFormState> {
  const { locale, actor, page, timeZone } = await caller(data);
  const finished = await getAppContainer().finishPilot.execute({
    actor,
    timeZone,
    pilotId: text(data, 'pilotId') as PilotId,
  });
  if (!finished.ok) return refused(finished.error, locale, data);
  done(page, 'finished', `#pilot-${finished.value.id}`);
}

/** Saves "What we learned" on a finished pilot. */
export async function setPilotLessonAction(
  _state: PilotFormState,
  data: FormData,
): Promise<PilotFormState> {
  const { locale, actor, page } = await caller(data);
  const saved = await getAppContainer().setPilotLesson.execute({
    actor,
    pilotId: text(data, 'pilotId') as PilotId,
    lesson: text(data, 'lesson'),
  });
  if (!saved.ok) return refused(saved.error, locale, data);
  done(page, 'lesson', `#pilot-${saved.value.id}`);
}

/** Removes a pilot; the school's own results stay as they are. */
export async function deletePilotAction(
  _state: PilotFormState,
  data: FormData,
): Promise<PilotFormState> {
  const { locale, actor, page } = await caller(data);
  const deleted = await getAppContainer().deletePilot.execute({
    actor,
    pilotId: text(data, 'pilotId') as PilotId,
  });
  if (!deleted.ok) return refused(deleted.error, locale, data);
  done(page, 'deleted');
}
