import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { BunnyStorage } from './bunny.ts';
import { DiskFiles } from './disk.ts';
import { FfmpegMedia } from './ffmpeg-media.ts';
import { parsePublishConfig } from './publish-config.ts';
import { publishLocale } from './publish.ts';

// `pnpm --filter @thp/tour-video publish-videos`: uploads the finished videos (with captions and
// posters) of every language that has them to the Bunny storage zone behind the /demo page.

const config = parsePublishConfig(process.env);
if (!config.ok) {
  console.error(config.error);
  process.exit(1);
}
if (ffmpegPath === null) throw new Error('ffmpeg-static has no binary for this platform.');
const settings = config.value;
const deps = {
  media: new FfmpegMedia(ffmpegPath),
  files: new DiskFiles(),
  uploader: new BunnyStorage(settings.storage, fetch, async (path) => readFile(path)),
  outDir: settings.outDir,
  folder: settings.folder,
};

const published: string[] = [];
for (const locale of settings.locales) {
  const list = join(settings.outDir, locale, 'videos.json');
  const found = await access(list).then(
    () => true,
    () => false,
  );
  if (!found) continue;
  published.push(await publishLocale(deps, locale));
  console.log(`${locale}: published`);
}
if (published.length === 0) {
  console.error(`No finished videos in ${settings.outDir}.`);
  process.exit(1);
}
// The folders to list in apps/web/src/server/demo-videos.ts so the /demo page plays them.
console.log(`Published: ${published.join(' ')}`);
