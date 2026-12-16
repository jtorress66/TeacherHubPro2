import { ok, type Assignment, type Result } from '@thp/domain';
import type {
  AssignmentRepository,
  AttachmentRepository,
  ClassRepository,
  StudentRepository,
  SubmissionRepository,
} from '@thp/ports';
import { findManagedClass } from '../classes/managed-class.ts';
import type { UseCaseError } from '../errors.ts';
import { classAssignments } from '../gradebook/assignments.ts';
import type { ClassInput } from '../gradebook/gradebook-access.ts';
import { isReady } from './student-portal.ts';

/** One assignment on the class's Assignments page, with where it stands. */
export interface AssignmentSummary {
  readonly assignment: Assignment;
  /** Students see it once it has questions or files. */
  readonly ready: boolean;
  readonly questionCount: number;
  readonly handedIn: number;
  /** Handed in, waiting for the teacher's grade. */
  readonly toReview: number;
}

export interface AssignmentSummaries {
  readonly studentCount: number;
  readonly assignments: readonly AssignmentSummary[];
}

/**
 * The class's assignments, earliest due date first (undated last), each with whether students can
 * see it, its questions, and who has handed it in. For the class's teacher or a school admin.
 */
export class ListAssignmentSummaries {
  constructor(
    private readonly deps: {
      readonly classes: ClassRepository;
      readonly assignments: AssignmentRepository;
      readonly attachments: AttachmentRepository;
      readonly students: StudentRepository;
      readonly submissions: SubmissionRepository;
    },
  ) {}

  async execute(input: ClassInput): Promise<Result<AssignmentSummaries, UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const [assignments, roster] = await Promise.all([
      classAssignments(this.deps.assignments, cls.value),
      this.deps.students.listByClass(cls.value.schoolId, cls.value.id),
    ]);
    const summaries = await Promise.all(
      assignments.map(async (assignment) => {
        const [ready, submissions] = await Promise.all([
          isReady(this.deps, assignment),
          this.deps.submissions.listByAssignment(cls.value.schoolId, assignment.id),
        ]);
        const confirmed = submissions.filter((s) => s.status === 'confirmed').length;
        return {
          assignment,
          ready,
          questionCount: assignment.questions.length,
          handedIn: submissions.length,
          toReview: submissions.length - confirmed,
        };
      }),
    );
    return ok({ studentCount: roster.length, assignments: summaries });
  }
}
