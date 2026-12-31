import type { PublishedPostItem } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';

// What the homeschool page shows: a sample week for two children, the records a parent keeps, and
// the articles and printables written for families who teach at home.

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

/** Sofía starts first; Daniel starts while she works alone, so a parent helps one at a time. */
const plan = [
  { times: ['9:00', '10:30'], done: 3, total: 8 },
  { times: ['9:45', '11:15'], done: 7, total: 10 },
] as const;

export function homeWeek(locale: Locale) {
  const t = createTranslator(locale);
  const [sofia, daniel] = plan;
  const course = t('homeLearning.kindCourse');
  const path = { kind: t('homeLearning.kindPath'), tone: 'path' } as const;
  const game = { kind: t('homeLearning.kindGame'), tone: 'game' } as const;
  const second = (day: number, sofias: boolean) =>
    day % 2 === 0
      ? { ...path, title: t(sofias ? 'homeLearning.aPath' : 'homeLearning.bPath') }
      : { ...game, title: t(sofias ? 'homeLearning.aGame' : 'homeLearning.bGame') };
  const topics = [
    ['homeLearning.a1', 'homeLearning.b1'],
    ['homeLearning.a2', 'homeLearning.b2'],
    ['homeLearning.a3', 'homeLearning.b3'],
    ['homeLearning.a4', 'homeLearning.b4'],
    ['homeLearning.a5', 'homeLearning.b5'],
  ] as const;
  const childOf = (name: string, courseTitle: string, { done, total }: (typeof plan)[number]) => ({
    name,
    course: courseTitle,
    percent: Math.round((done / total) * 100),
    progress: t('homeLearning.finished', { done, total }),
  });
  return {
    daysLabel: t('homeLearning.daysLabel'),
    children: [
      childOf(t('homeLearning.child1'), t('homeLearning.course1'), sofia),
      childOf(t('homeLearning.child2'), t('homeLearning.course2'), daniel),
    ],
    days: weekdays.map((id, index) => {
      const [first, other] = topics[index] ?? topics[0];
      return {
        id,
        label: t(`weekdays.${id}`),
        children: [
          {
            lessons: [
              { time: sofia.times[0], kind: course, tone: 'course' as const, title: t(first) },
              { time: sofia.times[1], ...second(index, true) },
            ],
          },
          {
            lessons: [
              { time: daniel.times[0], kind: course, tone: 'course' as const, title: t(other) },
              { time: daniel.times[1], ...second(index + 1, false) },
            ],
          },
        ],
      };
    }),
    tip: t('homeLearning.weekTip'),
    note: t('homeLearning.weekNote'),
  };
}

export type HomeWeekText = ReturnType<typeof homeWeek>;

/** The records a parent keeps, each with a real screen (e2e/tour/home-records.spec.ts). */
export const homeRecords = [
  {
    id: 'attendance',
    title: 'homeLearning.attendanceTitle',
    text: 'homeLearning.attendanceText',
    alt: 'homeLearning.attendanceAlt',
  },
  {
    id: 'grades',
    title: 'homeLearning.gradesTitle',
    text: 'homeLearning.gradesText',
    alt: 'homeLearning.gradesAlt',
  },
  {
    id: 'report',
    title: 'homeLearning.reportTitle',
    text: 'homeLearning.reportText',
    alt: 'homeLearning.reportAlt',
  },
] as const;
export type HomeRecordId = (typeof homeRecords)[number]['id'];

export const recordImage = (locale: Locale, id: HomeRecordId): string =>
  `/home-records/${locale}/${id}.jpg`;

/** The posts for homeschool families, by their English addresses, in the order to show them. */
const reading: readonly string[] = [
  'homeschool-weekly-schedule-template-printable',
  'homeschool-daily-learning-log-printable',
  'homeschooling-several-ages-at-once-how-to-plan-lessons-for-every-child-without',
  'homeschool-learning-paths-let-each-child-move-at-their-own-pace',
  'homeschool-record-keeping-what-to-track-all-year-and-how-to-keep-it-simple',
  'how-to-make-a-homeschool-report-card-for-each-child-without-a-spreadsheet',
];

/** Of the published posts, the ones for homeschool families. One taken down is left out. */
export const homeReading = (items: readonly PublishedPostItem[]): PublishedPostItem[] =>
  reading.flatMap((slug) =>
    items.filter(({ post }) =>
      post.translations.some((version) => version.locale === 'en' && version.slug === slug),
    ),
  );
