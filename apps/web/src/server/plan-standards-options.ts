import {
  describeStandard,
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
  type DraftRequest,
  type GradeLevel,
  type ListPlace,
  type PlanBodyInput,
  type PrChoice,
  type PrSubject,
  type StandardDomain,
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
  /** The plan categories each subject has codes in. */
  readonly domains: {
    readonly pr: Readonly<Record<PrSubject, readonly StandardDomain[]>>;
    readonly cc: Readonly<Record<StandardSubject, readonly StandardDomain[]>>;
  };
  /** Each class's grade, when it can be read. */
  readonly classGrades: Readonly<Record<string, PrChoice>>;
  /** The list the editor opens on: the plan's, or the school's. */
  readonly start: 'pr' | 'cc';
  /** The subject and grade the plan is about, in each list that has codes for them. */
  readonly places: { readonly pr?: ListPlace; readonly cc?: ListPlace };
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

// The lists never change while the app runs.
const lists: Pick<StandardsOptions, 'pr' | 'cc' | 'domains'> = {
  pr: recordOf(prSubjects, prChoicesFor),
  cc: recordOf(standardSubjects, ccGradesFor),
  domains: {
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

/** The official description of each code that has one. */
export function describeCodes(codes: readonly string[]): Record<string, string> {
  const described: Record<string, string> = {};
  for (const code of codes) {
    const { description } = describeStandard(code);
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
function focusOfPlan(body: PlanBodyInput, classGrade: string | null): StandardsFocus {
  const grade = body.kind === 'weekly' ? gradeOf(body.grade ?? null) : null;
  return { ...focusOnCodes(codesIn(body), grade ?? gradeOf(classGrade)), grade };
}

/** The editor's lists, opened on what the teacher asked the AI for or on what the plan holds. */
export function standardsOptionsFor(input: {
  readonly classes: readonly { readonly id: string; readonly grade: string | null }[];
  readonly schoolList: StandardsListId;
  readonly body: PlanBodyInput;
  readonly classId?: string | null;
  readonly asked?: Pick<DraftRequest, 'standardsList' | 'subject' | 'grade'> | undefined;
}): StandardsOptions {
  const cls = input.classes.find(({ id }) => id === input.classId);
  const focus =
    input.asked === undefined
      ? focusOfPlan(input.body, cls?.grade ?? null)
      : focusOnRequest(input.asked);
  const { puerto_rico: pr, common_core: cc } = focus.places;
  const classGrades: Record<string, PrChoice> = {};
  for (const { id, grade } of input.classes) {
    const read = gradeOf(grade);
    if (read !== null) classGrades[id] = read;
  }
  return {
    ...lists,
    classGrades,
    start: (focus.list ?? input.schoolList) === 'puerto_rico' ? 'pr' : 'cc',
    places: { ...(pr === undefined ? {} : { pr }), ...(cc === undefined ? {} : { cc }) },
    grade: focus.grade,
    described: describeCodes(codesIn(input.body)),
  };
}
