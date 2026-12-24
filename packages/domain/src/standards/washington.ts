import { stateList } from './state-list.ts';
import { washingtonRows } from './washington-codes.ts';
import { washingtonCourses } from './washington-courses.ts';

/**
 * Washington's learning standards: English and math as adopted in 2026 (required from 2027-28)
 * and social studies of 2019. Its science is the NGSS, which the app may not include.
 */
export const washington = /* #__PURE__ */ stateList({
  name: 'Washington State K-12 Learning Standards',
  // ELA.K.R.1, M.HS.Q.FBF.3 and C1.6-8.2.
  codePattern:
    /(?<![\w.-])(?:ELA\.[K\d-]+\.[A-Z]+|M\.(?:HS|K|\d)\.[A-Z]+\.[A-Z]+|(?:SSS|[CEGH])\d\.(?:K|\d+(?:-\d+)?))\.\d+/gu,
  rows: washingtonRows,
  courses: washingtonCourses,
});
