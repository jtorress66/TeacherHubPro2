import type { Page } from '@playwright/test';

/** What speech-to-text hears. */
export const spokenWords = 'Because the Earth turns';

/**
 * Stands in for the browser's voices: read-aloud lights up the first piece it is asked to say and
 * keeps what it said in `window.spoken`; speech-to-text "hears" a fixed sentence.
 */
export async function fakeVoices(page: Page): Promise<void> {
  await page.addInitScript((heard) => {
    const spoken: string[] = [];
    const define = (name: string, value: unknown) => {
      Object.defineProperty(window, name, { value, configurable: true });
    };
    define('spoken', spoken);
    define(
      'SpeechSynthesisUtterance',
      class {
        lang = '';
        rate = 1;
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        constructor(readonly text: string) {}
      },
    );
    define('speechSynthesis', {
      speak: (utterance: { text: string; onstart: (() => void) | null }) => {
        spoken.push(utterance.text);
        if (spoken.length === 1) utterance.onstart?.();
      },
      cancel: () => undefined,
    });
    define(
      'SpeechRecognition',
      class {
        lang = '';
        interimResults = false;
        continuous = false;
        onresult: ((event: unknown) => void) | null = null;
        onerror: (() => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          setTimeout(() => {
            this.onresult?.({ results: [[{ transcript: heard }]] });
            this.onend?.();
          }, 10);
        }
        stop() {
          this.onend?.();
        }
      },
    );
  }, spokenWords);
}

/** Everything read-aloud was asked to say on the page, in order. */
export const spokenBy = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as { spoken: string[] }).spoken);
