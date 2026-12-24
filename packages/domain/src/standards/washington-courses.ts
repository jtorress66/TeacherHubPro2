import type { ListCourse } from './list-course.ts';

const course = (id: string, name: string): ListCourse => ({
  id,
  name,
  subject: 'math',
  grades: ['9', '10', '11', '12'],
});

/** Washington writes its high school math by course; any one can be taught in any grade. */
export const washingtonCourses: readonly ListCourse[] = [
  course('Algebra1', 'Algebra 1'),
  course('Geometry', 'Geometry'),
  course('Algebra2', 'Algebra 2'),
  course('Integrated1', 'Integrated Math 1'),
  course('Integrated2', 'Integrated Math 2'),
  course('Integrated3', 'Integrated Math 3'),
  course('ThirdCredit', 'Third Credit of Math and Beyond'),
];
