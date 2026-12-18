import { describe, expect, it } from 'vitest';
import {
  assignProject,
  type AssignmentId,
  type ClassId,
  type ProjectId,
  type SchoolId,
} from '@thp/domain';
import type { ProjectRepository } from '@thp/ports';
import { aProject } from '../fixtures.ts';

/**
 * Shared suite for real-world projects. Fixtures use class-1, teacher-1 and
 * assignment-1, so Postgres tests seed them.
 */
export function projectRepositoryContract(name: string, make: () => ProjectRepository): void {
  const school = 'school-a' as SchoolId;
  const project = (id: string, createdAt: string) =>
    aProject({
      id: id as ProjectId,
      schoolId: school,
      createdAt: new Date(createdAt),
    });

  describe(`${name} (ProjectRepository)`, () => {
    it('saves a project and finds it only in its own school', async () => {
      const projects = make();
      const saved = project('project-1', '2026-12-18T15:00:00Z');
      await projects.save(saved);
      expect(await projects.findById(school, saved.id)).toEqual(saved);
      expect(await projects.findById('school-b' as SchoolId, saved.id)).toBeNull();

      const edited = { ...saved, title: 'Shelves', days: [['A'], ['B', 'C'], ['D']] };
      await projects.save(edited);
      expect(await projects.findById(school, saved.id)).toEqual(edited);
    });

    it('lists a class’s projects newest first', async () => {
      const projects = make();
      await projects.save(project('project-1', '2026-12-18T15:00:00Z'));
      await projects.save(project('project-2', '2026-12-19T15:00:00Z'));
      const listed = await projects.listByClass(school, 'class-1' as ClassId);
      expect(listed.map((p) => p.id)).toEqual(['project-2', 'project-1']);
      expect(await projects.listByClass(school, 'class-9' as ClassId)).toEqual([]);
      expect(await projects.listByClass('school-b' as SchoolId, 'class-1' as ClassId)).toEqual([]);
    });

    it('finds the project an assignment was made from, and deletes a draft', async () => {
      const projects = make();
      const draft = project('project-1', '2026-12-18T15:00:00Z');
      const assigned = assignProject(
        draft,
        'assignment-1' as AssignmentId,
        new Date('2026-12-19T15:00:00Z'),
      );
      await projects.save(assigned);
      expect(await projects.findByAssignment(school, 'assignment-1' as AssignmentId)).toEqual(
        assigned,
      );
      expect(
        await projects.findByAssignment('school-b' as SchoolId, 'assignment-1' as AssignmentId),
      ).toBeNull();
      await projects.delete('school-b' as SchoolId, draft.id);
      expect(await projects.findById(school, draft.id)).not.toBeNull();
      await projects.delete(school, draft.id);
      expect(await projects.findById(school, draft.id)).toBeNull();
    });
  });
}
