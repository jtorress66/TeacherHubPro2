import {
  ok,
  standardsOf,
  studentSkills,
  type Class,
  type ClassId,
  type Game,
  type Result,
  type SkillPractice,
  type StudentId,
  type StudentSkill,
  type User,
} from '@thp/domain';
import type {
  AssignmentRepository,
  ClassRepository,
  GamePlayRepository,
  GameRepository,
  GradeRepository,
  LiveAnswerRepository,
  LivePlayerRepository,
  LiveSessionRepository,
  StudentRepository,
  SubmissionRepository,
} from '@thp/ports';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';

export interface StudentSkillsDeps {
  readonly classes: ClassRepository;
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

/** What the student did in one of the class's games: plays and scored live answers. */
async function practiceIn(
  deps: StudentSkillsDeps,
  cls: Class,
  studentId: StudentId,
  game: Game,
): Promise<SkillPractice> {
  const [plays, sessions] = await Promise.all([
    deps.gamePlays.listByGame(cls.schoolId, game.id),
    deps.liveSessions.listByGame(cls.schoolId, game.id),
  ]);
  const mine = plays.filter((p) => p.classId === cls.id && p.studentId === studentId);
  const sessionIds = sessions.filter((s) => s.classId === cls.id).map((s) => s.id);
  const players =
    sessionIds.length === 0 ? [] : await deps.livePlayers.listBySessions(cls.schoolId, sessionIds);
  const playerIds = new Set(players.filter((p) => p.studentId === studentId).map((p) => p.id));
  const answers =
    playerIds.size === 0
      ? []
      : (await deps.liveAnswers.listBySessions(cls.schoolId, sessionIds)).filter(
          (a) => a.scored && playerIds.has(a.playerId),
        );
  return {
    standards: standardsOf(game.content),
    answered: mine.reduce((sum, p) => sum + p.total, 0) + answers.length,
    correct: mine.reduce((sum, p) => sum + p.score, 0) + answers.filter((a) => a.correct).length,
  };
}

/**
 * One student's level on each standard their class tests, from teacher-confirmed grades only,
 * with their game practice beside it. For the class's teacher or a school admin.
 */
export class GetStudentSkills {
  constructor(private readonly deps: StudentSkillsDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
    readonly studentId: StudentId;
  }): Promise<Result<readonly StudentSkill[], UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const { schoolId, id: classId } = cls.value;
    const student = await this.deps.students.findById(schoolId, input.studentId);
    if (student?.classId !== classId) return fail('not_found');
    const [assignments, grades, games] = await Promise.all([
      this.deps.assignments.listByClass(schoolId, classId),
      this.deps.grades.listByStudent(schoolId, student.id),
      this.deps.games.listByClass(schoolId, classId),
    ]);
    const tested = assignments.filter((a) => a.standards.length > 0);
    const ids = new Set(tested.map((a) => a.id));
    const mine = grades.filter((g) => ids.has(g.assignmentId));
    const submissions = await Promise.all(
      tested
        .filter((a) => a.questions.length > 0)
        .map((a) => this.deps.submissions.findFor(schoolId, student.id, a.id)),
    );
    const practising = games.filter((game) => standardsOf(game.content).length > 0);
    const practice = await Promise.all(
      practising.map((game) => practiceIn(this.deps, cls.value, student.id, game)),
    );
    return ok(
      studentSkills({
        assignments: tested,
        grades: mine,
        submissions: submissions.flatMap((s) => (s === null ? [] : [s])),
        practice,
      }),
    );
  }
}
