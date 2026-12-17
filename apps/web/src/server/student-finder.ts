/** What the Student 360 finder needs of a student. */
export interface FinderStudent {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly classId: string;
}

/** Lower case without accents, so "jose" finds José. */
const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase()
    .trim();

/**
 * The students whose name holds every word searched (first or last name, in any case, accents
 * ignored), in one class or all of them (null).
 */
export function findStudents<T extends FinderStudent>(
  students: readonly T[],
  search: string,
  classId: string | null,
): T[] {
  const words = fold(search)
    .split(/\s+/u)
    .filter((word) => word !== '');
  return students.filter((student) => {
    if (classId !== null && student.classId !== classId) return false;
    const name = fold(`${student.firstName} ${student.lastName}`);
    return words.every((word) => name.includes(word));
  });
}
