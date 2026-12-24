import { texasCourses } from '../../packages/domain/src/standards/texas-courses.ts';
import type { SectionRules, TxSubject } from './parse.ts';

// Which sections of the rulebook are read: the ones schools teach from now. Left out: the social
// studies courses adopted in 2026, which start in 2033-2034; courses whose content each school
// sets itself (electives, independent study, special topics, AP and IB); and the advanced middle
// school math sequence, which rearranges the grade 6 to 8 and Algebra I standards.

export interface ChapterFile {
  readonly file: string;
  readonly subjectCode: string;
  readonly sections: readonly SectionRules[];
}

/** A chapter with one section per grade, numbered one after the other. */
const byGrade = (
  file: string,
  subjectCode: string,
  subject: TxSubject,
  first: number,
  grades: readonly string[],
): ChapterFile => ({
  file: `${file}.pdf`,
  subjectCode,
  sections: grades.map((place, index) => ({
    section: `${file.slice(2, 5)}.${String(first + index)}`,
    subject,
    place,
  })),
});

/** Each high school course's section number in its chapter. */
const courseSections: Readonly<Record<string, string>> = {
  English1: '110.36',
  English2: '110.37',
  English3: '110.38',
  English4: '110.39',
  Algebra1: '111.39',
  Algebra2: '111.40',
  Geometry: '111.41',
  Precalculus: '111.42',
  MathModels: '111.43',
  AQR: '111.44',
  DiscreteMath: '111.46',
  Statistics: '111.47',
  AlgebraicReasoning: '111.48',
  Biology: '112.42',
  Chemistry: '112.43',
  IPC: '112.44',
  Physics: '112.45',
  AquaticScience: '112.47',
  Astronomy: '112.48',
  EarthSystems: '112.49',
  EnvironmentalSystems: '112.50',
  Economics: '113.31',
  USHistory: '113.41',
  WorldHistory: '113.42',
  WorldGeography: '113.43',
  USGovernment: '113.44',
  Psychology: '113.45',
  Sociology: '113.46',
  PFL: '113.49',
  MexicanAmerican: '113.50',
  AfricanAmerican: '113.51',
  PFLEconomics: '113.76',
};

const byCourse = (file: string, subjectCode: string, subject: TxSubject): ChapterFile => ({
  file: `${file}.pdf`,
  subjectCode,
  sections: texasCourses
    .filter((course) => course.subject === subject)
    .map(({ id }) => ({ section: courseSections[id] ?? id, subject, place: id })),
});

const elementary = ['K', '1', '2', '3', '4', '5'];
const middle = ['6', '7', '8'];

export const chapters: readonly ChapterFile[] = [
  byGrade('ch110a', 'ELAR', 'ela', 2, elementary),
  byGrade('ch110b', 'ELAR', 'ela', 22, middle),
  byCourse('ch110c', 'ELAR', 'ela'),
  byGrade('ch111a', 'Math', 'math', 2, elementary),
  byGrade('ch111b', 'Math', 'math', 26, middle),
  byCourse('ch111c', 'Math', 'math'),
  byGrade('ch112a', 'Science', 'science', 2, elementary),
  byGrade('ch112b', 'Science', 'science', 26, middle),
  byCourse('ch112c', 'Science', 'science'),
  byGrade('ch113a', 'SS', 'social_studies', 11, elementary),
  byGrade('ch113b', 'SS', 'social_studies', 18, middle),
  byCourse('ch113c', 'SS', 'social_studies'),
];
