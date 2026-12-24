import { newJerseyRows } from './new-jersey-codes.ts';
import { stateList } from './state-list.ts';

/** New Jersey's 2023 standards for English and math. High school math is one band, 9 to 12. */
export const newJersey = /* #__PURE__ */ stateList({
  name: 'New Jersey Student Learning Standards (NJSLS)',
  // L.RF.K.2.A, W.AW.9-10.1, 4.NF.B.3.a and N.RN.A.1.
  codePattern:
    /(?<![\w.-])(?:(?:L|RL|RI|W|SL)\.[A-Z]{2}\.(?:K|\d+(?:-\d+)?)\.\d+(?:\.[A-Z](?!\w))?|[K1-8NAFGS]\.[A-Z]{1,3}\.[A-Z]\.\d+(?:\.[a-z](?!\w))?)/gu,
  rows: newJerseyRows,
  courses: [],
});
