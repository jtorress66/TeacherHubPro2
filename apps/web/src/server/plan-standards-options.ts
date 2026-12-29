import {
  assistantSubjects,
  focusOnCodes,
  focusOnRequest,
  gradeLevels,
  isGradeLevel,
  prChoicesFor,
  prDomainOf,
  prStandardsFor,
  prSubjects,
  standardDomainOf,
  standardDomains,
  standardsFor,
  standardSubjects,
  stateListIds,
  stateLists,
  type Course,
  type DraftRequest,
  type GradeLevel,
  type AssistantSubject,
  type ListPlace,
  type PlanBodyInput,
  type PrChoice,
  type Presentation,
  type PrSubject,
  type StandardDomain,
  type StandardsBook,
  type StandardsFocus,
  type StandardsListId,
  type StandardSubject,
  type StateListId,
  type StateSubject,
} from '@thp/domain';

type OwnSubjects<T> = Readonly<Partial<Record<AssistantSubject, readonly T[]>>>;

type StateSubjects<T> = Readonly<
  Record<StateListId, Readonly<Partial<Record<StateSubject, readonly T[]>>>>
>;

/**
 * What the plan editor's code lists offer; the codes themselves load on demand. Under each
 * state's id: the grades, then the high school courses, each of its subjects has codes for.
 */
export interface StandardsOptions extends StateSubjects<string> {
  /** The grades and school levels each Puerto Rico subject has codes for. */
  readonly pr: Readonly<Record<PrSubject, readonly PrChoice[]>>;
  /** The grades each US Common Core subject has codes for. */
  readonly cc: Readonly<Record<StandardSubject, readonly GradeLevel[]>>;
  /** Each state's courses by name. */
  readonly courses: Readonly<Record<StateListId, Readonly<Record<string, string>>>>;
  /** The school's own list: its name, and the grades each of its subjects has codes for. */
  readonly ownName: string | null;
  readonly own: OwnSubjects<GradeLevel>;
  /** The plan categories each subject has codes in. */
  readonly domains: StateSubjects<StandardDomain> & {
    readonly own: OwnSubjects<StandardDomain>;
    readonly pr: Readonly<Record<PrSubject, readonly StandardDomain[]>>;
    readonly cc: Readonly<Record<StandardSubject, readonly StandardDomain[]>>;
  };
  /** Each class's grade, when it can be read. */
  readonly classGrades: Readonly<Record<string, PrChoice>>;
  /** The list the editor opens on: the plan's, or the school's. */
  readonly start: 'own' | 'pr' | 'cc' | StateListId;
  /** The subject and grade the plan is about, in each list that has codes for them. */
  readonly places: Readonly<Partial<Record<StateListId, ListPlace>>> & {
    readonly pr?: ListPlace;
    readonly cc?: ListPlace;
    readonly own?: ListPlace;
  };
  /** The grade the plan is for, when it says. */
  readonly grade: GradeLevel | null;
  /** The official description of each official code the plan holds. */
  readonly described: Readonly<Record<string, string>>;
}

/** "7", "7th", "Grado 7" or "Kínder" as a grade level. */
function gradeOf(text: string | null): GradeLevel | null {
  if (text === null) return null;
  if (/^(?:k|幼)/iu.test(text.trim())) return 'K';
  const number = /\d{1,2}/u.exec(text)?.[0] ?? '';
  return isGradeLevel(number) ? number : null;
}

/** The grades a US Common Core subject has its own codes for (not only the Math Practices). */
function ccGradesFor(subject: StandardSubject): GradeLevel[] {
  return gradeLevels.filter((grade) =>
    standardsFor(subject, grade).some((s) => !s.code.startsWith('CCSS.Math.Practice.')),
  );
}

const inOrder = (domains: ReadonlySet<StandardDomain>) =>
  standardDomains.filter((domain) => domains.has(domain));

const recordOf = <K extends string, V>(keys: readonly K[], value: (key: K) => V) =>
  Object.fromEntries(keys.map((key) => [key, value(key)])) as Record<K, V>;

const inStates = <T>(value: (id: StateListId) => T) => recordOf(stateListIds, value);

// The lists never change while the app runs.
const lists = {
  ...inStates((id) => recordOf(stateLists[id].subjects, stateLists[id].choicesFor)),
  courses: inStates((id) =>
    Object.fromEntries(stateLists[id].courses.map((course) => [course.id, course.name])),
  ),
  pr: recordOf(prSubjects, prChoicesFor),
  cc: recordOf(standardSubjects, ccGradesFor),
  domains: {
    ...inStates((id) => {
      const { subjects, choicesFor, codesAt } = stateLists[id];
      return recordOf(subjects, (subject) => {
        const codes = choicesFor(subject).flatMap((choice) => codesAt(subject, choice));
        return inOrder(new Set(codes.map(({ domain }) => domain ?? 'other')));
      });
    }),
    pr: recordOf(prSubjects, (subject) =>
      inOrder(
        new Set(prChoicesFor(subject).flatMap((c) => prStandardsFor(subject, c).map(prDomainOf))),
      ),
    ),
    cc: recordOf(standardSubjects, (subject) =>
      inOrder(
        new Set(
          gradeLevels.flatMap((grade) =>
            standardsFor(subject, grade).map((s) => standardDomainOf(s.code) ?? 'other'),
          ),
        ),
      ),
    ),
  },
};

/** What the school's own list covers. English is one subject, under its first name. */
function ownLists(book: StandardsBook) {
  const list = book.lists.own;
  const own: Partial<Record<AssistantSubject, GradeLevel[]>> = {};
  const domains: Partial<Record<AssistantSubject, StandardDomain[]>> = {};
  for (const subject of list === undefined ? [] : assistantSubjects) {
    if (subject === 'english_language') continue;
    const byGrade = gradeLevels.map((grade) => list?.codesFor(subject, grade) ?? []);
    const grades = gradeLevels.filter((_, index) => (byGrade[index] ?? []).length > 0);
    if (grades.length === 0) continue;
    own[subject] = grades;
    domains[subject] = inOrder(new Set(byGrade.flat().map((s) => s.domain ?? 'other')));
  }
  return { ownName: list?.name ?? null, own, domains };
}

/** What each code says, for the codes in the school's lists. */
export function describeCodes(
  codes: readonly string[],
  book: StandardsBook,
): Record<string, string> {
  const described: Record<string, string> = {};
  for (const code of codes) {
    const { description } = book.describe(code);
    if (description !== null) described[code] = description;
  }
  return described;
}

function codesIn(body: PlanBodyInput): string[] {
  const weeks = body.kind === 'weekly' ? body.weeks : [];
  return weeks.flatMap((week) => [
    ...(week.standards ?? []),
    ...Object.values(week.domainStandards ?? {}).flat(),
  ]);
}

/** What a plan is about, from its grade and codes; the class's grade settles a tie. */
function focusOfPlan(
  body: PlanBodyInput,
  classGrade: string | null,
  book: StandardsBook,
): StandardsFocus {
  const grade = body.kind === 'weekly' ? gradeOf(body.grade ?? null) : null;
  return { ...focusOnCodes(codesIn(body), grade ?? gradeOf(classGrade), book), grade };
}

const startOn = {
  own: 'own',
  puerto_rico: 'pr',
  common_core: 'cc',
  ...recordOf(stateListIds, (id) => id),
} as const;

/** The editor's lists, opened on what the teacher asked the AI for or on what the plan holds. */
export function standardsOptionsFor(input: {
  readonly classes: readonly { readonly id: string; readonly grade: string | null }[];
  readonly schoolList: StandardsListId;
  /** The standards the school works with, its own list included. */
  readonly book: StandardsBook;
  readonly body: PlanBodyInput;
  readonly classId?: string | null;
  readonly asked?:
    | (Pick<DraftRequest, 'standardsList' | 'standardsCourse' | 'grade'> & {
        readonly subject: AssistantSubject | null;
      })
    | undefined;
}): StandardsOptions {
  const cls = input.classes.find(({ id }) => id === input.classId);
  const focus =
    input.asked === undefined
      ? focusOfPlan(input.body, cls?.grade ?? null, input.book)
      : focusOnRequest(input.asked, input.book);
  const { puerto_rico: pr, common_core: cc, own: ownPlace, ...states } = focus.places;
  const { ownName, own, domains } = ownLists(input.book);
  const classGrades: Record<string, PrChoice> = {};
  for (const { id, grade } of input.classes) {
    const read = gradeOf(grade);
    if (read !== null) classGrades[id] = read;
  }
  const list = focus.list ?? input.schoolList;
  return {
    ...lists,
    ownName,
    own,
    domains: { ...lists.domains, own: domains },
    classGrades,
    start: startOn[ownName === null && list === 'own' ? 'common_core' : list],
    places: {
      ...states,
      ...(pr === undefined ? {} : { pr }),
      ...(cc === undefined ? {} : { cc }),
      ...(ownPlace === undefined ? {} : { own: ownPlace }),
    },
    grade: focus.grade,
    described: describeCodes(codesIn(input.body), input.book),
  };
}

/** The lists for a course lesson's standards, opened on the course's own list and grade. */
export function courseStandardsOptions(input: {
  readonly course: Pick<Course, 'subject' | 'grade' | 'standardsList' | 'standardsCourse'>;
  readonly standards: readonly string[];
  readonly book: StandardsBook;
}): StandardsOptions {
  const { subject, grade, standardsList, standardsCourse } = input.course;
  return standardsOptionsFor({
    classes: [],
    schoolList: standardsList,
    book: input.book,
    body: { kind: 'weekly', grade, weeks: [{ weekStart: '', standards: input.standards }] },
    asked: {
      standardsList,
      subject,
      grade,
      ...(standardsCourse === null ? {} : { standardsCourse }),
    },
  });
}

/** The lists for a presentation's standards, opened on its codes or on its subject and grade. */
export function presentationStandardsOptions(input: {
  readonly presentation: Pick<Presentation, 'subject' | 'grade' | 'standards'>;
  readonly classes: readonly { readonly id: string; readonly grade: string | null }[];
  readonly schoolList: StandardsListId;
  readonly book: StandardsBook;
}): StandardsOptions {
  const { subject, grade, standards } = input.presentation;
  return standardsOptionsFor({
    classes: input.classes,
    schoolList: input.schoolList,
    book: input.book,
    body: { kind: 'weekly', grade, weeks: [{ weekStart: '', standards }] },
    asked:
      standards.length > 0 || subject === null || grade === null
        ? undefined
        : { standardsList: input.schoolList, subject, grade },
  });
}
