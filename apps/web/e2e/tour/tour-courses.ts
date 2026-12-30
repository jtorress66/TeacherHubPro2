import { expect, type Locator } from '@playwright/test';
import { issuedLink } from '../helpers.ts';
import { windowFor } from './tour-kit.ts';
import { reveal, take, worker, type Tour } from './tour-state.ts';

// The Courses chapter: AI suggests a course and writes its first lesson with an illustration,
// and a student of the sample class reads it on a phone.

/** The illustration has arrived and is drawn, not only its place on the page. */
const isDrawn = (picture: Locator) =>
  expect
    .poll(
      () => picture.evaluate((img: HTMLImageElement) => (img.complete ? img.naturalWidth : 0)),
      worker,
    )
    .toBeGreaterThan(0);

/** The sample class's Leo K. opens his work from a private link; one is made when none was. */
async function leoLink(tour: Tour): Promise<string> {
  const { page, t } = tour;
  const name = `${t('sample.student3')} K.`;
  const known = tour.links.get(name);
  if (known !== undefined) return known;
  await page.goto(`${tour.sampleClass}/student-links`);
  await page.getByRole('button', { name: t('studentLinks.issue') }).click();
  const issued = page.getByRole('region', { name: t('studentLinks.issuedTitle') });
  return (await issuedLink(issued, name).getAttribute('href')) ?? '';
}

export async function courses(tour: Tour) {
  const { page, t, browser, locale, words } = tour;
  await page.goto(`/${locale}/app/courses/new`);
  const start = page.getByRole('form', { name: t('courses.create') });
  await start.getByLabel(t('courses.name')).fill(words.courseTitle);
  await start.getByLabel(t('assistant.subject')).selectOption('math');
  await start.getByLabel(t('assistant.grade')).selectOption('3');
  await start.getByLabel(t('courses.units')).fill('2');
  await start.getByRole('button', { name: t('courses.suggest') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(words.courseTitle, worker);
  const course = new URL(page.url()).pathname;
  const lessons = page.getByTestId('course-lesson');
  await expect(lessons.first()).toBeVisible();
  const firstLesson = lessons.first().getByRole('link').first();
  const lessonTitle = (await firstLesson.textContent())?.trim() ?? '';
  await reveal(page.getByRole('heading', { name: t('courses.outline'), exact: true }));
  // The whole first unit, so a film's camera cuts none of its words.
  const unit = page.locator('main .card').filter({ has: lessons }).first();
  await take(tour, 'courseOutline', { focus: unit });

  await lessons
    .first()
    .getByRole('button', { name: t('courses.write') })
    .click();
  const editor = page.getByRole('form', { name: t('courses.editor'), exact: true });
  await expect(editor).toBeVisible(worker);
  const made = editor.locator('.course-part').filter({ has: page.locator('.course-picture img') });
  await expect(made.first()).toBeVisible(worker);
  await isDrawn(made.first().locator('.course-picture img'));
  await reveal(made);
  await take(tour, 'courseLesson', { focus: made.first() });
  await editor.getByRole('button', { name: t('courses.saveReady') }).click();
  await expect(editor.getByText(t('courses.readyNow'))).toBeVisible();

  await page.goto(course);
  const share = page.getByRole('form', { name: t('courses.share') });
  await share.getByText(t('sample.className')).click();
  await share.getByRole('button', { name: t('courses.shareSave') }).click();
  await expect(share.getByRole('status')).toHaveText(t('courses.shareSaved', { count: 1 }));

  const link = await leoLink(tour);
  const phone = await windowFor(browser, locale, 'phone');
  const student = await phone.newPage();
  await student.goto(link);
  await student
    .getByRole('region', { name: t('courses.student.yours') })
    .getByRole('link', { name: words.courseTitle })
    .click();
  await student.getByRole('link', { name: lessonTitle, exact: true }).click();
  const picture = student.locator('.course-picture img').first();
  await picture.scrollIntoViewIfNeeded();
  await isDrawn(picture);
  await picture.evaluate((img) => {
    img.scrollIntoView({ block: 'center' });
  });
  await take(tour, 'courseStudent', { page: student, focus: picture });
  await phone.close();
}
