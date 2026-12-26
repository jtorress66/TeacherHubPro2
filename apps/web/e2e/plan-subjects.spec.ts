import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { choosePlanFormat, signUp, uniqueEmail, openMore } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** What each class is called on each list; Common Core has no Spanish class. */
const subjects = [
  { asked: 'spanish', pr: 'spanish', cc: '', language: 'es' },
  { asked: 'ela', pr: 'english', cc: 'ela', language: 'en' },
  { asked: 'math', pr: 'math', cc: 'math', language: null },
  { asked: 'science', pr: 'science', cc: 'science', language: null },
  { asked: 'social_studies', pr: 'social_studies', cc: 'social_studies', language: null },
] as const;
const lists = [
  { asked: 'puerto_rico', editor: 'pr' },
  { asked: 'common_core', editor: 'cc' },
] as const;
const languageClasses: readonly string[] = ['spanish', 'english'];

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

  async function draft(
    page: Page,
    ask: { readonly list: string; readonly subject: string; readonly grade: string },
  ) {
    await page.goto(`/${locale}/app/plans/draft`);
    const form = page.getByRole('form', { name: t('drafts.title') });
    await form.getByLabel(t('drafts.subject'), { exact: true }).selectOption(ask.subject);
    await form.getByLabel(t('drafts.grade'), { exact: true }).selectOption(ask.grade);
    await form.getByLabel(t('drafts.topic'), { exact: true }).fill('Los cuentos');
    await openMore(form);
    await form.getByLabel(t('planner.standardsList'), { exact: true }).selectOption(ask.list);
    const language = await form.getByLabel(t('assistant.language'), { exact: true }).inputValue();
    await form.getByRole('button', { name: t('drafts.submit') }).click();
    await expect(page).toHaveURL(/\/plans\/new\?draft=/u, { timeout: 30_000 });
    return language;
  }

  // The whole editor must agree with what the teacher asked for, for every subject and list.
  test(`every box of a drafted plan matches what the teacher asked for (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await signUp(page, locale, uniqueEmail('subjects'));
    for (const list of lists) {
      for (const subject of subjects) {
        await test.step(`${subject.asked} on ${list.asked}`, async () => {
          // Grade 8: Puerto Rico science goes by school level there.
          const language = await draft(page, {
            list: list.asked,
            subject: subject.asked,
            grade: '8',
          });
          expect(language).toBe(subject.language ?? locale);

          await expect(field(page, t('planner.planTitle'))).toHaveValue('Los cuentos');
          await expect(field(page, t('planner.teacherName'))).not.toHaveValue('');
          await expect(field(page, t('planner.grade'))).toHaveValue('8');
          await expect(page.getByText(t('planner.titleHint'))).toHaveCount(0);

          const own = subject[list.editor];
          await expect(field(page, t('planner.standardsList'))).toHaveValue(list.editor);
          await expect(field(page, t('planner.listSubject'))).toHaveValue(own);
          await expect(field(page, t('planner.listGrade'))).toHaveValue(
            own === 'science' && list.editor === 'pr' ? 'intermediate' : '8',
          );

          // The AI's code, with what it says, on the list asked for and nowhere else.
          const notes = page.locator('.code-notes li');
          await expect(notes).toHaveCount(own === '' ? 0 : 1);
          const commonCore = field(page, t('planner.standards'));
          const reading = field(page, t('planner.domain_reading'));
          if (list.editor === 'pr') {
            await expect(commonCore).toBeHidden();
            await expect(commonCore).toHaveValue('');
            await expect(reading).toBeVisible({ visible: languageClasses.includes(own) });
          } else {
            await expect(commonCore).toBeVisible();
            await expect(commonCore).toHaveValue(own === '' ? '' : /^CCSS\.\S+$/u);
            await expect(reading).toBeHidden();
          }
          // The other list's own choice never names another subject.
          await page
            .getByText(t(list.editor === 'pr' ? 'planner.ccAlso' : 'planner.categoriesAlso'), {
              exact: true,
            })
            .click();
          if (list.editor === 'pr') {
            await expect(field(page, t('planner.ccSubject'))).toHaveValue(subject.cc);
            await expect(field(page, t('planner.ccGrade'))).toHaveValue('8');
          }
          for (const box of await page.locator('.plan-editor textarea').all()) {
            expect(await box.inputValue()).not.toMatch(/\*\*|\|---|^#/mu);
          }
        });
      }
    }
    expect(await axe(page)).toEqual([]);
  });

  test(`a Spanish plan stays right when saved, reopened and printed (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale, uniqueEmail('spanish'));
    await draft(page, { list: 'puerto_rico', subject: 'spanish', grade: '3' });
    const editor = page.locator('.plan-standards');
    expect(await axe(page)).toEqual([]);

    // Picking a code says at once what it means, and so does typing one.
    const writing = t('planner.domain_writing');
    await page.getByRole('button', { name: `${t('planner.prChoose')}: ${writing}` }).click();
    const dialog = page.getByRole('dialog', {
      name: t('planner.prChooseFor', { category: writing }),
    });
    await dialog.getByRole('checkbox').first().check();
    await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
    await expect(editor.locator('.code-notes')).toHaveCount(2);
    await field(page, t('planner.domain_reading')).fill('3.LL.ICD.2, ESCUELA.7');
    await expect(editor.getByText(/^3\.LL\.ICD\.2 Narra historias o cuentos/u)).toBeVisible();

    // Common Core codes added as an extra keep their line open.
    await page.getByText(t('planner.ccAlso'), { exact: true }).click();
    const subject = field(page, t('planner.ccSubject'));
    await expect(subject.locator('option:checked')).toHaveText(t('planner.pickSubject'));
    await expect(page.getByRole('button', { name: t('planner.ccChoose') })).toHaveCount(0);
    await subject.selectOption('ela');
    await page.getByRole('button', { name: t('planner.ccChoose') }).click();
    const extra = page.getByRole('dialog', {
      name: t('planner.ccChooseFor', { subject: t('planner.ccSubject_ela'), grade: '3' }),
    });
    await extra.getByRole('checkbox').first().check();
    await extra.getByRole('button', { name: t('planner.prAdd') }).click();

    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
    await expect(field(page, t('planner.listSubject'))).toHaveValue('spanish');
    await expect(field(page, t('planner.listGrade'))).toHaveValue('3');
    await expect(field(page, t('planner.standards'))).toBeVisible();
    await expect(editor.locator('.code-notes')).toHaveCount(4);

    // A Spanish class prints in Spanish, with its grade and teacher, and without symbols.
    await page.getByRole('link', { name: t('planner.print') }).click();
    const es = createTranslator('es');
    const planning = page.getByRole('region', { name: es('planPrint.teachersPlanning') });
    await expect(planning).toContainText(`${es('planPrint.grade')} 3`);
    await expect(planning).not.toContainText(`${es('planPrint.teacher')} _____`);
    await expect(planning).toContainText('Success criteria:');
    expect(await page.getByTestId('print-plan').innerText()).not.toContain('**');
    const printPath = new URL(page.url()).pathname;
    await choosePlanFormat(page, locale, 'simple');
    await page.goto(printPath);
    await expect(page.getByTestId('print-standards')).toContainText('Narra historias o cuentos');
  });

  test(`a new plan asks for its subject and follows its class’s grade (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale, uniqueEmail('blank'));
    await page.goto(`/${locale}/app/classes`);
    const form = page.getByRole('form', { name: t('classes.newClass') });
    await form.getByLabel(t('classes.name')).fill('Historia 6');
    await form.getByLabel(t('classes.grade')).fill('6');
    await form.getByRole('button', { name: t('classes.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Historia 6');
    await page.goto(`/${locale}/app/plans/new?kind=weekly`);
    const subject = field(page, t('planner.listSubject'));
    const grade = field(page, t('planner.listGrade'));
    await expect(subject).toHaveValue('');
    await expect(grade).toHaveValue('');
    await expect(page.getByText(t('planner.listPickFirst'))).toBeVisible();
    await expect(page.getByRole('button', { name: t('planner.ccChoose') })).toHaveCount(0);
    expect(await axe(page)).toEqual([]);

    await field(page, t('planner.class')).selectOption({ label: 'Historia 6' });
    await expect(grade).toHaveValue('6');
    await subject.selectOption('ela');
    await expect(page.getByRole('button', { name: t('planner.ccChoose') })).toBeVisible();

    await page.setViewportSize({ width: 320, height: 640 });
    const wider = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(wider).toBe(false);
  });
}
