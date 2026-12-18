import {
  err,
  ok,
  type ClassId,
  type HelperReplyKind,
  type Result,
  type SchoolId,
  type StudentId,
  type StudyHelperSettings,
  type StudyHelperTurn,
  type StudyHelperTurnId,
} from '@thp/domain';
import type {
  DraftError,
  StudyHelperReply,
  StudyHelperRequest,
  StudyHelperSettingsRepository,
  StudyHelperTurnRepository,
  StudyHelperWriter,
} from '@thp/ports';

export class InMemoryStudyHelperSettings implements StudyHelperSettingsRepository {
  private readonly rows = new Map<string, StudyHelperSettings>();

  find(schoolId: SchoolId, classId: ClassId): Promise<StudyHelperSettings | null> {
    return Promise.resolve(this.rows.get(`${schoolId}/${classId}`) ?? null);
  }

  save(settings: StudyHelperSettings): Promise<void> {
    this.rows.set(`${settings.schoolId}/${settings.classId}`, settings);
    return Promise.resolve();
  }
}

const oldestFirst = (a: StudyHelperTurn, b: StudyHelperTurn) =>
  a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id);

export class InMemoryStudyHelperTurns implements StudyHelperTurnRepository {
  private readonly rows = new Map<StudyHelperTurnId, StudyHelperTurn>();
  private readonly claimed = new Set<StudyHelperTurnId>();

  enqueue(turn: StudyHelperTurn): Promise<void> {
    this.rows.set(turn.id, turn);
    return Promise.resolve();
  }

  claimNext(): Promise<StudyHelperTurn | null> {
    const next = [...this.rows.values()]
      .filter((turn) => turn.status === 'pending' && !this.claimed.has(turn.id))
      .sort(oldestFirst)[0];
    if (next === undefined) return Promise.resolve(null);
    this.claimed.add(next.id);
    return Promise.resolve(next);
  }

  answer(id: StudyHelperTurnId, kind: HelperReplyKind, reply: string | null): Promise<void> {
    const turn = this.rows.get(id);
    if (turn !== undefined) this.rows.set(id, { ...turn, status: 'answered', kind, reply });
    return Promise.resolve();
  }

  fail(id: StudyHelperTurnId): Promise<void> {
    const turn = this.rows.get(id);
    if (turn !== undefined) this.rows.set(id, { ...turn, status: 'failed' });
    return Promise.resolve();
  }

  listForStudent(
    schoolId: SchoolId,
    studentId: StudentId,
    since: Date,
  ): Promise<readonly StudyHelperTurn[]> {
    return Promise.resolve(
      [...this.rows.values()]
        .filter(
          (turn) =>
            turn.schoolId === schoolId &&
            turn.studentId === studentId &&
            turn.createdAt.getTime() >= since.getTime(),
        )
        .sort(oldestFirst),
    );
  }

  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly StudyHelperTurn[]> {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((turn) => turn.schoolId === schoolId && turn.classId === classId)
        .sort(oldestFirst),
    );
  }

  deleteBefore(cutoff: Date): Promise<number> {
    let deleted = 0;
    for (const [id, turn] of this.rows) {
      if (turn.createdAt.getTime() < cutoff.getTime()) {
        this.rows.delete(id);
        deleted += 1;
      }
    }
    return Promise.resolve(deleted);
  }

  /** Test helper: every question, as the school export or a deletion would see them. */
  all(): readonly StudyHelperTurn[] {
    return [...this.rows.values()].sort(oldestFirst);
  }
}

/**
 * Answers with a guiding question (or the kind it was given), recording what it was sent, or
 * fails with the given code.
 */
export class FakeStudyHelperWriter implements StudyHelperWriter {
  readonly requests: StudyHelperRequest[] = [];
  kind: HelperReplyKind = 'help';

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  reply(request: StudyHelperRequest): Promise<Result<StudyHelperReply, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    return Promise.resolve(
      ok({ kind: this.kind, reply: `What do you already know about ${request.topic.code}?` }),
    );
  }
}
