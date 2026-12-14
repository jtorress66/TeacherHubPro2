import { describe, expect, it } from 'vitest';
import { defaultGameModes } from '@thp/domain';
import { createTranslator, locales, type MessageKey } from '@thp/i18n';
import { tourSteps } from './demo-tour.ts';
import { guideKeys, guideSections, liveModeIds, modeRows, practisedModes } from './games-guide.ts';

describe('the games guide', () => {
  it('has every word it uses in every language', () => {
    for (const locale of locales) {
      const t = createTranslator(locale);
      for (const key of guideKeys()) {
        const full = `gamesGuide.${key}` as MessageKey;
        expect(t(full), `${locale}: ${full}`).not.toBe(full);
      }
    }
  });

  it('shows only pictures the product tour takes', () => {
    const taken = new Set<string>(tourSteps.map((step) => step.id));
    for (const section of guideSections) {
      for (const block of section.blocks) {
        if (block.kind === 'picture') expect(taken.has(block.step), block.step).toBe(true);
      }
    }
  });

  it('lists every game mode once, with what it plays', () => {
    expect(modeRows.map((row) => row.id)).toEqual(defaultGameModes.all().map((mode) => mode.id));
    for (const row of modeRows) expect(row.kind).toBe(defaultGameModes.get(row.id)?.kind);
  });

  it('marks practice and live only on real modes', () => {
    const ids = new Set<string>(defaultGameModes.all().map((mode) => mode.id));
    for (const id of [...practisedModes, ...liveModeIds]) expect(ids.has(id), id).toBe(true);
  });
});
