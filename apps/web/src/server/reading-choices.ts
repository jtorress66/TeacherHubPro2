import type { DisplayChoices } from '@thp/domain';

/** The letters a student reads in: the app's own, Atkinson Hyperlegible, or OpenDyslexic. */
export type FontChoice = 'standard' | 'easy' | 'dyslexic';
const fonts: readonly FontChoice[] = ['standard', 'easy', 'dyslexic'];

/** How a student's pages look on their device. */
export interface ReadingChoices {
  readonly font: FontChoice;
  readonly largerText: boolean;
  readonly highContrast: boolean;
  readonly readingRuler: boolean;
  readonly slowerSpeech: boolean;
  readonly focusMode: boolean;
}

const switches = [
  'largerText',
  'highContrast',
  'readingRuler',
  'slowerSpeech',
  'focusMode',
] as const;

/** Where a device keeps a student's choices; nothing is sent to the server. */
export const readingChoicesKey = 'thp.readingTools';

/** The choices the teacher's supports start a student with. */
export const choicesFrom = (display: DisplayChoices): ReadingChoices => ({
  font: display.easyFont ? 'easy' : 'standard',
  largerText: display.largerText,
  highContrast: display.highContrast,
  readingRuler: display.readingRuler,
  slowerSpeech: display.slowerSpeech,
  focusMode: display.focusMode,
});

/** The classes that make the page look as chosen. */
export function readingClasses(choices: ReadingChoices): string {
  return [
    'reading-tools',
    ...(choices.font === 'standard' ? [] : [`rt-font-${choices.font}`]),
    ...(choices.largerText ? ['rt-large'] : []),
    ...(choices.highContrast ? ['rt-contrast'] : []),
    ...(choices.readingRuler ? ['rt-ruler'] : []),
    ...(choices.focusMode ? ['rt-focus'] : []),
  ].join(' ');
}

/** How fast read-aloud speaks. */
export const speechRate = (choices: ReadingChoices): number => (choices.slowerSpeech ? 0.75 : 1);

export const storedChoices = (choices: ReadingChoices): string => JSON.stringify(choices);

/** The choices a device saved, or the teacher's when there are none or they cannot be read. */
export function readStoredChoices(raw: string | null, fallback: ReadingChoices): ReadingChoices {
  if (raw === null) return fallback;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fallback;
  }
  if (typeof parsed !== 'object' || parsed === null) return fallback;
  const saved = parsed as Record<string, unknown>;
  if (!fonts.includes(saved.font as FontChoice)) return fallback;
  if (!switches.every((key) => typeof saved[key] === 'boolean')) return fallback;
  return {
    font: saved.font as FontChoice,
    largerText: saved.largerText as boolean,
    highContrast: saved.highContrast as boolean,
    readingRuler: saved.readingRuler as boolean,
    slowerSpeech: saved.slowerSpeech as boolean,
    focusMode: saved.focusMode as boolean,
  };
}

export interface ChoicesStore {
  read(fallback: ReadingChoices): ReadingChoices;
  save(choices: ReadingChoices): void;
  clear(): void;
}

/** A device's storage under one key. Where the browser refuses storage, nothing is kept. */
export function choicesStore(
  storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  key: string,
): ChoicesStore {
  const attempt = <T>(run: () => T, otherwise: T): T => {
    try {
      return run();
    } catch {
      return otherwise;
    }
  };
  return {
    read: (fallback) =>
      readStoredChoices(
        attempt(() => storage().getItem(key), null),
        fallback,
      ),
    save: (choices) => {
      attempt(() => {
        storage().setItem(key, storedChoices(choices));
      }, undefined);
    },
    clear: () => {
      attempt(() => {
        storage().removeItem(key);
      }, undefined);
    },
  };
}
