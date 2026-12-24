import { montanaRows } from './montana-codes.ts';
import { stateList } from './state-list.ts';

/**
 * Montana's 2021 standards for social studies and computer science (under technology): the ones
 * the state publishes with a license to use them.
 */
export const montana = /* #__PURE__ */ stateList({
  name: 'Montana Content Standards',
  // SS.CG.6-8.1 and SS.H.K, which has one standard and no number.
  codePattern: /(?<![\w.-])(?:SS|CS)\.(?:[A-Z]{1,2}\.)?(?:K12|K|\d+(?:-\d+)?)(?:\.\d+)?(?![\w])/gu,
  rows: montanaRows,
  courses: [],
});
