import { describe, expect, it } from 'vitest';
import {
  createConsentAnswer,
  createConsentRequest,
  type ClassId,
  type ConsentAnswerId,
  type ConsentRequestId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { ConsentAnswerRepository, ConsentRequestRepository } from '@thp/ports';

/**
 * Uses the shared fixtures: teacher-1, class-1, and student-1 and student-one in school-a;
 * school-b is another school.
 */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const day = (n: number) => new Date(Date.UTC(2026, 11, n, 12));

function request(id: string, n: number, classId: string | null = null) {
  const made = createConsentRequest({
    id: id as ConsentRequestId,
    schoolId: schoolA,
    classId: classId as ClassId | null,
    authorId: 'teacher-1' as UserId,
    kind: 'permission',
    title: `Trip ${id}`,
    details: 'We visit the museum.',
    dueDate: n % 2 === 0 ? null : '2026-12-20',
    postedAt: day(n),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

function answer(id: string, requestId: string, studentId: string, n: number) {
  const made = createConsentAnswer({
    id: id as ConsentAnswerId,
    schoolId: schoolA,
    requestId: requestId as ConsentRequestId,
    studentId: studentId as StudentId,
    decision: n % 2 === 0 ? 'approved' : 'declined',
    signedName: 'Ana Rivera',
    answeredAt: day(n),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export interface ConsentRepositories {
  readonly requests: ConsentRequestRepository;
  readonly answers: ConsentAnswerRepository;
}

export function consentRepositoryContract(
  name: string,
  make: () => Promise<ConsentRepositories>,
): void {
  describe(`${name} (ConsentRequestRepository and ConsentAnswerRepository contract)`, () => {
    it('keeps requests, newest first, in their own school only', async () => {
      const { requests } = await make();
      const older = request('consent-old', 1);
      const newer = request('consent-new', 4, 'class-1');
      await requests.save(older);
      await requests.save(newer);

      expect(await requests.listBySchool(schoolA)).toEqual([newer, older]);
      expect(await requests.find(schoolA, older.id)).toEqual(older);
      expect(await requests.find(schoolB, older.id)).toBeNull();
      expect(await requests.listBySchool(schoolB)).toEqual([]);
    });

    it('lists answers by request, by student and by school, oldest first', async () => {
      const { requests, answers } = await make();
      await requests.save(request('consent-1', 1));
      await requests.save(request('consent-2', 2));
      const second = answer('answer-2', 'consent-1', 'student-1', 3);
      const first = answer('answer-1', 'consent-1', 'student-1', 2);
      const other = answer('answer-3', 'consent-1', 'student-one', 4);
      const elsewhere = answer('answer-4', 'consent-2', 'student-1', 5);
      for (const a of [second, other, elsewhere, first]) await answers.save(a);

      expect(await answers.listByRequest(schoolA, 'consent-1' as ConsentRequestId)).toEqual([
        first,
        second,
        other,
      ]);
      expect(await answers.listByStudent(schoolA, 'student-1' as StudentId)).toEqual([
        first,
        second,
        elsewhere,
      ]);
      expect(await answers.listBySchool(schoolA)).toEqual([first, second, other, elsewhere]);
      expect(await answers.listBySchool(schoolB)).toEqual([]);
      expect(await answers.listByRequest(schoolB, 'consent-1' as ConsentRequestId)).toEqual([]);
    });

    it('removes a request with its answers, only in its own school', async () => {
      const { requests, answers } = await make();
      const kept = request('consent-1', 1);
      await requests.save(kept);
      await answers.save(answer('answer-1', 'consent-1', 'student-1', 2));

      await requests.remove(schoolB, kept.id);
      expect(await requests.find(schoolA, kept.id)).toEqual(kept);
      await requests.remove(schoolA, kept.id);
      expect(await requests.find(schoolA, kept.id)).toBeNull();
      expect(await answers.listBySchool(schoolA)).toEqual([]);
    });

    it('removes one student’s answers, only in their own school', async () => {
      const { requests, answers } = await make();
      await requests.save(request('consent-1', 1));
      const theirs = answer('answer-1', 'consent-1', 'student-1', 2);
      const others = answer('answer-2', 'consent-1', 'student-one', 3);
      await answers.save(theirs);
      await answers.save(others);

      await answers.removeByStudent(schoolB, 'student-1' as StudentId);
      expect(await answers.listBySchool(schoolA)).toEqual([theirs, others]);
      await answers.removeByStudent(schoolA, 'student-1' as StudentId);
      expect(await answers.listBySchool(schoolA)).toEqual([others]);
    });
  });
}
