import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { StateRow } from '../packages/domain/src/standards/state-list.ts';
import { parseMontana, type CasePackage } from './state-standards/montana.ts';
import * as newJersey from './state-standards/new-jersey.ts';
import { paragraphsOf, sheetsOf } from './state-standards/office.ts';
import { renderRows } from './state-standards/rows.ts';
import * as washington from './state-standards/washington.ts';

// Reads Washington's, New Jersey's and Montana's standards once from the files each state
// publishes, and writes their codes into the domain. Run with
// `pnpm standards:import-states --from <folder>`; docs/BUILD_STEPS.md (4.3c) says where each file
// comes from. The output is checked in.

const at = process.argv.indexOf('--from');
const folder = at < 0 ? undefined : process.argv[at + 1];
if (folder === undefined) throw new Error('Say where the files are: --from <folder>');
const file = (name: string) => join(folder, name);
const page = (name: string) => readFileSync(file(name), 'utf8');
const pack = (name: string) => JSON.parse(page(name)) as CasePackage;

function washingtonRows(): StateRow[] {
  const english = sheetsOf(file('wa-ela.xlsx'));
  const math = sheetsOf(file('wa-math.xlsx'));
  return [
    ...washington.parseEnglish(english('ELA26 and Connections')),
    ...washington.parseMath(math('K-8 and Connections'), math('HS and Connections')),
    ...washington.parseSocialStudies(paragraphsOf(file('wa-social-studies.docx'))),
  ];
}

const gradePages = ['kindergarten', '1', '2', '3', '4', '5', '6', '7', '8'];
const highSchoolMath = ['numquant', 'algebra', 'functions', 'geometry', 'statistics'];

const newJerseyRows = (): StateRow[] => [
  ...[...gradePages, '9_10', '11_12'].flatMap((name) =>
    newJersey.parseEnglish(page(`nj-ela-${name}.html`)),
  ),
  ...gradePages.flatMap((name) =>
    newJersey.parseMath(page(`nj-math-${name}.html`), name === 'kindergarten' ? 'K' : name),
  ),
  ...highSchoolMath.flatMap((name) => newJersey.parseMath(page(`nj-math-${name}.html`), '9-12')),
];

const states = [
  {
    name: 'washington',
    output: 'washington',
    source: [
      'Washington State K-12 Learning Standards: English language arts and mathematics (2026) and',
      'social studies (2019), Office of Superintendent of Public Instruction. CC BY.',
    ],
    rows: washingtonRows(),
  },
  {
    name: 'newJersey',
    output: 'new-jersey',
    source: [
      'New Jersey Student Learning Standards: English language arts and mathematics (2023),',
      'New Jersey Department of Education.',
    ],
    rows: newJerseyRows(),
  },
  {
    name: 'montana',
    output: 'montana',
    source: [
      'Montana Content Standards: social studies and computer science (2021), Montana Office of',
      'Public Instruction. CC BY 4.0.',
    ],
    rows: [
      ...parseMontana(pack('mt-social-studies.json'), 'social_studies'),
      ...parseMontana(pack('mt-computer-science.json'), 'technology'),
    ],
  },
];

for (const { name, output, source, rows } of states) {
  const path = `packages/domain/src/standards/${output}-codes.ts`;
  writeFileSync(path, renderRows({ name: `${name}Rows`, source, rows }));
  process.stdout.write(`Wrote ${String(rows.length)} rows to ${path}\n`);
}
