import { join } from 'node:path';
import type { Locale } from '@thp/i18n';
import type { Media } from './make-video.ts';
import type { Manifest } from './manifest.ts';
import { thumbArgs } from './render.ts';
import { framePath, thumbPath } from './script.ts';

/** Makes a small copy of every screen, for the scenes that show many at once. */
export async function makeThumbs(
  media: Pick<Media, 'run'>,
  framesDir: string,
  locale: Locale,
  steps: Manifest['steps'],
): Promise<void> {
  for (const { id } of steps) {
    await media.run(
      thumbArgs(join(framesDir, framePath(locale, id)), join(framesDir, thumbPath(locale, id))),
    );
  }
}
