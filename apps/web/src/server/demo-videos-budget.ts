// How long one language of the narrated demo videos takes, against the "Make demo videos"
// workflow's time limits: first the paid recording (the app with real Claude, then the voice),
// then the free filming, which several machines share. The figures leave room above what runs
// measured, so a run that passes this check has time to spare. A paid step stopped by a time
// limit throws its money away.

/** The workflow's limits, in minutes. */
export interface VideoWorkflowLimits {
  /** The paid job, and its two steps. */
  readonly record: number;
  readonly capture: number;
  readonly speak: number;
  /** One machine's share of the filming. */
  readonly film: number;
}

export interface VideoRunBudget {
  readonly captureMinutes: number;
  readonly speakMinutes: number;
  readonly filmMinutes: number;
  /** Every limit that is too tight; empty when the run fits. */
  readonly problems: readonly string[];
}

const captureSecondsPerStep = 15;
const captureTries = 2;
/** A line takes a few seconds to say and fetch. */
const speakSecondsPerStep = 6;
/** About ten seconds of film a step, drawn at about four pictures a second. */
const filmSecondsPerStep = 80;
const margin = 2;
/** Machine setup, installing and saving the downloads. */
const otherMinutes = 15;

/** `steps` is the whole tour; `filmed` the most steps one machine films. */
export function videoRunBudget(
  steps: number,
  filmed: number,
  limits: VideoWorkflowLimits,
): VideoRunBudget {
  const captureMinutes = Math.ceil((steps * captureSecondsPerStep * captureTries) / 60);
  const speakMinutes = Math.ceil((steps * speakSecondsPerStep) / 60);
  const filmMinutes = Math.ceil((filmed * filmSecondsPerStep) / 60);
  const checks: readonly (readonly [string, number, number])[] = [
    ['capture', captureMinutes, limits.capture],
    ['speak', speakMinutes * margin, limits.speak],
    ['film', filmMinutes * margin, limits.film],
    ['record', limits.capture + limits.speak + otherMinutes, limits.record],
  ];
  return {
    captureMinutes,
    speakMinutes,
    filmMinutes,
    problems: checks
      .filter(([, needed, limit]) => needed > limit)
      .map(
        ([name, needed, limit]) => `${name}: ${String(needed)} min needed, limit ${String(limit)}`,
      ),
  };
}
