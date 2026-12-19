'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { UseCaseError } from '@thp/application';
import type { ImpactReportId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { impactErrorKey, impactShareUrl } from '../../server/impact-view.ts';
import { requireUser } from './auth.ts';
import { teacherTimeZone } from './time-zone.ts';

export interface ImpactFormState {
  /** What was sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  /** A new share link, shown once: only its hash is kept. */
  readonly url?: string;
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
  const reportId = text(data, 'reportId') as ImpactReportId;
  const list = `/${locale}/app/impact`;
  return { locale, actor: user, reportId, list, page: `${list}/${reportId}` };
}

function done(page: string, what: string, anchor = ''): never {
  revalidatePath(page);
  redirect(`${page}?done=${what}${anchor}`);
}

function refused(error: UseCaseError, locale: Locale, data: FormData): ImpactFormState {
  const form = rejectedForm(error, locale, data);
  const key = impactErrorKey(error);
  if (key === null || !('field' in error)) return form;
  return { ...form, errors: { [error.field]: createTranslator(locale)(key) } };
}

/** Measures the previewed period again, freezes it and seals it. */
export async function publishImpactAction(
  _state: ImpactFormState,
  data: FormData,
): Promise<ImpactFormState> {
  const { locale, actor, list } = await caller(data);
  const report = await getAppContainer().publishImpactReport.execute({
    actor,
    timeZone: await teacherTimeZone(),
    input: {
      title: text(data, 'title'),
      from: text(data, 'from'),
      to: text(data, 'to'),
      classIds: texts(data, 'classIds'),
    },
  });
  if (!report.ok) return refused(report.error, locale, data);
  revalidatePath(list);
  done(`${list}/${report.value.id}`, 'published');
}

/** Saves the school's own summary; blank removes it. */
export async function setImpactSummaryAction(
  _state: ImpactFormState,
  data: FormData,
): Promise<ImpactFormState> {
  const { locale, actor, reportId, page } = await caller(data);
  const saved = await getAppContainer().setImpactSummary.execute({
    actor,
    reportId,
    summary: text(data, 'summary'),
  });
  if (!saved.ok) return refused(saved.error, locale, data);
  done(page, 'summary', '#impact-summary');
}

/** Whether TeacherHubPro may count the report in its overall totals, without the school's name. */
export async function setImpactTotalsAction(
  _state: ImpactFormState,
  data: FormData,
): Promise<ImpactFormState> {
  const { locale, actor, reportId, page } = await caller(data);
  const saved = await getAppContainer().setImpactInTotals.execute({
    actor,
    reportId,
    inTotals: text(data, 'inTotals') === 'yes',
  });
  if (!saved.ok) return refused(saved.error, locale, data);
  done(page, 'totals', '#impact-manage');
}

/** A new share link for a year, replacing any earlier one; shown once. */
export async function shareImpactAction(
  _state: ImpactFormState,
  data: FormData,
): Promise<ImpactFormState> {
  const { locale, actor, reportId, page } = await caller(data);
  const app = getAppContainer();
  const shared = await app.shareImpactReport.execute({ actor, reportId });
  if (!shared.ok) return refused(shared.error, locale, data);
  revalidatePath(page);
  return { url: impactShareUrl(app.appUrl, locale, shared.value.token) };
}

/** Turns the share link off. */
export async function stopSharingImpactAction(
  _state: ImpactFormState,
  data: FormData,
): Promise<ImpactFormState> {
  const { locale, actor, reportId, page } = await caller(data);
  const stopped = await getAppContainer().stopSharingImpactReport.execute({ actor, reportId });
  if (!stopped.ok) return refused(stopped.error, locale, data);
  done(page, 'stopped', '#impact-manage');
}

/** Removes the report; the school's own results stay as they are. */
export async function deleteImpactAction(
  _state: ImpactFormState,
  data: FormData,
): Promise<ImpactFormState> {
  const { locale, actor, reportId, list } = await caller(data);
  const deleted = await getAppContainer().deleteImpactReport.execute({ actor, reportId });
  if (!deleted.ok) return refused(deleted.error, locale, data);
  done(list, 'deleted');
}
