import { createTranslator, type Locale } from '@thp/i18n';

// The words of the morning demonstration, ready for the browser. Labels a teacher sees in the app
// come from the app's own catalogs; the numbers fit the made-up story.

export type MorningStepId = 'today' | 'grade' | 'help' | 'student' | 'ahead' | 'bell';

const steps = [
  { id: 'today', time: '7:30', n: '1' },
  { id: 'grade', time: '7:35', n: '2' },
  { id: 'help', time: '7:40', n: '3' },
  { id: 'student', time: '7:45', n: '4' },
  { id: 'ahead', time: '7:50', n: '5' },
  { id: 'bell', time: '8:00', n: '6' },
] as const satisfies readonly { id: MorningStepId; time: string; n: string }[];

export function morningText(locale: Locale) {
  const t = createTranslator(locale);
  const students = (count: number) => t('commandCenter.students', { count });
  const period = (number: number) => t('commandCenter.period', { period: number });
  const titled = steps.map(({ id, time, n }) => ({
    id,
    time,
    title: t(`morning.s${n}Title`),
    text: t(`morning.s${n}Text`),
  }));
  return {
    steps: titled,
    next: titled.slice(1).map(({ title }) => t('morning.next', { step: title })),
    stepsLabel: t('morning.stepsLabel'),
    welcome: t('dashboard.welcome', { name: 'María Rivera' }),
    statClasses: t('commandCenter.stat_classesToday'),
    statAttendance: t('commandCenter.stat_attendance'),
    statToGrade: t('commandCenter.stat_toGrade'),
    today: t('commandCenter.today'),
    classes: [
      { name: t('morning.class1'), detail: `${period(1)} · 8:00 · ${students(22)}` },
      { name: t('morning.class2'), detail: `${period(2)} · 9:00 · ${students(22)}` },
      { name: t('morning.class3'), detail: `${period(3)} · 10:15 · ${students(24)}` },
    ],
    takeAttendance: t('commandCenter.takeAttendance'),
    attendanceNotTaken: t('commandCenter.attendance_not_taken'),
    attendanceDone: t('commandCenter.attendance_done'),
    toGrade: t('commandCenter.toGrade'),
    work: [
      {
        title: t('morning.work1'),
        className: t('morning.class1'),
        detail: t('commandCenter.waiting', { count: 7 }),
        overdue: false,
      },
      {
        title: t('morning.work2'),
        className: t('morning.class2'),
        detail: t('commandCenter.ungraded', { count: 5 }),
        overdue: true,
      },
    ],
    overdue: t('commandCenter.overdue'),
    atRisk: t('commandCenter.atRisk'),
    students: [
      {
        name: 'Mateo R.',
        className: t('morning.class1'),
        why: `${t('risk.low', { value: 66 })} · ${t('risk.missing', { value: 3 })}`,
      },
      {
        name: 'Lucía O.',
        className: t('morning.class3'),
        why: t('risk.absences', { value: 4 }),
      },
    ],
    open: t('commandCenter.open'),
    average: t('student360.average'),
    attendanceRate: t('student360.attendanceRate'),
    missing: t('student360.missing'),
    notes: t('student360.notes'),
    note: t('morning.note'),
    upcoming: t('commandCenter.upcoming'),
    lessons: [
      { day: t('weekdays.Thu'), title: t('morning.lesson1'), className: t('morning.class1') },
      { day: t('weekdays.Thu'), title: t('morning.lesson2'), className: t('morning.class2') },
      { day: t('weekdays.Fri'), title: t('morning.lesson3'), className: t('morning.class1') },
    ],
    prepReady: t('commandCenter.prepReady', { count: 1 }),
    review: t('commandCenter.prepReadyOpen'),
    done: t('morning.done'),
    again: t('morning.again'),
    trial: t('marketing.nav.startTrial'),
    signupHref: `/${locale}/signup`,
    sample: t('morning.sample'),
  };
}

export type MorningText = ReturnType<typeof morningText>;
