import { describe, expect, it } from 'vitest';
import type { GameContent } from '../games/content.ts';
import { createGame, type Game } from '../games/game.ts';
import { defaultGameModes } from '../games/mode-registry.ts';
import { newProject } from '../learning/project.ts';
import { createLessonPlan, type LessonPlan } from '../lesson-plans/lesson-plan.ts';
import { createRubric, type Rubric } from '../rubrics/rubric.ts';
import type {
  ClassId,
  GameId,
  LessonPlanId,
  ProjectId,
  ResourceReportId,
  RubricId,
  SchoolId,
  SharedResourceId,
  UserId,
} from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import type { Result } from '../shared/result.ts';
import { newReport } from './resource-report.ts';
import { copyGame, copyPlan, copyProject, copyRubric } from './shared-copy.ts';
import {
  authorLabel,
  bySharedOrder,
  checkShareDetails,
  gameShare,
  hasPictures,
  hideShared,
  isVisibleTo,
  matchesFilter,
  newSharedResource,
  planShare,
  projectShare,
  reshare,
  restoreShared,
  reviewShared,
  rubricShare,
  shortName,
  type ShareDetails,
  type SharedContent,
  type SharedResource,
} from './shared-resource.ts';
import { personalInfoIn, textsOf } from './sharing-check.ts';

const unwrap = <T>(result: Result<T, unknown>): T => {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
};

const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const author = 'teacher-1' as UserId;
const now = new Date('2026-12-19T15:00:00Z');
const later = new Date('2026-12-20T15:00:00Z');

const plan: LessonPlan = unwrap(
  createLessonPlan({
    id: 'plan-1' as LessonPlanId,
    schoolId: schoolA,
    teacherId: author,
    title: 'Fractions week',
    body: {
      kind: 'weekly',
      weeks: [
        {
          weekStart: '2026-09-07',
          standards: ['CCSS.Math.Content.3.NF.A.1'],
          objective: 'Name fractions',
        },
      ],
    },
  }),
);

const pictureContent: GameContent = {
  kind: 'questions',
  items: [
    { prompt: 'Which is a half?', options: ['1/2', '1/3'], answer: 0, standards: ['3.NF.A.1'] },
    {
      prompt: 'Which shape is this?',
      options: ['Circle', 'Square'],
      answer: 0,
      picture: { id: 'pic-1', alt: 'A circle' },
    },
    { prompt: 'Which is a third?', options: ['1/3', '1/2'], answer: 0 },
    { prompt: 'Which is a quarter?', options: ['1/4', '1/2'], answer: 0 },
  ],
};

const game: Game = unwrap(
  createGame(
    {
      id: 'game-1' as GameId,
      schoolId: schoolA,
      teacherId: author,
      title: 'Halves',
      mode: 'quiz',
      content: pictureContent,
      createdAt: now,
    },
    defaultGameModes,
  ),
);

const rubric: Rubric = unwrap(
  createRubric({
    id: 'rubric-1' as RubricId,
    schoolId: schoolA,
    teacherId: author,
    title: 'Lab report',
    levels: [
      { label: 'Excellent', points: 4 },
      { label: 'Needs work', points: 1 },
    ],
    criteria: [{ name: 'Method', descriptors: ['Every step clear', 'Steps missing'] }],
    now,
  }),
);

const project = newProject(
  {
    id: 'project-1' as ProjectId,
    schoolId: schoolA,
    classId: 'class-1' as ClassId,
    ownerId: author,
    standards: ['3.NF.A.1', '3.NF.A.2'],
    angle: 'our town after the storm',
    language: 'en',
  },
  {
    title: 'Rebuild the corner store',
    scenario: 'Plan new shelves with fractions.',
    days: [['Measure'], ['Split'], ['Present']],
    materials: ['Ruler'],
    deliverables: ['Draw your plan.'],
    criteria: [
      { name: 'Fractions', descriptors: ['All exact', 'Mostly', 'Some errors', 'Many errors'] },
      { name: 'Explaining', descriptors: ['Clear', 'Mostly clear', 'Unclear', 'Missing'] },
    ],
  },
  now,
);

const details = (overrides: Partial<ShareDetails> = {}): ShareDetails => ({
  title: 'Fractions week',
  summary: 'Five days on naming fractions.',
  subject: 'math',
  grade: '3',
  language: 'en',
  audience: 'school',
  ...overrides,
});

const share = (
  overrides: Partial<ShareDetails> = {},
  content: SharedContent = planShare(plan),
): SharedResource =>
  newSharedResource(
    {
      id: 'share-1' as SharedResourceId,
      schoolId: schoolA,
      teacherId: author,
      authorName: 'Ana María Rivera',
      sourceId: 'plan-1',
    },
    details(overrides),
    content,
    now,
  );

describe('share details', () => {
  const input = {
    title: '  Fractions week ',
    summary: '',
    subject: 'math',
    grade: '3',
    language: 'es',
    audience: 'network',
    confirmed: true,
  };

  it('accepts a title, optional summary, subject and grade, a language and an audience', () => {
    expect(checkShareDetails(input)).toEqual({
      ok: true,
      value: {
        title: 'Fractions week',
        summary: null,
        subject: 'math',
        grade: '3',
        language: 'es',
        audience: 'network',
      },
    });
    expect(unwrap(checkShareDetails({ ...input, subject: '', grade: null })).subject).toBeNull();
  });

  it.each([
    [{ title: ' ' }, 'title', 'required'],
    [{ subject: 'astrology' }, 'subject', 'not_allowed'],
    [{ grade: '13' }, 'grade', 'not_allowed'],
    [{ language: 'xx' }, 'language', 'not_allowed'],
    [{ audience: 'world' }, 'audience', 'not_allowed'],
    [{ confirmed: false }, 'confirmed', 'required'],
  ])('refuses %o', (change, field, code) => {
    expect(checkShareDetails({ ...input, ...change })).toEqual({
      ok: false,
      error: { field, code },
    });
  });
});

describe('a new share', () => {
  it('is seen by the school right away', () => {
    const shared = share();
    expect(shared.status).toBe('shared');
    expect(shared.copies).toBe(0);
    expect(shared.reviewNote).toBeNull();
  });

  it('waits for the owner when it is for every teacher', () => {
    expect(share({ audience: 'network' }).status).toBe('pending');
  });

  it('lists the standards the work covers', () => {
    expect(share().standards).toEqual(['CCSS.Math.Content.3.NF.A.1']);
    expect(share({}, gameShare(game)).standards).toEqual(['3.NF.A.1']);
    expect(share({}, rubricShare(rubric)).standards).toEqual([]);
    expect(share({}, projectShare(project)).standards).toEqual(['3.NF.A.1', '3.NF.A.2']);
  });

  it('leaves out a game’s pictures, which may show students', () => {
    expect(hasPictures(game.content)).toBe(true);
    const shared = gameShare(game);
    expect(hasPictures(shared.content)).toBe(false);
    expect(shared.content.items).toHaveLength(4);
    expect(JSON.stringify(shared)).not.toContain('pic-1');
  });

  it('leaves out the teacher’s name written on a weekly plan', () => {
    const named = {
      ...plan,
      body: { ...plan.body, teacherName: 'Ana María Rivera' },
    } as LessonPlan;
    const shared = planShare(named);
    expect(shared.body.kind === 'weekly' && shared.body.teacherName).toBeNull();
    expect(shared.body.kind === 'weekly' && shared.body.weeks).toEqual(
      plan.body.kind === 'weekly' && plan.body.weeks,
    );
  });

  it('keeps a project’s work but not its class, teacher or status', () => {
    const shared = projectShare(project);
    expect(shared.content.title).toBe('Rebuild the corner store');
    expect(shared.angle).toBe('our town after the storm');
    expect(JSON.stringify(shared)).not.toContain('class-1');
  });
});

describe('sharing again', () => {
  it('takes the new content and details, and goes back for review when for every teacher', () => {
    const declined = unwrap(
      reviewShared(share({ audience: 'network' }), 'decline', 'Too short', now),
    );
    const again = unwrap(
      reshare(
        declined,
        {
          details: details({ audience: 'network', title: 'Fractions, two weeks' }),
          content: rubricShare(rubric),
          authorName: 'Ana Rivera',
        },
        later,
      ),
    );
    expect(again).toMatchObject({
      title: 'Fractions, two weeks',
      status: 'pending',
      reviewNote: null,
      reviewedAt: null,
      authorName: 'Ana Rivera',
      updatedAt: later,
      createdAt: now,
    });
    expect(again.content.kind).toBe('rubric');
  });

  it('is refused once the owner hid it', () => {
    const hidden = unwrap(hideShared(share(), 'Has a student photo', now));
    expect(
      reshare(hidden, { details: details(), content: planShare(plan), authorName: 'Ana' }, later),
    ).toEqual({ ok: false, error: { field: 'status', code: 'not_allowed' } });
  });
});

describe('the owner’s review', () => {
  const pending = share({ audience: 'network' });

  it('approves a share waiting for review', () => {
    expect(unwrap(reviewShared(pending, 'approve', null, later))).toMatchObject({
      status: 'shared',
      reviewedAt: later,
    });
  });

  it('declines with a reason the teacher sees', () => {
    expect(unwrap(reviewShared(pending, 'decline', ' Add the answers ', later))).toMatchObject({
      status: 'declined',
      reviewNote: 'Add the answers',
    });
    expect(reviewShared(pending, 'decline', ' ', later)).toEqual({
      ok: false,
      error: { field: 'note', code: 'required' },
    });
  });

  it('reviews only shares waiting for review', () => {
    expect(reviewShared(share(), 'approve', null, later)).toEqual({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
  });

  it('hides a share and shows it again', () => {
    const hidden = unwrap(hideShared(share(), null, later));
    expect(hidden).toMatchObject({ status: 'hidden', reviewNote: null });
    expect(hideShared(hidden, null, later).ok).toBe(false);
    expect(unwrap(restoreShared(hidden, later)).status).toBe('shared');
    expect(restoreShared(share(), later).ok).toBe(false);
  });
});

describe('who sees a share', () => {
  it('shows a school share to its own school only', () => {
    expect(isVisibleTo(share(), schoolA)).toBe(true);
    expect(isVisibleTo(share(), schoolB)).toBe(false);
  });

  it('shows an approved share for every teacher to every school', () => {
    const approved = unwrap(reviewShared(share({ audience: 'network' }), 'approve', null, now));
    expect(isVisibleTo(approved, schoolB)).toBe(true);
  });

  it('shows no one a share waiting, declined or hidden', () => {
    const pending = share({ audience: 'network' });
    const declined = unwrap(reviewShared(pending, 'decline', 'No', now));
    const hidden = unwrap(hideShared(share(), null, now));
    for (const resource of [pending, declined, hidden]) {
      expect(isVisibleTo(resource, schoolA)).toBe(false);
      expect(isVisibleTo(resource, schoolB)).toBe(false);
    }
  });

  it('names the author in full to colleagues, and by first name and initial elsewhere', () => {
    expect(authorLabel(share(), schoolA)).toBe('Ana María Rivera');
    expect(authorLabel(share(), schoolB)).toBe('Ana R.');
    expect(shortName('  Madonna ')).toBe('Madonna');
    expect(shortName('josé de la cruz')).toBe('josé C.');
  });
});

describe('finding shares', () => {
  const math = share();
  const spanishGame = {
    ...share(
      { title: 'Mitades', summary: null, subject: 'spanish', grade: '2', language: 'es' },
      gameShare(game),
    ),
    id: 'share-2' as SharedResourceId,
    copies: 4,
    createdAt: new Date('2026-12-01T00:00:00Z'),
  };

  it('filters by type, subject, grade, language, standard and words', () => {
    expect(matchesFilter(math, {})).toBe(true);
    expect(matchesFilter(math, { kind: 'plan', subject: 'math', grade: '3', language: 'en' })).toBe(
      true,
    );
    expect(matchesFilter(math, { kind: 'game' })).toBe(false);
    expect(matchesFilter(math, { subject: 'science' })).toBe(false);
    expect(matchesFilter(math, { grade: '4' })).toBe(false);
    expect(matchesFilter(math, { language: 'es' })).toBe(false);
    expect(matchesFilter(math, { standard: 'nf.a' })).toBe(true);
    expect(matchesFilter(math, { standard: '6.EE' })).toBe(false);
    expect(matchesFilter(math, { text: 'NAMING' })).toBe(true);
    expect(matchesFilter(spanishGame, { text: 'mitades' })).toBe(true);
    expect(matchesFilter(math, { text: 'decimals' })).toBe(false);
  });

  it('orders newest first, or most copied first', () => {
    expect([spanishGame, math].sort(bySharedOrder('newest')).map((r) => r.id)).toEqual([
      'share-1',
      'share-2',
    ]);
    expect([math, spanishGame].sort(bySharedOrder('copies')).map((r) => r.id)).toEqual([
      'share-2',
      'share-1',
    ]);
  });
});

describe('the student information check', () => {
  const roster = [
    { firstName: 'Ana', lastName: 'Rivera Cruz' },
    { firstName: 'Will', lastName: 'Ng' },
    { firstName: 'Bo', lastName: 'López-Díaz' },
  ];

  it('finds a roster name written as a name', () => {
    expect(personalInfoIn(['Ana reads aloud; then Cruz helps.'], roster)).toEqual([
      { kind: 'student_name', text: 'Ana' },
      { kind: 'student_name', text: 'Cruz' },
    ]);
    expect(personalInfoIn(['Ask DÍAZ to start'], roster)).toEqual([
      { kind: 'student_name', text: 'DÍAZ' },
    ]);
  });

  it('ignores ordinary words, parts of words and names too short to tell', () => {
    expect(
      personalInfoIn(['Students will banana-split the canal. Ng and Bo too.'], roster),
    ).toEqual([]);
  });

  it('finds email addresses and phone numbers, but not dates or standards', () => {
    expect(
      personalInfoIn(
        [
          'Write to mom.rivera@example.com or call (787) 555-0123.',
          'Due 2026-12-19, standard CCSS.MATH.3.NF.A.1, page 1234567.',
          'Also +1 787.555.0124',
        ],
        [],
      ),
    ).toEqual([
      { kind: 'email', text: 'mom.rivera@example.com' },
      { kind: 'phone', text: '(787) 555-0123' },
      { kind: 'phone', text: '+1 787.555.0124' },
    ]);
  });

  it('lists each finding once, names first', () => {
    expect(
      personalInfoIn(['a@b.co Ana', 'ANA and Ana', 'A@B.CO'], roster).map((f) => f.text),
    ).toEqual(['Ana', 'a@b.co']);
  });

  it('reads every text inside a share at any depth', () => {
    expect(textsOf({ a: 'one', b: [{ c: 'two' }, 3, null, ['three']], d: true })).toEqual([
      'one',
      'two',
      'three',
    ]);
  });
});

describe('reports', () => {
  const input = {
    id: 'report-1' as ResourceReportId,
    reporter: { id: 'teacher-2' as UserId, schoolId: schoolB },
    resource: share(),
    reason: 'student_info',
    now,
  };

  it('records the reporter, their school and the reason', () => {
    expect(unwrap(newReport(input))).toEqual({
      id: 'report-1',
      schoolId: schoolB,
      reporterId: 'teacher-2',
      resourceId: 'share-1',
      reason: 'student_info',
      note: null,
      createdAt: now,
    });
  });

  it('refuses the author, an unknown reason, and "other" without a note', () => {
    expect(newReport({ ...input, reporter: { id: author, schoolId: schoolA } }).ok).toBe(false);
    expect(newReport({ ...input, reason: 'boring' }).ok).toBe(false);
    expect(newReport({ ...input, reason: 'other' })).toEqual({
      ok: false,
      error: { field: 'note', code: 'required' },
    });
    expect(unwrap(newReport({ ...input, reason: 'other', note: 'Wrong answers' })).note).toBe(
      'Wrong answers',
    );
  });
});

describe('copies', () => {
  const copier = { schoolId: schoolB, teacherId: 'teacher-9' as UserId, now: later };

  it('makes a plan for this week, with no class or folder', () => {
    const resource = share();
    const copy = copyPlan(resource, planShare(plan), {
      ...copier,
      id: 'plan-9' as LessonPlanId,
      today: '2026-12-17' as LocalDate,
    });
    expect(copy).toMatchObject({
      id: 'plan-9',
      schoolId: schoolB,
      teacherId: 'teacher-9',
      title: 'Fractions week',
      classId: null,
      folderId: null,
      language: 'en',
    });
    expect(copy.body.kind === 'weekly' && copy.body.weeks[0]?.weekStart).toBe('2026-12-14');
  });

  it('makes a game with no class and no grade', () => {
    const resource = share({ title: 'Halves' }, gameShare(game));
    const copy = unwrap(
      copyGame(resource, gameShare(game), { ...copier, id: 'game-9' as GameId }, defaultGameModes),
    );
    expect(copy).toMatchObject({ id: 'game-9', schoolId: schoolB, title: 'Halves', classId: null });
    expect(copy.grading.countAsGrade).toBe(false);
  });

  it('makes a rubric with the share’s subject and grade', () => {
    const resource = share({ title: 'Lab report' }, rubricShare(rubric));
    expect(
      unwrap(copyRubric(resource, rubricShare(rubric), { ...copier, id: 'rubric-9' as RubricId })),
    ).toMatchObject({ id: 'rubric-9', teacherId: 'teacher-9', subject: 'math', grade: '3' });
  });

  it('makes a draft project for the class the teacher chose', () => {
    const resource = share({}, projectShare(project));
    const copy = copyProject(resource, projectShare(project), {
      ...copier,
      id: 'project-9' as ProjectId,
      classId: 'class-9' as ClassId,
    });
    expect(copy).toMatchObject({
      id: 'project-9',
      classId: 'class-9',
      ownerId: 'teacher-9',
      status: 'draft',
      assignmentId: null,
      standards: ['3.NF.A.1', '3.NF.A.2'],
    });
  });
});
