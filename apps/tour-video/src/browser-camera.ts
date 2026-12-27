import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import type { Camera } from './make-video.ts';
import { encodeArgs, filmFps, shares } from './render.ts';

const stage = 'http://stage.test/';
const require = createRequire(import.meta.url);
const logo = fileURLToPath(new URL('../../web/public/brand/logo-mark.png', import.meta.url));

/** The file behind an address on the stage: a font, the logo, or a picture in the frames folder. */
function fileFor(path: string, framesDir: string): string {
  if (path === 'logo.png') return logo;
  if (!path.startsWith('fonts/')) return join(framesDir, path);
  const name = path.slice('fonts/'.length);
  const family = name.startsWith('manrope')
    ? '@fontsource-variable/manrope'
    : '@fontsource/playfair-display';
  return join(dirname(require.resolve(`${family}/package.json`)), 'files', name);
}

/**
 * Films a page moment by moment in a real browser: each picture is drawn at its exact time, so
 * the film is smooth however long a picture takes to draw. Several cameras share the work.
 */
export class BrowserCamera implements Camera {
  constructor(
    private readonly framesDir: string,
    private readonly ffmpeg: string,
    private readonly cameras: number,
  ) {}

  async film(
    page: (from: number, to: number) => string,
    seconds: number,
    folder: string,
  ): Promise<readonly string[]> {
    await mkdir(folder, { recursive: true });
    const browser = await chromium.launch();
    try {
      return await Promise.all(
        shares(Math.round(seconds * filmFps), this.cameras).map(async (share, index) => {
          const part = join(folder, `part-${String(index).padStart(2, '0')}.mp4`);
          const html = page(share.from / filmFps, share.to / filmFps);
          await this.record(await this.open(browser, html), share, part);
          return part;
        }),
      );
    } finally {
      await browser.close();
    }
  }

  private async open(browser: Browser, html: string): Promise<Page> {
    // 1280 × 720 at 1.5× is 1920 × 1080.
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1.5,
    });
    await page.route(`${stage}**`, async (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname.slice(1));
      if (path === '') return route.fulfill({ body: html, contentType: 'text/html' });
      return route.fulfill({ body: await readFile(fileFor(path, this.framesDir)) });
    });
    await page.goto(stage);
    // A picture that is missing stops the film here, not halfway through.
    await page.evaluate('window.ready');
    return page;
  }

  private async record(
    page: Page,
    share: { readonly from: number; readonly to: number },
    part: string,
  ): Promise<void> {
    const encoder = spawn(
      this.ffmpeg,
      ['-hide_banner', '-loglevel', 'error', ...encodeArgs(part)],
      {
        stdio: ['pipe', 'ignore', 'pipe'],
      },
    );
    let report = '';
    encoder.stderr.on('data', (chunk: Buffer) => (report += chunk.toString()));
    const finished = once(encoder, 'close');
    const client = await page.context().newCDPSession(page);
    for (let frame = share.from; frame < share.to; frame += 1) {
      await page.evaluate(`window.seek(${String(frame / filmFps)})`);
      const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain');
    }
    encoder.stdin.end();
    const [code] = (await finished) as [number | null];
    if (code !== 0) throw new Error(`ffmpeg failed on ${part}: ${report.slice(-2000)}`);
    await page.close();
  }
}
