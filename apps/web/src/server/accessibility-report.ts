import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const inRoot = (root: string) => path.join(root, 'docs', 'ACCESSIBILITY_REPORT.md');

/**
 * The accessibility conformance report ("VPAT") as it is kept in docs/ACCESSIBILITY_REPORT.md,
 * so the public page always shows the same report the team keeps up to date. The web app runs
 * from apps/web, two folders below the repository's root; tests may run from the root itself.
 */
export async function accessibilityReport(): Promise<{
  readonly title: string;
  readonly body: string;
}> {
  const fromApp = inRoot(path.join(process.cwd(), '..', '..'));
  const file = existsSync(fromApp) ? fromApp : inRoot(process.cwd());
  const text = (await readFile(file, 'utf8')).replace(/\r\n/gu, '\n');
  const [first = '', ...rest] = text.split('\n');
  return { title: first.replace(/^#\s+/u, '').trim(), body: rest.join('\n').trim() };
}
