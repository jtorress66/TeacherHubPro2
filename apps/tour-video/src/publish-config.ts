import { err, ok, type Result } from '@thp/domain';
import { isLocale, locales, type Locale } from '@thp/i18n';
import type { BunnySettings } from './bunny.ts';

export interface PublishConfig {
  readonly outDir: string;
  readonly folder: string;
  readonly locales: readonly Locale[];
  readonly storage: BunnySettings;
}

const list = (value: string | undefined): string[] =>
  (value ?? '').split(/[\s,]+/u).filter(Boolean);

/** Settings for `pnpm --filter @thp/tour-video publish-videos`. The zone name and region are not secret. */
export function parsePublishConfig(
  env: Readonly<Record<string, string | undefined>>,
): Result<PublishConfig, string> {
  const password = env.BUNNY_STORAGE_PASSWORD?.trim() ?? '';
  if (password === '') {
    return err('Set BUNNY_STORAGE_PASSWORD (a GitHub secret) to publish the videos.');
  }
  const folder = env.TOUR_PUBLISH_FOLDER?.trim() ?? '';
  if (folder === '') {
    return err('Set TOUR_PUBLISH_FOLDER to a name for this set of videos (the run number).');
  }
  if (!/^[A-Za-z0-9-]+$/u.test(folder)) {
    return err('TOUR_PUBLISH_FOLDER may hold only letters, digits and dashes.');
  }
  const chosen = list(env.TOUR_LOCALES);
  const unknown = chosen.filter((l) => !isLocale(l));
  if (unknown.length > 0) return err(`TOUR_LOCALES has unknown languages: ${unknown.join(', ')}.`);
  const out = env.TOUR_VIDEOS_OUT?.trim() ?? '';
  return ok({
    outDir: out === '' ? 'tour-work/videos' : out,
    folder,
    locales: chosen.length === 0 ? [...locales] : chosen.filter(isLocale),
    storage: { host: 'ny.storage.bunnycdn.com', zone: 'teacherhubpro-videos', password },
  });
}
