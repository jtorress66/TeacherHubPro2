import { expect } from '@playwright/test';
import { windowFor } from './tour-kit.ts';
import { reveal, take, worker, type Tour } from './tour-state.ts';
import { dayAndNight } from './tour-students.ts';

// TeacherHubPro 2.0 screens of the learning and families chapters: the study helper, a
// real-world project and a family card, all for the imported class's made-up students.

/** Issues the imported class's student links once, and returns Lucía's. */
async function luciaLink(tour: Tour): Promise<string> {
  const { page, t } = tour;
  const known = tour.links.get('Lucía Ortiz');
  if (known !== undefined) return known;
  await page.goto(`${tour.importedClass}/student-links`);
  await page.getByRole('button', { name: t('studentLinks.issue') }).click();
  const issued = page.getByRole('region', { name: t('studentLinks.issuedTitle') });
  const link =
    (await issued
      .getByRole('row')
      .filter({ hasText: 'Lucía Ortiz' })
      .getByTestId('student-link')
      .getAttribute('href')) ?? '';
  tour.links.set('Lucía Ortiz', link);
  return link;
}

/** The teacher turns the helper on; Lucía asks it about day and night on her phone. */
export async function studyHelper(tour: Tour) {
  const { page, t, browser, locale } = tour;
  const link = await luciaLink(tour);
  await page.goto(tour.importedClass);
  await page.getByRole('link', { name: t('skills.helperNav') }).click();
  const settings = page.getByRole('form', { name: t('skills.helperSettings') });
  await settings.getByLabel(t('skills.helperEnable')).check();
  await settings.getByRole('button', { name: t('skills.helperSave') }).click();
  await expect(page.getByTestId('helper-status')).toHaveText(t('skills.helperStatusOn'));

  const phone = await windowFor(browser, locale, 'phone');
  const student = await phone.newPage();
  await student.goto(link);
  await student.getByRole('link', { name: t('skills.helperOpen') }).click();
  const form = student.getByRole('form', { name: t('skills.helperQuestion') });
  await form.getByLabel(t('skills.helperQuestion')).fill(tour.words.helperQuestion);
  await form.getByRole('button', { name: t('skills.helperAsk') }).click();
  await expect(student.getByTestId('helper-reply').last()).toBeVisible(worker);
  await expect(student.getByText(t('skills.helperThinking'))).toHaveCount(0, worker);
  await reveal(student.getByTestId('helper-turn').last());
  await take(tour, 'studyHelper', {
    page: student,
    focus: student.getByTestId('helper-reply').last(),
  });
  await phone.close();
}

/** The AI drafts a three-day project on day and night; the teacher renames it. */
export async function project(tour: Tour) {
  const { page, t, words } = tour;
  await page.goto(tour.importedClass);
  await page.getByRole('link', { name: t('skills.projectNav') }).click();
  const form = page.getByRole('form', { name: t('skills.projectNew') });
  await form.getByLabel(t('skills.projectTyped')).fill(dayAndNight);
  await form.getByLabel(t('skills.projectAngle')).fill(words.projectAngle);
  await form.getByLabel(t('skills.projectDays')).fill('3');
  await form.getByRole('button', { name: t('skills.projectDraft') }).click();
  await expect(page.getByTestId('project-status')).toHaveText(
    t('skills.projectStatus_draft'),
    worker,
  );
  const editor = page.getByRole('form', { name: t('skills.projectEdit') });
  await editor.getByLabel(t('skills.projectTitle')).fill(words.projectTitle);
  await editor.getByRole('button', { name: t('skills.projectSave') }).click();
  await expect(page.getByRole('status')).toHaveText(t('skills.projectSaved'));
  await take(tour, 'projects', {
    focus: page.getByRole('complementary', { name: t('skills.projectPreview') }),
  });
  const assign = page.getByRole('form', { name: t('skills.projectAssignTitle') });
  await assign.getByLabel(t('skills.projectPoints')).fill('20');
  await assign.getByRole('button', { name: t('skills.projectAssign') }).click();
  await expect(page.getByTestId('project-status')).toHaveText(t('skills.projectStatus_assigned'));
}

/** A family card on day and night, checked and shared, on Lucía’s family’s phone. */
export async function familyCards(tour: Tour) {
  const { page, t, browser, locale } = tour;
  await page.goto(`${tour.importedClass}/skills`);
  await page
    .getByRole('region', { name: dayAndNight })
    .getByTestId('family-card-row')
    .getByRole('button', { name: t('skills.familyCardDraft') })
    .click();
  const form = page.getByRole('form', { name: t('skills.familyCardTitle') });
  const title = form.getByLabel(t('skills.familyCardFieldTitle'), { exact: true });
  await expect(title).not.toHaveValue('', worker);
  await title.fill(tour.words.familyCardTitle);
  await form.getByRole('button', { name: t('skills.familyCardSave') }).click();
  await expect(page.getByRole('status')).toHaveText(t('skills.familyCardSaved'));
  await form.getByRole('button', { name: t('skills.familyCardShare') }).click();
  await expect(page.getByTestId('family-card-status')).toHaveText(t('skills.familyCardShared'));

  await page.goto(`${tour.importedClass}/portal-links`);
  await page
    .getByRole('form', { name: `${t('portalLinks.showLink')}: Lucía Ortiz` })
    .getByRole('button')
    .click();
  const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
  const phone = await windowFor(browser, locale, 'phone');
  const family = await phone.newPage();
  await family.goto(url);
  const card = family.getByTestId('family-card');
  await expect(card).toHaveCount(1);
  await reveal(family.locator('#family-learning-heading'));
  await take(tour, 'familyCards', { page: family, focus: card });

  // What helps Lucía: her teacher shares two of her supports, and her family sees those two.
  await page.goto(tour.importedClass);
  await page.getByRole('link', { name: 'Ortiz', exact: true }).click();
  const share = page.getByRole('form', { name: t('familySupports.shareTitle') });
  for (const name of ['read_aloud', 'one_at_a_time'] as const) {
    await share.getByRole('checkbox', { name: t(`skills.support_${name}`), exact: true }).check();
  }
  await share.getByRole('button', { name: t('familySupports.shareSave') }).click();
  await expect(page.getByTestId('family-supports-status')).toHaveText(
    t('familySupports.statusShared', { count: 2 }),
  );
  await family.reload();
  const supports = family.getByTestId('family-support');
  await expect(supports).toHaveCount(2);
  await reveal(family.locator('#family-supports-heading'));
  await take(tour, 'familySupports', { page: family, focus: supports.first() });
  await phone.close();
}
