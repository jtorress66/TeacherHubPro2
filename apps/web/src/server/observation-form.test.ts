import { describe, expect, it } from 'vitest';
import { observationInput } from './observation-form.ts';

const form = (entries: readonly [string, string][]) => {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
};

describe('the observation form', () => {
  it('reads everything tapped and the optional parts', () => {
    expect(
      observationInput(
        form([
          ['seenOn', '2026-12-22'],
          ['sightings', 'loses_place'],
          ['sightings', 'forgets_steps'],
          ['setting', 'small_group'],
          ['detail', 'Page 4'],
          ['tried', 'breaks'],
          ['helped', 'some'],
          ['observationId', 'obs-1'],
        ]),
      ),
    ).toEqual({
      seenOn: '2026-12-22',
      sightings: ['loses_place', 'forgets_steps'],
      setting: 'small_group',
      detail: 'Page 4',
      tried: 'breaks',
      helped: 'some',
      observationId: 'obs-1',
    });
  });

  it('leaves out the entry’s id for a new one', () => {
    const input = observationInput(form([['observationId', '']]));
    expect(input).not.toHaveProperty('observationId');
    expect(input).toMatchObject({ seenOn: '', sightings: [] });
  });
});
