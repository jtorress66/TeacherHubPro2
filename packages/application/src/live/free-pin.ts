import { pinFromSeed } from '@thp/domain';
import type { LessonSessionRepository, LiveSessionRepository, SeedSource } from '@thp/ports';

const pinAttempts = 20;

export interface PinDeps {
  readonly seeds: SeedSource;
  readonly liveSessions: LiveSessionRepository;
  readonly lessonSessions: LessonSessionRepository;
}

/**
 * A PIN no open game or lesson is using, so a student's PIN always leads to one place; null
 * after many tries.
 */
export async function freePin(deps: PinDeps): Promise<string | null> {
  for (let attempt = 0; attempt < pinAttempts; attempt += 1) {
    const pin = pinFromSeed(deps.seeds.next());
    const game = await deps.liveSessions.findOpenByPin(pin);
    const lesson = game === null ? await deps.lessonSessions.findOpenByPin(pin) : null;
    if (game === null && lesson === null) return pin;
  }
  return null;
}
