// How long one language of the narrated demo videos takes, against the "Make demo videos"
// workflow's time limits. The figures are about twice what runs measured (2026-11/12: about
// 8 minutes to capture a language and 12 to narrate it, for a tour of about 50 steps), so a run
// that passes this check has room to spare. A run stopped by a time limit throws away paid work.

/** The workflow's limits, in minutes: the whole job, and the capture and narration steps. */
export interface VideoWorkflowLimits {
  readonly job: number;
  readonly capture: number;
  readonly make: number;
}

export interface VideoRunBudget {
  readonly captureMinutes: number;
  readonly makeMinutes: number;
  /** Every limit that is too tight; empty when the run fits. */
  readonly problems: readonly string[];
}

const captureSecondsPerStep = 15;
/** A language that fails its capture is retried once (playwright.tour.config.ts). */
const captureTries = 2;
const narrateSecondsPerStep = 25;
const narrateMargin = 2;
/** Machine setup, installing, publishing and saving the downloads. */
const otherMinutes = 15;

export function videoRunBudget(steps: number, limits: VideoWorkflowLimits): VideoRunBudget {
  const captureMinutes = Math.ceil((steps * captureSecondsPerStep * captureTries) / 60);
  const makeMinutes = Math.ceil((steps * narrateSecondsPerStep) / 60);
  const problems: string[] = [];
  if (captureMinutes > limits.capture) {
    problems.push(
      `capture: ${String(captureMinutes)} min expected, limit ${String(limits.capture)}`,
    );
  }
  if (makeMinutes * narrateMargin > limits.make) {
    problems.push(
      `make: ${String(makeMinutes)} min expected (${String(makeMinutes * narrateMargin)} with a margin), limit ${String(limits.make)}`,
    );
  }
  const stepLimits = limits.capture + limits.make;
  if (stepLimits + otherMinutes > limits.job) {
    problems.push(
      `job: steps may use ${String(stepLimits)} min of ${String(limits.job)} (setup and saving need ${String(otherMinutes)} more)`,
    );
  }
  return { captureMinutes, makeMinutes, problems };
}
