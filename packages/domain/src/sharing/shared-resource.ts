import { assistantSubjects, type AssistantSubject } from '../assistant/content-request.ts';
import type { GameContent } from '../games/content.ts';
import { standardsOf } from '../games/content-standards.ts';
import type { Game, GameModeChoice } from '../games/game.ts';
import type { Project, ProjectContent } from '../learning/project.ts';
import type { LessonPlan, PlanBody } from '../lesson-plans/lesson-plan.ts';
import { planStandardCodes } from '../lesson-plans/plan-standards.ts';
import type { Rubric, RubricCriterion, RubricLevel } from '../rubrics/rubric.ts';
import type { SchoolId, SharedResourceId, UserId } from '../shared/ids.ts';
import { isLanguage, type Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';
import { isGradeLevel, type GradeLevel } from '../standards/common-core.ts';

/**
 * TeacherHubPro 2.0 shared library: what a teacher shares with colleagues. A share is a frozen
 * copy of the teacher's own work, with no class, students, grades or dates of their own.
 */
export const sharedKinds = ['plan', 'game', 'rubric', 'project'] as const;
export type SharedKind = (typeof sharedKinds)[number];

/** Colleagues in the teacher's school (right away), or teachers everywhere (after a review). */
export const shareAudiences = ['school', 'network'] as const;
export type ShareAudience = (typeof shareAudiences)[number];

/**
 * shared: its audience sees it; pending: waiting for the owner's review; declined: the review
 * said no, with a reason; hidden: the owner took it down after a report.
 */
export const sharedStatuses = ['shared', 'pending', 'declined', 'hidden'] as const;
export type SharedStatus = (typeof sharedStatuses)[number];

export const sharedOrders = ['newest', 'copies'] as const;
export type SharedOrder = (typeof sharedOrders)[number];

export const sharingLimits = { title: 120, summary: 500, note: 500, standards: 20 } as const;

export const isSharedKind = (value: unknown): value is SharedKind =>
  typeof value === 'string' && (sharedKinds as readonly string[]).includes(value);

/** The work itself, as it was when the teacher shared it. */
export type SharedContent =
  | { readonly kind: 'plan'; readonly title: string | null; readonly body: PlanBody }
  | { readonly kind: 'game'; readonly mode: GameModeChoice; readonly content: GameContent }
  | {
      readonly kind: 'rubric';
      readonly levels: readonly RubricLevel[];
      readonly criteria: readonly RubricCriterion[];
    }
  | {
      readonly kind: 'project';
      readonly content: ProjectContent;
      readonly standards: readonly string[];
      readonly angle: string | null;
    };

export type SharedContentOf<K extends SharedKind> = Extract<SharedContent, { kind: K }>;

export interface SharedResource {
  readonly id: SharedResourceId;
  readonly schoolId: SchoolId;
  readonly teacherId: UserId;
  /** The teacher's name when they shared it; other schools see only a short form. */
  readonly authorName: string;
  /** The plan, game, rubric or project it was shared from: one share each. */
  readonly sourceId: string;
  readonly title: string;
  readonly summary: string | null;
  readonly subject: AssistantSubject | null;
  readonly grade: GradeLevel | null;
  readonly language: Language;
  readonly standards: readonly string[];
  readonly audience: ShareAudience;
  readonly status: SharedStatus;
  /** Why the owner declined or hid it; the teacher sees it. */
  readonly reviewNote: string | null;
  readonly content: SharedContent;
  /** How many times teachers made a copy. */
  readonly copies: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly reviewedAt: Date | null;
}

/** What the teacher fills in when sharing. */
export interface ShareDetailsInput {
  readonly title: string;
  readonly summary?: string | null;
  readonly subject?: string | null;
  readonly grade?: string | null;
  readonly language: string;
  readonly audience: string;
  /** "This has no student information, and it's mine to share." */
  readonly confirmed: boolean;
}

export type ShareDetails = Pick<
  SharedResource,
  'title' | 'summary' | 'subject' | 'grade' | 'language' | 'audience'
>;

type Checked<T> = Result<T, ValidationError>;

export function checkShareDetails(input: ShareDetailsInput): Checked<ShareDetails> {
  const title = requiredText('title', input.title, sharingLimits.title);
  if (!title.ok) return title;
  const summary = optionalText('summary', input.summary, sharingLimits.summary);
  if (!summary.ok) return summary;
  const subject = input.subject?.trim() ?? '';
  if (subject !== '' && !(assistantSubjects as readonly string[]).includes(subject)) {
    return invalid('subject', 'not_allowed');
  }
  const grade = input.grade?.trim() ?? '';
  if (grade !== '' && !isGradeLevel(grade)) return invalid('grade', 'not_allowed');
  if (!isLanguage(input.language)) return invalid('language', 'not_allowed');
  if (!(shareAudiences as readonly string[]).includes(input.audience)) {
    return invalid('audience', 'not_allowed');
  }
  if (!input.confirmed) return invalid('confirmed', 'required');
  return ok({
    title: title.value,
    summary: summary.value,
    subject: subject === '' ? null : (subject as AssistantSubject),
    grade: grade === '' ? null : grade,
    language: input.language,
    audience: input.audience as ShareAudience,
  });
}

/** A school share is seen right away; one for every teacher waits for the owner's review. */
const statusFor = (audience: ShareAudience): SharedStatus =>
  audience === 'network' ? 'pending' : 'shared';

const standardsByKind: { readonly [K in SharedKind]: (content: SharedContentOf<K>) => string[] } = {
  plan: (content) => planStandardCodes(content.body),
  game: (content) => standardsOf(content.content),
  rubric: () => [],
  project: (content) => [...content.standards],
};

/** The standards the work covers, as filters find it by. */
export function sharedStandards(content: SharedContent): string[] {
  const codes = standardsByKind[content.kind] as (content: SharedContent) => string[];
  return codes(content).slice(0, sharingLimits.standards);
}

export interface ShareFacts {
  readonly id: SharedResourceId;
  readonly schoolId: SchoolId;
  readonly teacherId: UserId;
  readonly authorName: string;
  readonly sourceId: string;
}

export const newSharedResource = (
  facts: ShareFacts,
  details: ShareDetails,
  content: SharedContent,
  now: Date,
): SharedResource => ({
  ...facts,
  ...details,
  standards: sharedStandards(content),
  status: statusFor(details.audience),
  reviewNote: null,
  content,
  copies: 0,
  createdAt: now,
  updatedAt: now,
  reviewedAt: null,
});

/**
 * The teacher shares the work again with today's content and details. A share for every teacher
 * goes back for review; one the owner hid stays hidden.
 */
export function reshare(
  resource: SharedResource,
  update: {
    readonly details: ShareDetails;
    readonly content: SharedContent;
    readonly authorName: string;
  },
  now: Date,
): Checked<SharedResource> {
  if (resource.status === 'hidden') return invalid('status', 'not_allowed');
  return ok({
    ...resource,
    ...update.details,
    authorName: update.authorName,
    content: update.content,
    standards: sharedStandards(update.content),
    status: statusFor(update.details.audience),
    reviewNote: null,
    updatedAt: now,
    reviewedAt: null,
  });
}

export const reviewDecisions = ['approve', 'decline'] as const;
export type ReviewDecision = (typeof reviewDecisions)[number];

/** The owner approves a share waiting for review, or declines it with a reason. */
export function reviewShared(
  resource: SharedResource,
  decision: ReviewDecision,
  note: string | null,
  now: Date,
): Checked<SharedResource> {
  if (resource.status !== 'pending') return invalid('status', 'not_allowed');
  if (decision === 'approve') {
    return ok({ ...resource, status: 'shared', reviewNote: null, reviewedAt: now });
  }
  const reason = requiredText('note', note ?? undefined, sharingLimits.note);
  if (!reason.ok) return reason;
  return ok({ ...resource, status: 'declined', reviewNote: reason.value, reviewedAt: now });
}

/** The owner takes a share down (after a report, say), with an optional reason. */
export function hideShared(
  resource: SharedResource,
  note: string | null,
  now: Date,
): Checked<SharedResource> {
  if (resource.status === 'hidden') return invalid('status', 'not_allowed');
  const reason = optionalText('note', note, sharingLimits.note);
  if (!reason.ok) return reason;
  return ok({ ...resource, status: 'hidden', reviewNote: reason.value, reviewedAt: now });
}

/** The owner shows a hidden share again. */
export function restoreShared(resource: SharedResource, now: Date): Checked<SharedResource> {
  if (resource.status !== 'hidden') return invalid('status', 'not_allowed');
  return ok({ ...resource, status: 'shared', reviewNote: null, reviewedAt: now });
}

/** Whether a teacher in this school may open it: shared with their school, or with everyone. */
export const isVisibleTo = (resource: SharedResource, schoolId: SchoolId): boolean =>
  resource.status === 'shared' &&
  (resource.audience === 'network' || resource.schoolId === schoolId);

/** "Ana María Rivera" → "Ana R.": how teachers in other schools see the author. */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  const first = words[0] ?? '';
  const last = words.length > 1 ? words.at(-1) : undefined;
  return last === undefined ? first : `${first} ${last.charAt(0).toLocaleUpperCase()}.`;
}

/** Colleagues see the author's full name; teachers in other schools see the short form. */
export const authorLabel = (resource: SharedResource, viewerSchoolId: SchoolId): string =>
  resource.schoolId === viewerSchoolId ? resource.authorName : shortName(resource.authorName);

export interface SharedFilter {
  readonly kind?: SharedKind;
  readonly subject?: AssistantSubject;
  readonly grade?: GradeLevel;
  readonly language?: Language;
  /** Part of a standard's code, such as "6.EE". */
  readonly standard?: string;
  /** Words in the title or summary. */
  readonly text?: string;
}

/** Text folded for search: no accents, lower case ("Matemáticas" finds "matematicas"). */
export const foldForSearch = (value: string): string =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

/** What the words filter searches: the title and summary, folded. */
export const searchTextOf = (resource: Pick<SharedResource, 'title' | 'summary'>): string =>
  foldForSearch(`${resource.title} ${resource.summary ?? ''}`);

/** Whether a share matches the filters (the in-memory version of the library's search). */
export function matchesFilter(resource: SharedResource, filter: SharedFilter): boolean {
  if (filter.kind !== undefined && resource.content.kind !== filter.kind) return false;
  if (filter.subject !== undefined && resource.subject !== filter.subject) return false;
  if (filter.grade !== undefined && resource.grade !== filter.grade) return false;
  if (filter.language !== undefined && resource.language !== filter.language) return false;
  const standard = filter.standard?.trim().toLocaleLowerCase() ?? '';
  if (standard !== '' && !resource.standards.some((c) => c.toLocaleLowerCase().includes(standard)))
    return false;
  const text = foldForSearch(filter.text?.trim() ?? '');
  return text === '' || searchTextOf(resource).includes(text);
}

/** Newest first, or most copied first (then newest). */
export function bySharedOrder(order: SharedOrder) {
  return (a: SharedResource, b: SharedResource): number =>
    (order === 'copies' ? b.copies - a.copies : 0) || b.createdAt.getTime() - a.createdAt.getTime();
}

/** A game's items without their pictures: photos are never shared (they may show students). */
function withoutPictures(content: GameContent): GameContent {
  const items = (content.items as readonly unknown[]).map((item) => {
    if (typeof item !== 'object' || item === null || !('picture' in item)) return item;
    return Object.fromEntries(Object.entries(item).filter(([key]) => key !== 'picture'));
  });
  return { kind: content.kind, items } as GameContent;
}

/** Whether any of the game's items has a picture (the share leaves them out). */
export const hasPictures = (content: GameContent): boolean =>
  (content.items as readonly unknown[]).some(
    (item) => typeof item === 'object' && item !== null && 'picture' in item,
  );

/** A plan's content without the teacher's name written on it (the author is credited apart). */
export const planShare = (plan: LessonPlan): SharedContentOf<'plan'> => ({
  kind: 'plan',
  title: plan.title,
  body: plan.body.kind === 'weekly' ? { ...plan.body, teacherName: null } : plan.body,
});

export const gameShare = (game: Game): SharedContentOf<'game'> => ({
  kind: 'game',
  mode: game.mode,
  content: withoutPictures(game.content),
});

export const rubricShare = (rubric: Rubric): SharedContentOf<'rubric'> => ({
  kind: 'rubric',
  levels: rubric.levels,
  criteria: rubric.criteria,
});

export const projectShare = (project: Project): SharedContentOf<'project'> => ({
  kind: 'project',
  content: {
    title: project.title,
    scenario: project.scenario,
    days: project.days,
    materials: project.materials,
    deliverables: project.deliverables,
    criteria: project.criteria,
  },
  standards: project.standards,
  angle: project.angle,
});
