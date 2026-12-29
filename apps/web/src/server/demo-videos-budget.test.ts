import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tourChapters, tourSteps } from './demo-tour.ts';
import { videoRunBudget, type VideoWorkflowLimits } from './demo-videos-budget.ts';

// Recording the narrated demo videos costs money (Claude and OpenAI's voice). A paid step that
// hits its time limit throws that money away, so this check fails on an ordinary push, before
// anyone can start a paid run that would not fit.

const workflow = readFileSync(
  new URL('../../../../.github/workflows/demo-videos.yml', import.meta.url),
  'utf8',
);
const place = (marker: string): number => {
  const start = workflow.indexOf(marker);
  if (start < 0) throw new Error(`demo-videos.yml has no "${marker}"`);
  return start;
};

/** The `timeout-minutes` right after a line holding `marker`. */
function minutesAfter(marker: string): number {
  const found = /timeout-minutes:\s*(\d+)/u.exec(workflow.slice(place(marker)));
  if (found?.[1] === undefined) throw new Error(`no time limit after "${marker}"`);
  return Number(found[1]);
}

const limits: VideoWorkflowLimits = {
  record: minutesAfter('name: Record the app and the voice ('),
  capture: minutesAfter('name: Capture the tour'),
  speak: minutesAfter('name: Say every line'),
  film: minutesAfter('name: Make the videos'),
};
/** What each filming machine makes. */
const parts = [...workflow.matchAll(/^ +only: (.+)$/gmu)].map((m) => (m[1] ?? '').split(' '));
const stepsIn = (part: readonly string[]): number =>
  tourSteps.filter((step) => part.includes('full') || part.includes(`chapter-${step.chapter}`))
    .length;

describe('the demo video run', () => {
  it('leaves time to spare for the current tour', () => {
    const filmed = Math.max(...parts.map(stepsIn));
    expect(videoRunBudget(tourSteps.length, filmed, limits).problems).toEqual([]);
  });

  it('films the overview, every chapter and the full tour, each once', () => {
    const wanted = ['overview', ...tourChapters.map((chapter) => `chapter-${chapter.id}`), 'full'];
    expect(parts.flat().sort()).toEqual(wanted.sort());
  });

  it('records one language per machine, and none stops the others', () => {
    expect(workflow).toMatch(/TOUR_LOCALES: \$\{\{ matrix\.locale \}\}/u);
    expect(workflow.match(/fail-fast: false/gu)).toHaveLength(5);
  });

  it('saves what was paid for before any filming, even when a step fails', () => {
    const saved = place('name: Save what was paid for');
    expect(saved).toBeGreaterThan(place('name: Say every line'));
    expect(saved).toBeLessThan(place('name: Film ('));
    expect(workflow.slice(saved, saved + 200)).toMatch(/if: always\(\)/u);
  });

  it('says only changed lines from an earlier run, without paying to record the app again', () => {
    const again = workflow.slice(place('name: Say the changed lines'), place('name: Film ('));
    expect(again).toContain('run-id: ${{ inputs.material_run }}');
    expect(again).toContain('pnpm --filter @thp/tour-video speak');
    expect(again).not.toMatch(/ANTHROPIC_API_KEY|tour:capture/u);
    expect(again).toContain('name: tour-material-${{ matrix.locale }}');
  });

  it('adds a new chapter to an earlier run, recording and saying only what is new', () => {
    const add = workflow.slice(
      place('name: Add the new chapters'),
      place('name: Say the changed lines'),
    );
    const steps = [
      'run-id: ${{ inputs.material_run }}',
      'name: Check the earlier recording is all here',
      'run: pnpm tour:capture',
      'pnpm --filter @thp/tour-video speak',
      'name: tour-material-${{ matrix.locale }}',
    ].map((step) => add.lastIndexOf(step));
    expect(steps).not.toContain(-1);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(add).toContain('TOUR_CHAPTERS: ${{ inputs.new_chapters }}');
    expect(add.match(/if: always\(\)/gu)).toHaveLength(2);
  });

  it('gives the filming machines no key, so filming again can never cost money', () => {
    const filming = workflow.slice(place('name: Film ('));
    expect(filming).toContain('TTS_PROVIDER: saved');
    expect(filming).not.toMatch(/OPENAI_API_KEY|ANTHROPIC_API_KEY/u);
  });
});

describe('the video run budget', () => {
  const roomy: VideoWorkflowLimits = { record: 100, capture: 55, speak: 20, film: 200 };

  it('expects time for each stage of a tour', () => {
    expect(videoRunBudget(80, 30, roomy)).toEqual({
      captureMinutes: 40,
      speakMinutes: 8,
      filmMinutes: 40,
      problems: [],
    });
  });

  it('names each limit that is too tight', () => {
    expect(videoRunBudget(400, 30, roomy).problems).toEqual([
      'capture: 200 min needed, limit 55',
      'speak: 80 min needed, limit 20',
    ]);
    expect(videoRunBudget(80, 90, roomy).problems).toEqual(['film: 240 min needed, limit 200']);
    expect(videoRunBudget(80, 30, { ...roomy, record: 80 }).problems).toEqual([
      'record: 90 min needed, limit 80',
    ]);
  });
});
