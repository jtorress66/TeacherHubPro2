import { join } from 'node:path';
import { expect, it } from 'vitest';
import { makeThumbs } from './thumbs.ts';

it('makes a small copy of every screen of a language', async () => {
  const runs: (readonly string[])[] = [];
  const media = {
    run: (args: readonly string[]) => {
      runs.push(args);
      return Promise.resolve();
    },
  };
  const step = { chapter: 'live', device: 'desktop' as const, focus: null };
  await makeThumbs(media, 'work', 'es', [
    { ...step, id: 'liveLobby' },
    { ...step, id: 'liveReveal' },
  ]);
  expect(runs.map((args) => args.at(-1))).toEqual([
    join('work', 'thumbs/es/liveLobby.jpg'),
    join('work', 'thumbs/es/liveReveal.jpg'),
  ]);
});
