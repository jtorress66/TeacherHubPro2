import { describe, expect, it } from 'vitest';
import { parseMontana } from './montana.ts';

const item = (id: string, code: string | null, text: string) => ({
  identifier: id,
  ...(code === null ? {} : { humanCodingScheme: code }),
  fullStatement: text,
});
const under = (child: string, parent: string) => ({
  associationType: 'isChildOf',
  originNodeURI: { identifier: child },
  destinationNodeURI: { identifier: parent },
});

describe('parseMontana', () => {
  const pack = {
    CFItems: [
      item('a', null, 'The content areas covered by the social studies standards include:'),
      item('a1', 'SS.CG', 'civics and government;'),
      item('b', null, 'When a district offers a course, the following skills at each grade:'),
      item('b1', 'SS.K12.1', 'develop questions;'),
      item('c', 'SS.CG.6-8', 'The civics standards are that each student will:'),
      item('c1', 'SS.CG.6-8.1', 'explain rules;'),
      item('c2', 'SS.CG.6-8.2', 'explain laws; and'),
      item('d', 'SS.H.K', 'Each student will distinguish past and present.'),
    ],
    CFAssociations: [under('a1', 'a'), under('b1', 'b'), under('c1', 'c'), under('c2', 'c')],
  };

  it('reads each standard with every grade of its band, without the headings', () => {
    const subject = 'social_studies';
    expect(parseMontana(pack, subject)).toEqual([
      ['SS.K12.1', subject, 'K 1 2 3 4 5 6 7 8 9 10 11 12', 'other', 'develop questions'],
      ['SS.CG.6-8.1', subject, '6 7 8', 'other', 'explain rules'],
      ['SS.CG.6-8.2', subject, '6 7 8', 'other', 'explain laws'],
      ['SS.H.K', subject, 'K', 'other', 'Each student will distinguish past and present'],
    ]);
  });
});
