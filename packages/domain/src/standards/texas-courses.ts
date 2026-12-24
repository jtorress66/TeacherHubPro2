import type { StandardSubject } from './common-core.ts';
import type { ListCourse } from './list-course.ts';

const course =
  (subject: StandardSubject, grades: ListCourse['grades'] = ['9', '10', '11', '12']) =>
  (id: string, name: string): ListCourse => ({ id, name, subject, grades });

const math = course('math');
const science = course('science');
const social = course('social_studies');

/**
 * Texas writes its high school standards by course, not by grade. Names are the state rulebook's.
 * Each English course is its grade's; any other one can be taught in any high school grade.
 */
export const texasCourses: readonly ListCourse[] = [
  course('ela', ['9'])('English1', 'English I'),
  course('ela', ['10'])('English2', 'English II'),
  course('ela', ['11'])('English3', 'English III'),
  course('ela', ['12'])('English4', 'English IV'),
  math('Algebra1', 'Algebra I'),
  math('Geometry', 'Geometry'),
  math('Algebra2', 'Algebra II'),
  math('Precalculus', 'Precalculus'),
  math('Statistics', 'Statistics'),
  math('AlgebraicReasoning', 'Algebraic Reasoning'),
  math('MathModels', 'Mathematical Models with Applications'),
  math('AQR', 'Advanced Quantitative Reasoning'),
  math('DiscreteMath', 'Discrete Mathematics for Problem Solving'),
  science('Biology', 'Biology'),
  science('Chemistry', 'Chemistry'),
  science('Physics', 'Physics'),
  science('IPC', 'Integrated Physics and Chemistry'),
  science('EnvironmentalSystems', 'Environmental Systems'),
  science('EarthSystems', 'Earth Systems Science'),
  science('AquaticScience', 'Aquatic Science'),
  science('Astronomy', 'Astronomy'),
  social('WorldGeography', 'World Geography Studies'),
  social('WorldHistory', 'World History Studies'),
  social('USHistory', 'United States History Studies Since 1877'),
  social('USGovernment', 'United States Government'),
  social('Economics', 'Economics with Emphasis on the Free Enterprise System and Its Benefits'),
  social('PFLEconomics', 'Personal Financial Literacy and Economics'),
  social('PFL', 'Personal Financial Literacy'),
  social('Psychology', 'Psychology'),
  social('Sociology', 'Sociology'),
  social('MexicanAmerican', 'Ethnic Studies: Mexican American Studies'),
  social('AfricanAmerican', 'Ethnic Studies: African American Studies'),
];
