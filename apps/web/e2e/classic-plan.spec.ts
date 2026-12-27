import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { choosePlanFormat, signUp, uniqueSchoolName, openMore } from './helpers.ts';

const schoolName = 'Colegio De La Inmaculada Concepción';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // The original app's two-week plan, as a Puerto Rico school prints it, with its own standards.
  test(`a two-week plan with Puerto Rico standards prints in the classic format (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await page.goto(`/${locale}/app/settings`);
    const school = page.getByRole('region', { name: t('settings.school') });
    // School names are one of a kind, so each run adds its own town.
    await school.getByLabel(t('settings.schoolName')).fill(uniqueSchoolName(schoolName));
    await school.getByLabel(t('settings.address')).fill('P.O. Box 3400, Manatí, Puerto Rico 00674');
    await school.getByLabel(t('settings.phone')).fill('(787) 854-2079');
    await expect(school.getByLabel(t('settings.planFormat'))).toHaveValue('classic');
    await school.getByRole('button', { name: t('settings.save') }).click();
    await expect(school.getByRole('status')).toHaveText(t('settings.saved'));

    await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2026-11-02`);
    const sm = page.getByRole('link', { name: t('planner.smButton') });
    await expect(sm).toHaveAttribute('href', 'https://loginsma.smaprendizaje.com');
    await expect(sm).toHaveAttribute('target', '_blank');

    // This school types its own codes, so no list.
    await page.getByLabel(t('planner.standardsList')).selectOption('none');
    await openMore(page);
    await page.getByLabel(t('planner.unit')).fill('Chapter four Determining Point of View');
    await page.getByLabel(t('planner.story')).fill('The Doll’s House');
    await page.getByLabel(t('planner.teacherName'), { exact: true }).fill('Mrs. Fred');
    await page.getByLabel(t('planner.addWeek2')).check();
    await page
      .getByLabel(t('planner.objective'), { exact: true })
      .first()
      .fill('Students will identify the narrator’s point of view.');
    await page
      .getByLabel(t('planner.skill', { number: 1 }))
      .first()
      .fill('What is point of view');
    await page
      .getByLabel(t('planner.domain_reading'), { exact: true })
      .first()
      .fill('7.R.6.1, 7.R.4');
    await page.getByLabel(t('planner.domain_writing')).nth(1).fill('7.W.6');

    const monday = page.locator('details.plan-day').first();
    await monday.locator('summary').click();
    const mondayName = t('planner.day_Mon');
    await monday.getByLabel(`${t('planner.theme')} (${mondayName})`).fill('Point of View');
    await monday.getByLabel(t('planner.eca_core')).check();
    await monday.getByLabel(t('planner.dok_2')).check();
    await monday.getByLabel(t('planner.activity_vocabulary'), { exact: true }).check();
    await monday.getByLabel(t('planner.material_book'), { exact: true }).check();

    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/);
    await expect(page.getByLabel(t('planner.domain_reading'), { exact: true }).first()).toHaveValue(
      '7.R.6.1, 7.R.4',
    );
    await page.getByRole('link', { name: t('planner.print') }).click();

    const week1 = page.getByRole('region', { name: t('planner.week', { number: 1 }) });
    await expect(week1).toContainText(schoolName);
    await expect(week1).toContainText('P.O. Box 3400');
    await expect(week1).toContainText(t('planPrint.tel', { phone: '(787) 854-2079' }));
    await expect(week1).toContainText(
      t('planPrint.fromTo', { start: '11/02/2026', end: '11/06/2026' }),
    );
    await expect(week1).toContainText('Students will identify the narrator’s point of view.');
    await expect(week1).toContainText('Point of View');
    await expect(week1).toContainText(t('planPrint.dok_4'));
    await expect(week1).toContainText(t('planPrint.activity_read_pages'));
    // Monday's core mark, Webb level 2, one activity and one material.
    await expect(week1.locator('[data-checked="true"]')).toHaveCount(4);

    const week2 = page.getByRole('region', { name: t('planner.week', { number: 2 }) });
    await expect(week2).toContainText(t('planPrint.week2'));

    const planning = page.getByRole('region', { name: t('planPrint.teachersPlanning') });
    await expect(planning).toContainText('Mrs. Fred');
    await expect(planning).toContainText(`${t('planner.domain_reading')} 7.R.6.1, 7.R.4`);
    await expect(planning).toContainText(`${t('planner.domain_writing')} 7.W.6`);
    await expect(planning).toContainText(t('planPrint.teacherSignature'));
    await expect(planning).toContainText(t('planPrint.principalSignature'));
    const scan = await new AxeBuilder({ page }).analyze();
    expect(scan.violations).toEqual([]);

    // The teacher can switch the layout right on the print page.
    const formats = page.getByRole('navigation', { name: t('settings.planFormat') });
    await formats.getByRole('link', { name: t('settings.planFormat_simple') }).click();
    await expect(page.getByRole('region', { name: t('planPrint.teachersPlanning') })).toHaveCount(
      0,
    );
    await formats.getByRole('link', { name: t('settings.planFormat_classic') }).click();
    await expect(page.getByRole('region', { name: t('planPrint.teachersPlanning') })).toBeVisible();

    const printPath = new URL(page.url()).pathname;
    await choosePlanFormat(page, locale, 'simple');
    await page.goto(printPath);
    await expect(page.getByTestId('print-plan')).toBeVisible();
    await expect(page.getByRole('region', { name: t('planPrint.teachersPlanning') })).toHaveCount(
      0,
    );
    await expect(page.getByTestId('print-standards').first()).toContainText('7.R.6.1, 7.R.4');
  });
}

test('a refused save keeps everything the teacher typed and says what to fix', async ({ page }) => {
  const t = createTranslator('en');
  await signUp(page, 'en');
  await page.goto('/en/app/plans/new?kind=weekly&start=2026-11-02');
  await openMore(page);
  await page.getByLabel(t('planner.unit')).fill('Point of view');
  await page.getByLabel(t('planner.standardsList')).selectOption('none');
  await page.getByText(t('planner.ccAlso'), { exact: true }).click();
  await page.getByLabel(t('planner.domain_reading'), { exact: true }).fill('7.R.6.1');
  // A Puerto Rico code in the Common Core box, which takes official Common Core codes only.
  await page.getByLabel(t('planner.standards'), { exact: true }).fill('7.R.6.1');
  const monday = page.locator('details.plan-day').first();
  await monday.locator('summary').click();
  await monday.getByLabel(t('planner.eca_core')).check();
  await page.getByRole('button', { name: t('planner.save') }).click();

  await expect(page.getByRole('alert').first()).toBeVisible();
  await expect(page.getByText(t('planner.errors.standards'))).toBeVisible();
  await expect(page.getByLabel(t('planner.unit'))).toHaveValue('Point of view');
  await expect(page.getByLabel(t('planner.domain_reading'), { exact: true })).toHaveValue(
    '7.R.6.1',
  );
  await expect(monday.getByLabel(t('planner.eca_core'))).toBeChecked();

  await page.getByLabel(t('planner.standards'), { exact: true }).fill('');
  await page.getByRole('button', { name: t('planner.save') }).click();
  await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/);
  await expect(page.getByLabel(t('planner.unit'))).toHaveValue('Point of view');
  await expect(page.getByLabel(t('planner.domain_reading'), { exact: true })).toHaveValue(
    '7.R.6.1',
  );
});

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a teacher picks Puerto Rico codes from the list into a plan, and they print (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2026-11-02`);
    await page.getByLabel(t('planner.standardsList')).selectOption('pr');
    await page
      .getByLabel(t('planner.listSubject'))
      .selectOption({ label: t('standards.pr_english') });
    await page.getByLabel(t('planner.listGrade')).selectOption('7');

    const reading = t('planner.domain_reading');
    await page
      .getByRole('button', { name: `${t('planner.prChoose')}: ${reading}` })
      .first()
      .click();
    const dialog = page.getByRole('dialog', {
      name: t('planner.prChooseFor', { category: reading }),
    });
    await dialog.getByRole('checkbox', { name: /^7\.R\.6\.1L\b/u }).check();
    const scan = await new AxeBuilder({ page }).include('dialog[open]').analyze();
    expect(scan.violations).toEqual([]);
    await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
    await expect(page.getByLabel(reading, { exact: true }).first()).toHaveValue('7.R.6.1L');

    // Math has no language categories: its one box is named after it, and the empty ones go away.
    await page.getByLabel(t('planner.listSubject')).selectOption({ label: t('standards.pr_math') });
    await page.getByLabel(t('planner.listGrade')).selectOption('5');
    const math = t('planner.subjectStandards', { subject: t('standards.pr_math') });
    await expect(
      page.getByLabel(t('planner.domain_writing'), { exact: true }).first(),
    ).toBeHidden();
    await page
      .getByRole('button', { name: `${t('planner.prChoose')}: ${t('standards.pr_math')}` })
      .first()
      .click();
    const mathDialog = page.getByRole('dialog', {
      name: t('planner.prChooseFor', { category: t('standards.pr_math') }),
    });
    await mathDialog.getByRole('checkbox', { name: /^5\.N\.2\.1\b/u }).check();
    await mathDialog.getByRole('button', { name: t('planner.prAdd') }).click();
    await expect(page.getByLabel(math, { exact: true }).first()).toHaveValue('5.N.2.1');

    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/);
    await page.getByRole('link', { name: t('planner.print') }).click();
    const planning = page.getByRole('region', { name: t('planPrint.teachersPlanning') });
    await expect(planning).toContainText(`${reading} 7.R.6.1L`);
    await expect(planning).toContainText(`${t('planner.domain_other')} 5.N.2.1`);
  });

  // Teachers met "Up to 12 codes per category", and codes a tablet had split with a space.
  test(`every code of a category fits, and a space inside a code is taken out (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2026-11-02`);
    await page.getByLabel(t('planner.standardsList')).selectOption('pr');
    await page
      .getByLabel(t('planner.listSubject'))
      .selectOption({ label: t('standards.pr_english') });
    await page.getByLabel(t('planner.listGrade')).selectOption('3');

    const listening = t('planner.domain_listening_speaking');
    const box = page.getByLabel(listening, { exact: true }).first();
    await box.fill('3. LS. 1.1a');
    await page
      .getByRole('button', { name: `${t('planner.prChoose')}: ${listening}` })
      .first()
      .click();
    const dialog = page.getByRole('dialog', {
      name: t('planner.prChooseFor', { category: listening }),
    });
    // The code typed with spaces is the list's own code, already ticked.
    await expect(dialog.getByRole('checkbox', { name: /^3\.LS\.1\.1a\b/u })).toBeChecked();
    const all = await dialog.getByRole('checkbox').all();
    expect(all.length).toBeGreaterThan(12);
    for (const code of all) await code.check();
    await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
    const chosen = (await box.inputValue()).split(', ');
    expect(chosen).toHaveLength(all.length);

    // Leaving a box tidies it.
    const writing = page.getByLabel(t('planner.domain_writing'), { exact: true }).first();
    await writing.fill('3.W. 1 3.W.2;3. W.3');
    await writing.blur();
    await expect(writing).toHaveValue('3.W.1, 3.W.2, 3.W.3');

    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/);
    await expect(box).toHaveValue(chosen.join(', '));
    await page.getByRole('link', { name: t('planner.print') }).click();
    const planning = page.getByRole('region', { name: t('planPrint.teachersPlanning') });
    await expect(planning).toContainText(`${listening} ${chosen.join(', ')}`);
    await expect(planning).toContainText('3.W.1, 3.W.2, 3.W.3');
  });

  test(`a teacher picks US Common Core codes for each category, as with Puerto Rico's (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2026-11-02`);
    // The school's list, with nothing guessed: the teacher picks the subject and grade.
    await expect(page.getByLabel(t('planner.standardsList'))).toHaveValue('cc');
    await expect(page.getByText(t('planner.listPickFirst'))).toBeVisible();
    await expect(page.getByLabel(t('planner.listSubject'))).toHaveValue('');
    await expect(page.getByLabel(t('planner.listGrade'))).toHaveValue('');
    await page.getByText(t('planner.categoriesAlso'), { exact: true }).click();
    await page
      .getByLabel(t('planner.listSubject'))
      .selectOption({ label: t('planner.ccSubject_ela') });
    await page.getByLabel(t('planner.listGrade')).selectOption('1');

    const code = (dialog: Locator, id: string) =>
      dialog.getByRole('checkbox', { name: new RegExp(`^${id.replaceAll('.', '\\.')} `, 'u') });
    const foundational = t('planner.domain_foundational_skills');
    await page
      .getByRole('button', { name: `${t('planner.prChoose')}: ${foundational}` })
      .first()
      .click();
    const dialog = page.getByRole('dialog', {
      name: t('planner.ccChooseCategory', { category: foundational }),
    });
    // Only the category's own codes: foundational skills, not reading literature.
    await expect(code(dialog, 'CCSS.ELA-Literacy.RL.1.1')).toHaveCount(0);
    await code(dialog, 'CCSS.ELA-Literacy.RF.1.3b').check();
    const scan = await new AxeBuilder({ page }).include('dialog[open]').analyze();
    expect(scan.violations).toEqual([]);
    await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
    await expect(page.getByLabel(foundational, { exact: true }).first()).toHaveValue(
      'CCSS.ELA-Literacy.RF.1.3b',
    );

    const reading = t('planner.domain_reading');
    await page
      .getByRole('button', { name: `${t('planner.prChoose')}: ${reading}` })
      .first()
      .click();
    const readingDialog = page.getByRole('dialog', {
      name: t('planner.ccChooseCategory', { category: reading }),
    });
    await code(readingDialog, 'CCSS.ELA-Literacy.RL.1.1').check();
    await readingDialog.getByRole('button', { name: t('planner.prAdd') }).click();
    await expect(page.getByLabel(reading, { exact: true }).first()).toHaveValue(
      'CCSS.ELA-Literacy.RL.1.1',
    );

    // Math's codes are all under other standards: only that category offers "Choose codes".
    await page
      .getByLabel(t('planner.listSubject'))
      .selectOption({ label: t('planner.ccSubject_math') });
    const other = t('planner.domain_other');
    await expect(
      page.getByRole('button', { name: `${t('planner.prChoose')}: ${other}` }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole('button', {
        name: `${t('planner.prChoose')}: ${t('planner.domain_listening_speaking')}`,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: `${t('planner.prChoose')}: ${foundational}` }),
    ).toHaveCount(0);

    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/);
    await page.getByRole('link', { name: t('planner.print') }).click();
    const planning = page.getByRole('region', { name: t('planPrint.teachersPlanning') });
    await expect(planning).toContainText(`${foundational} CCSS.ELA-Literacy.RF.1.3b`);
    await expect(planning).toContainText(`${reading} CCSS.ELA-Literacy.RL.1.1`);
  });

  test(`a teacher picks US Common Core codes from the list into a plan, and they print (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2026-11-02`);
    const box = page.getByLabel(t('planner.standards'), { exact: true }).first();
    await box.fill('CCSS.Math.Content.4.NF.A.1');

    // Math, grade 4: search narrows the list; ticked codes are added one per line, and a code
    // already in the box stays ticked.
    await page
      .getByLabel(t('planner.listSubject'))
      .selectOption({ label: t('planner.ccSubject_math') });
    await page.getByLabel(t('planner.listGrade')).selectOption('4');
    await page
      .getByRole('button', { name: t('planner.ccChoose') })
      .first()
      .click();
    const dialog = page.getByRole('dialog', {
      name: t('planner.ccChooseFor', { subject: t('planner.ccSubject_math'), grade: '4' }),
    });
    const code = (id: string) =>
      dialog.getByRole('checkbox', { name: new RegExp(`^${id.replaceAll('.', '\\.')} `, 'u') });
    await expect(code('CCSS.Math.Content.4.NF.A.1')).toBeChecked();
    await dialog.getByLabel(t('planner.pickerSearch')).fill('decimal notation');
    await expect(code('CCSS.Math.Content.4.NF.A.1')).toHaveCount(0);
    await code('CCSS.Math.Content.4.NF.C.6').check();
    await dialog.getByLabel(t('planner.pickerSearch')).fill('zzzz');
    await expect(dialog.getByRole('status')).toHaveText(t('planner.pickerNoMatch'));
    const scan = await new AxeBuilder({ page }).include('dialog[open]').analyze();
    expect(scan.violations).toEqual([]);
    await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
    await expect(box).toHaveValue('CCSS.Math.Content.4.NF.A.1\nCCSS.Math.Content.4.NF.C.6');

    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/);
    await page.getByRole('link', { name: t('planner.print') }).click();
    await expect(page.getByText('CCSS.Math.Content.4.NF.C.6').first()).toBeVisible();
  });

  test(`the standards page lists Puerto Rico codes by subject and grade (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale);
    await page.goto(`/${locale}/app/standards`);
    await page.getByRole('link', { name: t('standards.set_puerto_rico') }).click();
    await page
      .getByLabel(t('standards.subject'))
      .selectOption({ label: t('standards.pr_english') });
    await page.getByLabel(t('standards.grade')).selectOption('7');
    await page.getByRole('button', { name: t('standards.show') }).click();
    await expect(page.getByTestId('standards-list')).toContainText('7.R.6.1L');
    await expect(page.getByText(t('standards.prSource'))).toBeVisible();
  });
}
