import { expect, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';

/** Next school year, like "2027-2028". */
export const nextSchoolYear = (): string => {
  const year = new Date().getFullYear() + 1;
  return `${String(year)}-${String(year + 1)}`;
};

/** A made-up family applying; the same fields in every language. */
export interface Applicant {
  readonly guardianFirst: string;
  readonly guardianLast: string;
  readonly email: string;
  readonly street: string;
  readonly city: string;
  readonly region: string;
  readonly postalCode: string;
  readonly country: string;
  readonly childFirst: string;
  readonly childLast: string;
  readonly staffNote: string;
}

/** Turns applications on for Pre-K to grade 1 next school year; returns the public link. */
export async function openApplications(page: Page, locale: Locale): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/applications`);
  const form = page.getByRole('form', { name: t('admissions.setupHeading') });
  await form.getByLabel(t('admissions.enabled')).check();
  for (const grade of ['PK', 'K', '1'] as const) {
    await form.getByLabel(t(`admissions.grade_${grade}`), { exact: true }).check();
  }
  await form.getByLabel(t('admissions.schoolYears')).fill(nextSchoolYear());
  await form.getByRole('button', { name: t('admissions.save') }).click();
  await expect(form.getByRole('status')).toHaveText(t('admissions.saved'));
  await page.reload();
  return (await page.getByTestId('application-link').textContent()) ?? '';
}

/** A family fills in the public form (one child) and sends it. */
export async function fillApplication(
  page: Page,
  locale: Locale,
  link: string,
  family: Applicant,
): Promise<void> {
  const t = createTranslator(locale);
  const mark = ` ${t('admissions.requiredMark')}`;
  await page.goto(link);
  const form = page.getByRole('form', { name: t('admissions.submit') });
  const fill = async (name: string, value: string) => {
    await form.locator(`[name="${name}"]`).fill(value);
  };
  await fill('guardian1.firstName', family.guardianFirst);
  await fill('guardian1.lastName', family.guardianLast);
  await fill('guardian1.email', family.email);
  await fill('guardian1.emailConfirm', family.email);
  await fill('guardian1.cellPhone', '787-555-0100');
  await fill('address.street', family.street);
  await fill('address.city', family.city);
  await fill('address.region', family.region);
  await fill('address.postalCode', family.postalCode);
  await fill('address.country', family.country);
  await fill('address.homePhone', '787-555-0101');
  await fill('students.0.firstName', family.childFirst);
  await fill('students.0.lastName', family.childLast);
  await fill('students.0.birthdate', '2021-05-04');
  await form.getByLabel(`${t('admissions.grade')}${mark}`).selectOption('PK');
  await form.getByLabel(`${t('admissions.schoolYear')}${mark}`).selectOption(nextSchoolYear());
  await form.getByLabel(t('admissions.heardFrom')).first().selectOption('friend');
  await form
    .getByRole('checkbox', { name: new RegExp(t('admissions.consent').slice(0, 20), 'u') })
    .check();
  await form.getByRole('button', { name: t('admissions.submit') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('admissions.sentTitle'));
}

/** On an open application: sets its status and the school's notes. */
export async function setApplicationStatus(
  page: Page,
  locale: Locale,
  status: 'in_review' | 'accepted' | 'declined',
  note: string,
): Promise<void> {
  const t = createTranslator(locale);
  const form = page.getByRole('form', { name: t('admissions.col_status') });
  await form.getByLabel(t('admissions.col_status')).selectOption(status);
  await form.getByLabel(t('admissions.staffNotes')).fill(note);
  await form.getByRole('button', { name: t('admissions.update') }).click();
  await expect(form.getByRole('status')).toHaveText(t('admissions.updated'));
}
