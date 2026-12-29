import { describe, expect, it } from 'vitest';
import { tourChapters, tourSteps, type TourStepId } from './demo-tour.ts';
import { tourManifest, type FrameEntry } from './tour-manifest.ts';

const tour = { chapters: tourChapters, steps: tourSteps };
const screen = (id: TourStepId, x: number): FrameEntry => ({
  id,
  device: 'desktop',
  focus: { x, y: 0, width: 10, height: 10 },
});
const taken = (ids: readonly TourStepId[], x: number) =>
  new Map(ids.map((id) => [id, screen(id, x)]));
const all = tourSteps.map((step) => step.id);
const courses = tourSteps.filter((step) => step.chapter === 'courses').map((step) => step.id);
const others = all.filter((id) => !courses.includes(id));

describe('the list of recorded screens', () => {
  it('adds a new chapter to an earlier recording, which stays as it was', () => {
    const earlier = {
      steps: others.map((id) => ({ ...screen(id, 1), chapter: 'an old place' })),
    };
    const made = tourManifest('en', tour, taken(courses, 2), earlier);
    if ('missing' in made) throw new Error('nothing is missing');
    expect(made.steps.map((step) => step.id)).toEqual(all);
    expect(made.steps.map((step) => step.chapter)).toEqual(tourSteps.map((s) => s.chapter));
    expect(made.steps.filter((step) => step.focus?.x === 2).map((step) => step.id)).toEqual(
      courses,
    );
    expect(made.chapters.at(-1)?.id).toBe('courses');
  });

  it('takes a new screen over the earlier one', () => {
    const earlier = { steps: all.map((id) => ({ ...screen(id, 1), chapter: 'x' })) };
    const made = tourManifest('en', tour, taken(['attendance'], 2), earlier);
    if ('missing' in made) throw new Error('nothing is missing');
    expect(made.steps.find((step) => step.id === 'attendance')?.focus?.x).toBe(2);
  });

  it('names the screens nobody recorded', () => {
    expect(tourManifest('en', tour, taken(others, 1), null)).toEqual({ missing: courses });
  });
});
