import { describe, expect, it } from 'vitest';
import { parsePublishConfig } from './publish-config.ts';

describe('parsePublishConfig', () => {
  it('needs the zone password and a folder name for this run', () => {
    expect(parsePublishConfig({ TOUR_PUBLISH_FOLDER: '1' })).toEqual({
      ok: false,
      error: 'Set BUNNY_STORAGE_PASSWORD (a GitHub secret) to publish the videos.',
    });
    expect(parsePublishConfig({ BUNNY_STORAGE_PASSWORD: 'p' })).toEqual({
      ok: false,
      error: 'Set TOUR_PUBLISH_FOLDER to a name for this set of videos (the run number).',
    });
  });

  it('publishes every language to the New York zone by default', () => {
    expect(
      parsePublishConfig({ BUNNY_STORAGE_PASSWORD: ' p ', TOUR_PUBLISH_FOLDER: '42' }),
    ).toEqual({
      ok: true,
      value: {
        outDir: 'tour-work/videos',
        folder: '42',
        locales: ['en', 'es', 'fr', 'pt', 'de', 'it', 'zh'],
        storage: { host: 'ny.storage.bunnycdn.com', zone: 'teacherhubpro-videos', password: 'p' },
      },
    });
  });

  it('can publish some languages from another folder, and refuses unknown languages', () => {
    const config = parsePublishConfig({
      BUNNY_STORAGE_PASSWORD: 'p',
      TOUR_PUBLISH_FOLDER: '42',
      TOUR_VIDEOS_OUT: 'videos',
      TOUR_LOCALES: 'en es',
    });
    expect(config.ok && config.value).toMatchObject({ outDir: 'videos', locales: ['en', 'es'] });
    expect(
      parsePublishConfig({
        BUNNY_STORAGE_PASSWORD: 'p',
        TOUR_PUBLISH_FOLDER: '4',
        TOUR_LOCALES: 'xx',
      }),
    ).toEqual({ ok: false, error: 'TOUR_LOCALES has unknown languages: xx.' });
  });

  it('refuses a folder name that could leave its language folder', () => {
    expect(
      parsePublishConfig({ BUNNY_STORAGE_PASSWORD: 'p', TOUR_PUBLISH_FOLDER: '../x' }),
    ).toEqual({
      ok: false,
      error: 'TOUR_PUBLISH_FOLDER may hold only letters, digits and dashes.',
    });
  });
});
