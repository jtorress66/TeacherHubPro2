import { rmSync } from 'node:fs';
import { listsInBrowserCode } from './browser-code.ts';
import { missingClientModules } from './client-modules.ts';

// Runs after `next build`, from apps/web. An incomplete build is deleted and the command fails, so
// it can never be served. `build` in apps/web/package.json then builds once more from nothing; a
// second incomplete build stops the deploy, which leaves the running version up.

const folder = '.next';
const { pages, references, unread, missing } = missingClientModules(folder);

// Next.js changing how it writes a build must not turn this check off without a word.
if (pages === 0 || references === 0) {
  process.stderr.write('Build check: no pages or client components were read. Update the check.\n');
  process.exitCode = 1;
} else if (missing.length > 0) {
  process.stderr.write('Build check: Next.js left client components out of this build:\n');
  for (const { page, module } of missing) process.stderr.write(`  ${page}: ${module}\n`);
  rmSync(folder, { recursive: true, force: true });
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Build check: all ${String(references)} client components of ${String(pages)} pages are there.\n`,
  );
}

if (unread > 0) {
  process.stderr.write(
    `Build check: ${String(unread)} client components could not be read, so they were not checked.\n`,
  );
}

// Building again would not help: a form imports a list's codes. Say which list, and stop.
const lists = listsInBrowserCode(folder);
if (lists.length > 0) {
  process.stderr.write(
    `Build check: these standards lists would go to every browser: ${lists.join(', ')}.\n`,
  );
  process.exitCode = 1;
}
