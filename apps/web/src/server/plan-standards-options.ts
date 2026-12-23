import {
  focusOnCodes,
  gradeLevels,
  prChoicesFor,
  prSubjects,
  standardsFor,
  standardSubjects,
  type GradeLevel,
  type ListPlace,
  type PlanBodyInput,
  type PrChoice,
  type PrSubject,
  type StandardsFocus,
  type StandardsListId,
  type StandardSubject,
} from '@thp/domain';

/** What the plan editor's code lists offer; the codes themselves load on demand. */
export interface StandardsOptions {
  /** The grades and school levels each Puerto Rico subject has codes for. */
  readonly pr: Readonly<Record<PrSubject, readonly PrChoice[]>>;
  /** The grades each US Common Core subject has codes for. */
  readonly cc: Readonly<Record<StandardSubject, readonly GradeLevel[]>>;
  /** The grade a class's plans start the code list on, when the class's grade can be read. */
  readonly classGrades: Readonly<Record<string, PrChoice>>;
  /** The list the "Choose codes" buttons start on; Common Core has its own picker, so none. */
  readonly start: 'none' | 'pr';
  /** The subject and grade the plan is about, in each list that has codes for them. */
  readonly places: { readonly pr?: ListPlace; readonly cc?: ListPlace };
  /** The grade the teacher asked the AI for. */
  readonly grade: GradeLevel | null;
}

/** "7", "7th", "Grado 7" or "Kínder" as a grade level. */
function gradeOf(text: string | null): PrChoice | null {
  if (text === null) return null;
  if (/^k/iu.test(text.trim())) return 'K';
  const number = /\d{1,2}/u.exec(text)?.[0];
  return (gradeLevels as readonly string[]).includes(number ?? '') ? (number as PrChoice) : null;
}

/** The grades a US Common Core subject has its own codes for (not only the Math Practices). */
function ccGradesFor(subject: StandardSubject): GradeLevel[] {
  return gradeLevels.filter((grade) =>
    standardsFor(subject, grade).some((s) => !s.code.startsWith('CCSS.Math.Practice.')),
  );
}

/** What a plan is about, from the official codes it holds; the class's grade settles a tie. */
export function focusOfPlan(
  body: PlanBodyInput,
  cls: { readonly grade: string | null } | undefined,
): StandardsFocus {
  const weeks = body.kind === 'weekly' ? body.weeks : [];
  const codes = weeks.flatMap((week) => [
    ...(week.standards ?? []),
    ...Object.values(week.domainStandards ?? {}).flat(),
  ]);
  return focusOnCodes(codes, gradeOf(cls?.grade ?? null));
}

export function standardsOptionsFor(
  classes: readonly { readonly id: string; readonly grade: string | null }[],
  schoolList: StandardsListId,
  focus: StandardsFocus,
): StandardsOptions {
  const pr = Object.fromEntries(
    prSubjects.map((subject) => [subject, prChoicesFor(subject)]),
  ) as Record<PrSubject, readonly PrChoice[]>;
  const cc = {} as Record<StandardSubject, readonly GradeLevel[]>;
  for (const subject of standardSubjects) cc[subject] = ccGradesFor(subject);
  const classGrades: Record<string, PrChoice> = {};
  for (const cls of classes) {
    const grade = gradeOf(cls.grade);
    if (grade !== null) classGrades[cls.id] = grade;
  }
  const { puerto_rico: prPlace, common_core: ccPlace } = focus.places;
  return {
    pr,
    cc,
    classGrades,
    start: (focus.list ?? schoolList) === 'puerto_rico' ? 'pr' : 'none',
    places: {
      ...(prPlace === undefined ? {} : { pr: prPlace }),
      ...(ccPlace === undefined ? {} : { cc: ccPlace }),
    },
    grade: focus.grade,
  };
}
