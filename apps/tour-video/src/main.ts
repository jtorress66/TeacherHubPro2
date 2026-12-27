import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { trialDays } from '@thp/domain';
import { parseVideoConfig } from './config.ts';
import { videoContainer } from './container.ts';
import { makeVideo, speakLines, type MadeVideo, type VideoProblem } from './make-video.ts';
import { manifestSchema } from './manifest.ts';
import { manifestPath, splitReady } from './ready.ts';
import { planVideos } from './script.ts';
import { makeThumbs } from './thumbs.ts';
import { chapterList } from './timeline.ts';

// `pnpm --filter @thp/tour-video make`: turns the frames from `TOUR_FRAMES=… pnpm tour:capture`
// into narrated, scored and captioned films, one overview, one per chapter and the full tour, per language.
// `speak` only says and saves the lines (the part that costs money), so the filming that follows
// can be done again for free.

const config = parseVideoConfig(process.env);
if (!config.ok) {
  console.error(config.error);
  process.exit(1);
}
const settings = config.value;
const speakOnly = process.argv[2] === 'speak';
const deps = {
  ...videoContainer(settings),
  outDir: settings.outDir,
  paced: settings.voice.provider === 'local',
};

const voices = {
  local: 'Silent preview (no voice service is called).',
  saved: 'Using only lines already spoken (no voice service is called).',
  openai: `Narrating with OpenAI, voice "${settings.voiceName}". Lines already spoken are reused.`,
};
console.log(voices[settings.voice.provider]);

const { ready, missing } = await splitReady(
  settings.locales,
  (path) =>
    access(path).then(
      () => true,
      () => false,
    ),
  settings.framesDir,
);
if (missing.length > 0) {
  console.error(`No finished capture for: ${missing.join(', ')}. Making the others.`);
}

function stop(locale: string, id: string, problem: VideoProblem): never {
  const { scene, reason } = problem;
  console.error(`${locale} ${id}: the voice failed on scene ${String(scene)} (${reason}).`);
  process.exit(1);
}

for (const locale of ready) {
  const raw = await readFile(manifestPath(settings.framesDir, locale), 'utf8');
  const manifest = manifestSchema.parse(JSON.parse(raw));
  const plans = planVideos(manifest, locale, trialDays).filter(
    (plan) => settings.only.length === 0 || settings.only.includes(plan.id),
  );
  if (speakOnly) {
    for (const plan of plans) {
      const spoken = await speakLines(deps, plan, locale);
      if (!spoken.ok) stop(locale, plan.id, spoken.error);
    }
    console.log(`${locale}: every line is spoken and saved`);
    continue;
  }
  await makeThumbs(deps.media, settings.framesDir, locale, manifest.steps);
  const made: (MadeVideo & { readonly description: string })[] = [];
  for (const plan of plans) {
    const started = Date.now();
    const video = await makeVideo(deps, plan, locale);
    if (!video.ok) stop(locale, plan.id, video.error);
    const description = plan.description + chapterList(video.value.chapters);
    made.push({ ...video.value, description });
    const minutes = ((Date.now() - started) / 60_000).toFixed(1);
    console.log(`${locale} ${plan.id}: ${String(video.value.seconds)} s (made in ${minutes} min)`);
  }
  // Several machines may each make some of a language's films: each writes its own list.
  const part = settings.only[0] === undefined ? '' : `-${settings.only[0]}`;
  await deps.files.write(
    join(settings.outDir, locale, `videos${part}.json`),
    `${JSON.stringify(made, null, 2)}\n`,
  );
}

// Every language that was asked for and could not be made fails the run, after the others.
if (missing.length > 0) process.exitCode = 1;
