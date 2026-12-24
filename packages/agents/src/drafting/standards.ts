import {
  officialStandards,
  type AssistantSubject,
  type GradeLevel,
  type ListedStandard,
  type StandardsBook,
  type StandardsListId,
} from '@thp/domain';

const descriptionLength = 160;

/** What decides which official codes the model may cite. */
export interface StandardsChoice {
  readonly standardsList: StandardsListId;
  readonly subject: AssistantSubject | null;
  readonly grade: GradeLevel;
  /** The high school course, where the list goes by course. */
  readonly standardsCourse?: string;
  /** The standards the school works with; the official ones without it. */
  readonly book?: StandardsBook;
}

const listOf = ({ book = officialStandards, standardsList }: StandardsChoice) =>
  book.lists[standardsList];

/** The chosen list's codes for the subject and grade: the only ones the model may cite. */
export const codesFor = (choice: StandardsChoice): readonly ListedStandard[] =>
  choice.subject === null
    ? []
    : (listOf(choice)?.codesFor(choice.subject, choice.grade, choice.standardsCourse) ?? []);

/** The list's name, and the course's where the codes are one course's. */
export function listName(choice: StandardsChoice): string {
  const list = listOf(choice);
  if (list === undefined) return 'standards';
  const courses = choice.subject === null ? [] : list.coursesFor(choice.subject, choice.grade);
  const course = courses.find(({ id }) => id === choice.standardsCourse);
  return course === undefined ? list.name : `${list.name} ${course.name}`;
}

/** One line per code, with its description cut short. */
export const codeLines = (standards: readonly ListedStandard[]): string =>
  standards.map((s) => `${s.code}: ${s.description.slice(0, descriptionLength)}`).join('\n');

/** The codes a reply cites that the model was given, once each, in the reply's order. */
export function givenCodes(choice: StandardsChoice, cited: readonly string[]): string[] {
  const given = new Set(codesFor(choice).map((s) => s.code));
  return [...new Set(cited)].filter((code) => given.has(code));
}
