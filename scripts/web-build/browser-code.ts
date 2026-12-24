import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * One code of each long standards list. The lists stay on the server: a page loads only the codes
 * of a subject and grade, so a teacher's browser never downloads thousands of them.
 */
const listCodes: Readonly<Record<string, string>> = {
  'Puerto Rico': '"7.R.1.1"',
  Texas: '"TEKS.Math.3.4.A"',
  Washington: '"M.3.Q.OA.9"',
  'New Jersey': '"3.NF.A.1"',
  Montana: '"SS.CG.6-8.1"',
};

/** The standards lists a build would send to every browser, and the file that has each. */
export function listsInBrowserCode(buildFolder: string): string[] {
  const folder = join(buildFolder, 'static', 'chunks');
  if (!existsSync(folder)) return [];
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' });
  return files
    .filter((file) => file.endsWith('.js'))
    .flatMap((file) => {
      const code = readFileSync(join(folder, file), 'utf8');
      return Object.entries(listCodes)
        .filter(([, found]) => code.includes(found))
        .map(([list]) => `${list} (${file})`);
    });
}
