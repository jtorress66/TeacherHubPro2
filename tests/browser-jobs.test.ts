import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const folder = new URL('../.github/workflows/', import.meta.url);
const workflows = readdirSync(folder)
  .filter((name) => name.endsWith('.yml'))
  .map((name) => ({ name, text: readFileSync(new URL(name, folder), 'utf8') }));

/** Each job's id and text: a job starts at a two-space-indented `id:` line under `jobs:`. */
function jobs(text: string): { id: string; body: string }[] {
  const section = text.slice(text.indexOf('\njobs:'));
  return section
    .split(/\n(?= {2}[\w-]+:\n)/u)
    .slice(1)
    .map((body) => ({ id: /^ {2}([\w-]+):/u.exec(body)?.[1] ?? '', body }));
}

const browserJobs = workflows.flatMap(({ name, text }) =>
  jobs(text)
    .filter((job) => job.body.includes('playwright install'))
    .map((job) => ({ label: `${name} › ${job.id}`, body: job.body })),
);

// On 2026-12-10 GitHub's newest ubuntu-26.04 image dropped fonts that `playwright install
// --with-deps` asks for, and browser jobs failed before running a test. Jobs that install a
// browser stay on an Ubuntu Playwright supports until it supports 26.04.
describe('GitHub jobs that install a browser', () => {
  it('are found in the workflows', () => {
    expect(browserJobs.length).toBeGreaterThanOrEqual(5);
  });

  // One machine took 35 minutes, so one bad test cost the whole wait again. Four share the specs,
  // each with its own database, and only the one that failed has to run again.
  it('share the E2E tests between four machines that do not stop each other', () => {
    const e2e = browserJobs.find((job) => job.label === 'ci.yml › e2e')?.body ?? '';
    expect(e2e).toContain('fail-fast: false');
    expect(e2e).toContain('shard: [1, 2, 3, 4]');
    expect(e2e).toContain('--shard=${{ matrix.shard }}/4');
    expect(e2e).toContain('playwright-report-${{ matrix.shard }}');
  });

  it('run on Ubuntu 24.04, not whatever is latest', () => {
    for (const job of browserJobs) {
      expect(job.body, job.label).toMatch(/runs-on: ubuntu-24\.04\n/u);
    }
  });
});
