import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { extractText, getDocumentProxy } from 'unpdf';
import { openMore, signUp } from './helpers.ts';

// A plan as teachers print it: what comes out of the printer, read back from a real PDF.

/** What a grade 4 English teacher's chosen codes say, as the app writes them. */
const expectations = [
  'Use in-depth critical reading of a variety of relevant texts to describe ideas, events, cultural identities, genres, and literary elements by predicting, making inferences and conclusions.',
  'Comprehend and analyze information from a variety of listening activities to ask and answer questions on social, academic, college, and career topics.',
  'Listen to and interact with peers during social interactions; read-alouds (fiction and nonfiction texts); oral presentations; and class, group, and partner discussions.',
  'React to or answer the 5W and 1H questions in formal and informal discussions using a physical or verbal response.',
  'Ask and answer detailed questions that stimulate conversation. Refer to details from the text as the basis for opinions and conclusions. Use appropriate language structure according to purpose and setting (formal and informal).',
  'Listen attentively and express appropriate reasoning using personal experience and some textual evidence.',
  'Use verbal and nonverbal forms and simple sentences to demonstrate engagement and understanding in a socially appropriate manner.',
  'Listen and respond to a variety of narrative and informational texts during read-alouds.',
  'Contribute to class, group, and partner discussions by following rules, asking and answering questions, and adding relevant information.',
  'Respond orally to closed- and open-ended questions.',
  'Determine appropriate responses to provide details in shared language activities.',
  'Explain fictional and informational texts, conversations, read-alouds, presentations, and experiences using a growing number of general, academic, and content-specific words to create precision and differences in meaning.',
  'Negotiate with or persuade others in conversations using grade-appropriate vocabulary and open responses to provide counterarguments.',
  'Ask and answer questions to demonstrate understanding of a text, referring explicitly to the text as the basis for the answers.',
  'Read critically to make logical inferences and cite specific textual evidence to support conclusions drawn from the text.',
  'Determine main ideas or themes of a text and analyze their development. Summarize the key supporting details and ideas.',
  'Read and comprehend complex literary and informational texts independently and proficiently.',
  'Write routinely over short and extended periods of time for a variety of tasks, purposes, and audiences.',
  'Use knowledge of language and its conventions when writing, speaking, reading, or listening.',
  'Determine or clarify the meaning of unknown words and phrases by using context clues, analyzing meaningful word parts, and consulting reference materials.',
  'Use sentence-level context as a clue to the meaning of a word or phrase.',
  'Accurately use a variety of social, academic, and content-specific words and phrases sufficient for reading, writing, speaking, and listening at the college and career-readiness level.',
  'Demonstrate command of English grammar and usage conventions.',
  'Form and use the progressive verb tenses (e.g., I was walking. / I am walking. / I will be walking.).',
];

/** As many codes as that teacher chose, but in no official list: the app would add their texts. */
const codesOf = {
  listening_speaking:
    'X.LS.1, X.LS.1.1, X.LS.1.1a, X.LS.1.1b, X.LS.1.1c, X.LS.1.1d, X.LS.1.1f, X.LS.2.1, X.LS.3.1, X.LS.3.1c, X.LS.4.1, X.LS.5.1',
  reading: 'X.R.1.1d, X.R.1, X.R.2, X.R.4.1l, X.R.10',
  writing: 'X.W.8',
  language: 'X.LA.3.1, X.LA.4, X.LA.4.1a, X.LA.6, X.LA.1, X.LA.1.1c',
} as const;

/** The text without its spaces, so a sentence is found however it wraps on paper. */
const packed = (text: string) => text.replace(/\s+/gu, '');

/** What each printed sheet says. */
async function printedSheets(page: Page): Promise<string[]> {
  const pdf = await page.pdf({ preferCSSPageSize: true });
  const document = await getDocumentProxy(new Uint8Array(pdf));
  const { text } = await extractText(document, { mergePages: false });
  return text.map(packed);
}

/** How far above `heading` the line before it stands on the last sheet, in points. */
async function roomAbove(page: Page, heading: string): Promise<number> {
  const document = await getDocumentProxy(
    new Uint8Array(await page.pdf({ preferCSSPageSize: true })),
  );
  const { items } = await (await document.getPage(document.numPages)).getTextContent();
  const lines = items.flatMap((item) =>
    'str' in item && item.str.trim() !== ''
      ? [{ text: item.str, y: Number(item.transform[5]) }]
      : [],
  );
  const at = lines.find((line) => heading.startsWith(line.text.trim()))?.y ?? Number.NaN;
  return Math.min(...lines.filter((line) => line.y > at).map((line) => line.y)) - at;
}

/** Saves a two-week plan with these expectations each week and opens its print page. */
async function openPrintedPlan(page: Page, locale: Locale, lines: readonly string[]) {
  const t = createTranslator(locale);
  await signUp(page, locale);
  // A letterhead as schools have it: logo, address, phone and email.
  await page.goto(`/${locale}/app/settings`);
  const school = page.getByRole('region', { name: t('settings.school') });
  await school.getByLabel(t('settings.address')).fill('P.O. Box 100, Manatí, Puerto Rico 00674');
  await school.getByLabel(t('settings.phone')).fill('(787) 555-0100 / (787) 555-0101');
  await school.getByRole('button', { name: t('settings.save') }).click();
  await expect(school.getByRole('status')).toHaveText(t('settings.saved'));
  // A one-pixel picture: the page gives every logo the same height.
  await page.getByLabel(t('settings.logoFile')).setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    ),
  });
  await page.getByRole('button', { name: t('settings.uploadLogo') }).click();
  await expect(page.getByText(t('settings.logoSaved'))).toBeVisible();
  await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2027-01-11`);
  await page.getByLabel(t('planner.standardsList')).selectOption('none');
  await openMore(page);
  await page.getByLabel(t('planner.unit')).fill('Chapter six Speak and connect');
  await page.getByLabel(t('planner.story')).fill('The Beauty of Languages');
  await page.getByLabel(t('planner.addWeek2')).check();
  // The second week has its own folded part.
  await openMore(page);
  for (const week of [0, 1]) {
    await page
      .getByLabel(t('planner.objective'), { exact: true })
      .nth(week)
      .fill('How languages connect us to others');
    for (const [domain, codes] of Object.entries(codesOf)) {
      await page
        .getByLabel(t(`planner.domain_${domain as keyof typeof codesOf}`), { exact: true })
        .nth(week)
        .fill(codes);
    }
    await page
      .getByLabel(t('planner.expectations'), { exact: true })
      .nth(week)
      .fill(lines.join('\n'));
  }
  await page.getByRole('button', { name: t('planner.save') }).click();
  await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/);
  await page.getByRole('link', { name: t('planner.print') }).click();
  await expect(page.getByRole('region', { name: t('planPrint.teachersPlanning') })).toBeVisible();
}

const timesIn = (text: string, part: string): number => text.split(packed(part)).length - 1;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a two-week plan prints on three sheets, with nothing cut and none blank (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await openPrintedPlan(page, locale, expectations);
    // Browser extensions add empty elements like these around the page.
    await page.evaluate(() => {
      document.body.prepend(document.createElement('div'));
      document.body.append(document.createElement('div'));
    });
    const sheets = await printedSheets(page);
    expect(sheets).toHaveLength(3);
    expect(sheets[0]).toContain(packed(t('planPrint.objective')));
    expect(sheets[1]).toContain(packed(t('planPrint.week2')));
    const planning = sheets[2] ?? '';
    for (const line of expectations) expect(timesIn(planning, line), line).toBe(2);
    expect(planning).toContain(packed(t('planPrint.integration')));
    expect(planning).toContain(packed(t('planPrint.principalSignature')));
  });
}

test('a plan with more than a sheet can hold goes on to the next one, with nothing cut', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const t = createTranslator('en');
  const many = [1, 2, 3].flatMap((round) =>
    expectations.map((line, i) => `(${String(round)}.${String(i + 1)}) ${line}`),
  );
  await openPrintedPlan(page, 'en', many);
  const sheets = await printedSheets(page);
  expect(sheets.length).toBeGreaterThan(3);
  expect(sheets.filter((sheet) => sheet === '')).toEqual([]);
  // The two weeks sit side by side, so a sentence may be split between two sheets: each line's
  // number is enough to know it was printed.
  const planning = sheets.slice(2).join('');
  for (const line of many) {
    const number = line.slice(0, line.indexOf(')') + 1);
    expect(timesIn(planning, number), number).toBe(2);
  }
  expect(planning).toContain(packed(t('planPrint.principalSignature')));
  // The last lines end inside their frames, clear of the box below.
  expect(await roomAbove(page, t('planPrint.integration'))).toBeGreaterThan(25);
});
