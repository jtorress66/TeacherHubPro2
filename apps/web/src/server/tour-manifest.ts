import type { TourChapter, TourDevice, TourStep, TourStepId } from './demo-tour.ts';

// What the video tool reads beside a language's recorded screens (apps/tour-video/src/manifest.ts).

/** A highlighted area of a screen, in its own CSS pixels. */
export interface FrameFocus {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** One recorded screen of the tour. */
export interface FrameEntry {
  readonly id: TourStepId;
  readonly device: TourDevice;
  readonly focus: FrameFocus | null;
}

export interface TourManifest {
  readonly locale: string;
  readonly chapters: readonly TourChapter[];
  readonly steps: readonly (FrameEntry & { readonly chapter: string })[];
}

/**
 * The whole tour's screens after recording some of them: the new ones, and those of an earlier
 * recording for the rest. Names the steps that are in neither, so no film is made with a gap.
 */
export function tourManifest(
  locale: string,
  tour: { readonly chapters: readonly TourChapter[]; readonly steps: readonly TourStep[] },
  taken: ReadonlyMap<TourStepId, FrameEntry>,
  earlier: Pick<TourManifest, 'steps'> | null,
): TourManifest | { readonly missing: readonly TourStepId[] } {
  const before = new Map(earlier?.steps.map((step) => [step.id, step]));
  const found = tour.steps.map(({ id, chapter }) => {
    const screen = taken.get(id) ?? before.get(id);
    return screen === undefined ? { missing: id } : { ...screen, chapter };
  });
  const missing = found.flatMap((step) => ('missing' in step ? [step.missing] : []));
  if (missing.length > 0) return { missing };
  const steps = found.flatMap((step) => ('missing' in step ? [] : [step]));
  return { locale, chapters: tour.chapters, steps };
}
