import {
  standardsOf,
  type Assignment,
  type Class,
  type ClassSkillsInput,
  type Game,
  type SkillPractice,
  type StudentId,
} from '@thp/domain';
import type {
  AssignmentRepository,
  GamePlayRepository,
  GameRepository,
  GradeRepository,
  LiveAnswerRepository,
  LivePlayerRepository,
  LiveSessionRepository,
  StudentRepository,
  SubmissionRepository,
} from '@thp/ports';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';

export interface ClassEvidenceDeps extends SchoolBookDeps {
  readonly students: StudentRepository;
  readonly assignments: AssignmentRepository;
  readonly grades: GradeRepository;
  readonly submissions: SubmissionRepository;
  readonly games: GameRepository;
  readonly gamePlays: GamePlayRepository;
  readonly liveSessions: LiveSessionRepository;
  readonly livePlayers: LivePlayerRepository;
  readonly liveAnswers: LiveAnswerRepository;
}

/** A class's evidence, with the tested assignments whole (their questions' text included). */
export interface ClassEvidence extends ClassSkillsInput {
  readonly describe: NonNullable<ClassSkillsInput['describe']>;
  readonly assignments: readonly Assignment[];
}

type Practice = SkillPractice & { readonly studentId: StudentId };

/** Each student's plays and scored live answers in one of the class's games. */
async function practiceIn(deps: ClassEvidenceDeps, cls: Class, game: Game): Promise<Practice[]> {
  const [plays, sessions] = await Promise.all([
    deps.gamePlays.listByGame(cls.schoolId, game.id),
    deps.liveSessions.listByGame(cls.schoolId, game.id),
  ]);
  const sessionIds = sessions.filter((s) => s.classId === cls.id).map((s) => s.id);
  const [players, answers] =
    sessionIds.length === 0
      ? [[], []]
      : await Promise.all([
          deps.livePlayers.listBySessions(cls.schoolId, sessionIds),
          deps.liveAnswers.listBySessions(cls.schoolId, sessionIds),
        ]);
  const studentOf = new Map(players.map((p) => [p.id, p.studentId]));
  const totals = new Map<StudentId, { answered: number; correct: number }>();
  const add = (studentId: StudentId, answered: number, correct: number) => {
    const total = totals.get(studentId) ?? { answered: 0, correct: 0 };
    totals.set(studentId, {
      answered: total.answered + answered,
      correct: total.correct + correct,
    });
  };
  for (const play of plays)
    if (play.classId === cls.id) add(play.studentId, play.total, play.score);
  for (const answer of answers) {
    const studentId = studentOf.get(answer.playerId);
    // Poll votes have no right answer, so they say nothing about a skill.
    if (studentId !== undefined && answer.scored) add(studentId, 1, answer.correct ? 1 : 0);
  }
  const standards = standardsOf(game.content);
  return [...totals].map(([studentId, total]) => ({ studentId, standards, ...total }));
}

/**
 * Reads a class's evidence once: its tested assignments, the roster's confirmed grades and
 * submissions, and practice in the class's games. The caller has checked access.
 */
export async function loadClassEvidence(
  deps: ClassEvidenceDeps,
  cls: Class,
): Promise<ClassEvidence> {
  const [roster, assignments, games, book] = await Promise.all([
    deps.students.listByClass(cls.schoolId, cls.id),
    deps.assignments.listByClass(cls.schoolId, cls.id),
    deps.games.listByClass(cls.schoolId, cls.id),
    schoolBook(deps, cls.schoolId),
  ]);
  const tested = assignments.filter((a) => a.standards.length > 0);
  const [grades, submissions, practice] = await Promise.all([
    tested.length === 0
      ? []
      : deps.grades.listByAssignments(
          cls.schoolId,
          tested.map((a) => a.id),
        ),
    Promise.all(
      tested
        .filter((a) => a.questions.length > 0)
        .map((a) => deps.submissions.listByAssignment(cls.schoolId, a.id)),
    ),
    Promise.all(
      games
        .filter((game) => standardsOf(game.content).length > 0)
        .map((game) => practiceIn(deps, cls, game)),
    ),
  ]);
  return {
    assignments: tested,
    students: roster.map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}` })),
    grades,
    submissions: submissions.flat(),
    practice: practice.flat(),
    describe: book.describe,
  };
}
