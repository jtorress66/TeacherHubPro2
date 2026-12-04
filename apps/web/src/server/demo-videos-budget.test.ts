import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tourSteps } from './demo-tour.ts';
import { videoRunBudget, type VideoWorkflowLimits } from './demo-videos-budget.ts';

// The narrated demo videos cost money (Claude and OpenAI's voice). A run that hits GitHub's time
// limit is stopped and throws that money away, so this check fails on an ordinary push, before
// anyone can start a paid run that would not fit.

const workflow = readFileSync(
  new URL('../../../../.github/workflows/demo-videos.yml', import.meta.url),
  'utf8',
);

/** The `timeout-minutes` right after a line holding `marker`. */
function minutesAfter(marker: string): number {
  const start = workflow.indexOf(marker);
  if (start < 0) throw new Error(`demo-videos.yml has no "${marker}"`);
  const found = /timeout-minutes:\s*(\d+)/u.exec(workflow.slice(start));
  if (found?.[1] === undefined) throw new Error(`no time limit after "${marker}"`);
  return Number(found[1]);
}

const limits: VideoWorkflowLimits = {
  job: minutesAfter('name: Make the demo videos ('),
  capture: minutesAfter('name: Capture the tour'),
  make: minutesAfter('name: Make the videos'),
};

describe('the demo video run fits its time limits', () => {
  it('makes one language per machine, so the languages never add up against one limit', () => {
    expect(workflow).toMatch(/TOUR_LOCALES: \$\{\{ matrix\.locale \}\}/u);
    expect(workflow).toMatch(/fail-fast: false/u);
  });

  it('leaves at least twice the expected time for the current tour', () => {
    const budget = videoRunBudget(tourSteps.length, limits);
    expect(budget.problems).toEqual([]);
  });

  it('saves and publishes a language’s finished work even when a later step runs out of time', () => {
    // A step's own limit fails just that step; the job's limit would cancel the saving steps too.
    expect(limits.capture + limits.make).toBeLessThan(limits.job);
    for (const step of [
      'Publish the finished videos',
      'name: demo-videos-',
      'name: tour-screenshots-',
    ]) {
      const at = workflow.indexOf(step);
      expect(at, step).toBeGreaterThan(workflow.indexOf('name: Make the videos'));
      expect(workflow.slice(Math.max(0, at - 160), at + 160), step).toMatch(/if: always\(\)/u);
    }
  });

  it('refuses a tour that has grown past what the limits allow', () => {
    const grown = videoRunBudget(400, limits);
    expect(grown.problems.length).toBeGreaterThan(0);
  });
});

describe('the video run budget', () => {
  const roomy: VideoWorkflowLimits = { job: 100, capture: 35, make: 45 };

  it('expects about 15 seconds a step to capture (twice, with a retry) and 25 to narrate', () => {
    const budget = videoRunBudget(52, roomy);
    expect(budget.captureMinutes).toBe(26);
    expect(budget.makeMinutes).toBe(22);
    expect(budget.problems).toEqual([]);
  });

  it('names each limit that is too tight', () => {
    expect(videoRunBudget(52, { job: 100, capture: 20, make: 45 }).problems).toEqual([
      'capture: 26 min expected, limit 20',
    ]);
    expect(videoRunBudget(52, { job: 100, capture: 35, make: 30 }).problems).toEqual([
      'make: 22 min expected (44 with a margin), limit 30',
    ]);
    expect(videoRunBudget(52, { job: 90, capture: 35, make: 45 }).problems).toEqual([
      'job: steps may use 80 min of 90 (setup and saving need 15 more)',
    ]);
  });
});
