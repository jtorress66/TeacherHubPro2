import {
  isGradeLevel,
  isLanguage,
  languages,
  planWeekdays,
  type Class,
  type ClassId,
  type EmailTemplate,
  type EmailTranslation,
  type GradeCategoryId,
  type GradeLevel,
  type ParentEmail,
  type PrepOptions,
  type PrepRequestInput,
  type PlanSubject,
} from '@thp/domain';
import { createTranslator, defaultLocale, isLocale, type Locale } from '@thp/i18n';
import { standardsField } from './standards-field.ts';

// Form shapes for the prep agent. Only the shape is read here: the domain checks the values.

const field = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

const all = (data: FormData, name: string): string[] =>
  data.getAll(name).filter((value): value is string => typeof value === 'string');

const pageLocale = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : defaultLocale;
};

const optionNames = ['presentations', 'worksheets', 'quiz', 'parentEmail'] as const;

/** The request without its email wording, which the action adds once it knows the class. */
export type PrepFormInput = Omit<PrepRequestInput, 'emailTemplate'>;

export function parsePrepForm(data: FormData): { locale: Locale; input: PrepFormInput } {
  const locale = pageLocale(data);
  const ticked = new Set(all(data, 'options'));
  const options = Object.fromEntries(
    optionNames.map((name) => [name, ticked.has(name)]),
  ) as unknown as PrepOptions;
  const category = field(data, 'quizCategoryId');
  const language = field(data, 'language');
  const days = field(data, 'days');
  return {
    locale,
    input: {
      classId: field(data, 'classId') as ClassId,
      prompt: field(data, 'prompt'),
      weekStart: field(data, 'weekStart'),
      subject: field(data, 'subject'),
      grade: field(data, 'grade'),
      days: days === '' ? Number.NaN : Number(days),
      options,
      quizCategoryId: category === '' ? null : (category as GradeCategoryId),
      language: isLanguage(language) ? language : locale,
      ...standardsField(data),
      followCurriculum: data.get('followCurriculum') === 'on',
    },
  };
}

/** The parent email's fixed wording, in the language the batch is written in. */
export function prepEmailTemplate(
  language: Locale,
  names: { readonly className: string; readonly teacherName: string },
): EmailTemplate {
  const t = createTranslator(language);
  return {
    subject: t('prep.emailSubject', { className: names.className }),
    greeting: t('prep.emailGreeting'),
    intro: t('prep.emailIntro', { className: names.className }),
    quizLine: t('prep.emailQuizLine'),
    signOff: t('prep.emailSignOff', { name: names.teacherName }),
    dayLabels: planWeekdays.map((day) => t(`planner.day_${day}`)),
  };
}

/** The email's translations on the form, named `translation.<language>.subject` and `.body`. */
function translationsOf(data: FormData): EmailTranslation[] {
  return languages.flatMap((language) => {
    const name = `translation.${language}`;
    return data.has(`${name}.subject`)
      ? [{ language, subject: field(data, `${name}.subject`), body: field(data, `${name}.body`) }]
      : [];
  });
}

/** The items the teacher kept, and the email and its translations when the form has them. */
export function parseEmailForm(data: FormData): {
  keep: string[];
  email?: ParentEmail;
  translations?: EmailTranslation[];
} {
  const keep = all(data, 'keep');
  if (!data.has('emailSubject')) return { keep };
  const email = { subject: field(data, 'emailSubject'), body: field(data, 'emailBody') };
  const translations = translationsOf(data);
  return translations.length === 0 ? { keep, email } : { keep, email, translations };
}

/** Words in a class's free-text subject that point to a subject a week can be planned for. */
const subjectWords: readonly [PlanSubject, RegExp][] = [
  ['religion', /relig|theolog|teolog|catech|catec|bibl|宗教/iu],
  ['health', /\bhealth|salud|santé|saúde|gesundheit|salute|健康/iu],
  ['spanish', /spanish|español|espanol|espagnol|espanhol|spanisch|spagnol/iu],
  ['math', /math|matem|álgebra|algebra|geometr/iu],
  ['science', /scien|cienc|biolog|chem|quím|physic|físic/iu],
  ['social_studies', /social|histor|geograph|geograf|civic|cívic/iu],
  ['ela', /\bela\b|english|reading|language arts|lectura|literat/iu],
];

/** The class's subject and grade as form choices, when they match one. */
export function classDefaults(cls: Pick<Class, 'subject' | 'grade'>): {
  subject: PlanSubject | null;
  grade: GradeLevel | null;
} {
  const subjectText = cls.subject ?? '';
  const subject = subjectWords.find(([, words]) => words.test(subjectText))?.[0] ?? null;
  const gradeText = (cls.grade ?? '').trim().replace(/(st|nd|rd|th|°|º)$/iu, '');
  return { subject, grade: isGradeLevel(gradeText) ? gradeText : null };
}
