import type { CourseId, CourseLessonId, CourseUnitId } from '../shared/ids.ts';
import { courseLimits, withPictures, type Course } from './course.ts';

/**
 * A teacher's copy of their own course for another class or year: the same units and lessons, each
 * ready or not as before, not shared with any class, and with its own picture files so deleting
 * either course leaves the other whole. `fileCopies` gives each picture file's new name; one that
 * could not be copied is left as a picture still to be made.
 */
export function copyCourse(
  course: Course,
  facts: {
    readonly id: CourseId;
    readonly title: string;
    readonly now: Date;
    readonly nextId: () => string;
    readonly fileCopies: ReadonlyMap<string, string>;
  },
): Course {
  return {
    ...course,
    id: facts.id,
    title: facts.title.trim().slice(0, courseLimits.title).trim() || course.title,
    classIds: [],
    createdAt: facts.now,
    updatedAt: facts.now,
    units: course.units.map((unit) => ({
      ...unit,
      id: facts.nextId() as CourseUnitId,
      lessons: unit.lessons.map((lesson) => ({
        ...withPictures(lesson, (picture) => {
          if (picture.figure.kind !== 'image') return picture;
          const fileId = facts.fileCopies.get(picture.figure.fileId);
          return fileId === undefined
            ? { ...picture, figure: { kind: 'wanted', scene: picture.alt } }
            : { ...picture, figure: { ...picture.figure, fileId } };
        }),
        id: facts.nextId() as CourseLessonId,
        writing: 'none' as const,
        writingSince: null,
        // A search still running belongs to the lesson it was asked for.
        sources:
          lesson.sources.search === 'working'
            ? { ...lesson.sources, search: 'none' as const }
            : lesson.sources,
      })),
    })),
  };
}
