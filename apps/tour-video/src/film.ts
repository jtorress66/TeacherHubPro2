import { leadSeconds, sceneSeconds } from './timeline.ts';

/** A scene on the film's timeline. */
export interface FilmScene {
  readonly html: string;
  readonly start: number;
  readonly seconds: number;
}

/** Lays scenes end to end, each as long as its narration needs. */
export function layOut<T extends { readonly speech: number }>(
  scenes: readonly T[],
): readonly (T & { readonly start: number; readonly seconds: number })[] {
  let at = 0;
  return scenes.map((scene) => {
    const start = Number(at.toFixed(3));
    const seconds = Number(sceneSeconds(scene.speech).toFixed(2));
    at += seconds;
    return { ...scene, start, seconds };
  });
}

/** When a scene's voice begins, on the film's timeline. */
export const voiceAt = (scene: { readonly start: number }): number =>
  Number((scene.start + leadSeconds).toFixed(3));
