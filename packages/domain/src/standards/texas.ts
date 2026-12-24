import { stateList } from './state-list.ts';
import { texasRows } from './texas-codes.ts';
import { texasCourses } from './texas-courses.ts';

/**
 * The Texas Essential Knowledge and Skills, from the state's rulebook (19 TAC, chapters 110 to
 * 113). Texas repeats its short codes across subjects ("2.4.A"), so each code here names its own.
 */
export const texas = /* #__PURE__ */ stateList({
  name: 'Texas Essential Knowledge and Skills (TEKS)',
  codePattern: /TEKS\.[A-Za-z0-9.]*[A-Za-z0-9]/gu,
  rows: texasRows,
  courses: texasCourses,
});
