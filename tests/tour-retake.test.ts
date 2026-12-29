import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(new URL('../.github/workflows/tour.yml', import.meta.url), 'utf8');
const config = readFileSync(
  new URL('../apps/web/playwright.tour.config.ts', import.meta.url),
  'utf8',
);

/** The `if:` line of the upload step that saves this artifact, or '' when it has none. */
function uploadCondition(artifact: string): string {
  const steps = workflow.split(/\n(?= {6}- )/u);
  const step = steps.find((s) => s.includes(`name: ${artifact}`)) ?? '';
  return /^ {8}if: (.+)$/mu.exec(step)?.[1] ?? '';
}

// On 2026-12-15 a paid retake failed in every language, retried each one and ran out of time:
// GitHub cancelled it, and nothing it had taken or learnt was saved.
describe('the paid tour retake', () => {
  it('saves the screenshots it took even when it fails or runs out of time', () => {
    expect(uploadCondition('tour-screenshots')).toBe('${{ always() }}');
  });

  it('saves the failure report even when it runs out of time', () => {
    expect(uploadCondition('tour-report')).toBe('${{ always() }}');
  });

  it('can take one chapter again, so a new screen does not pay for the whole tour', () => {
    expect(workflow).toContain('TOUR_CHAPTERS: ${{ inputs.chapters }}');
  });

  it('has what real illustrations need, and stops before paying when it does not', () => {
    expect(workflow).toContain('OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}');
    expect(workflow).toContain("env.ANTHROPIC_API_KEY == '' || env.OPENAI_API_KEY == ''");
    expect(config).toContain("PICTURE_PROVIDER: 'openai'");
  });

  it('does not pay to retry a language with real Claude, and stops when two languages fail', () => {
    expect(config).toMatch(/retries: claude \? 0 : 1,/u);
    expect(config).toMatch(/maxFailures: claude \? 2 : 0,/u);
  });
});
