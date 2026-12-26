import { describe, expect, it } from 'vitest';
import type { ClassId, PresentationId, SchoolId, UserId } from '../shared/ids.ts';
import {
  createPresentation,
  presentationSummary,
  updatePresentation,
  type Presentation,
} from './presentation.ts';
import { maxPresentationStandards, setPresentationStandards } from './presentation-standards.ts';

const created = new Date('2026-12-01T12:00:00Z');
const later = new Date('2026-12-26T12:00:00Z');
const math = 'class-math' as ClassId;
const slides = [{ layout: 'title', title: 'Fractions' }];

function deck(): Presentation {
  const made = createPresentation({
    id: 'p1' as PresentationId,
    schoolId: 's1' as SchoolId,
    teacherId: 't1' as UserId,
    name: 'Fractions',
    slides,
    now: created,
  });
  if (!made.ok) throw new Error('no deck');
  return made.value;
}

describe('a presentation’s standards and classes', () => {
  it('starts with none: nothing is guessed', () => {
    expect(deck()).toMatchObject({ standards: [], classIds: [] });
  });

  it('keeps what the teacher chose, tidy and once each', () => {
    const set = setPresentationStandards(
      deck(),
      { standards: [' 4.N.1.1 ', '4.N.1.1', '', 'OWN.2'], classIds: [math, math] },
      later,
    );
    expect(set).toMatchObject({
      ok: true,
      value: { standards: ['4.N.1.1', 'OWN.2'], classIds: [math], updatedAt: later },
    });
  });

  it('refuses codes with spaces inside, or too many', () => {
    const ask = (standards: string[]) =>
      setPresentationStandards(deck(), { standards, classIds: [] }, later);
    expect(ask(['two words'])).toMatchObject({ error: { field: 'standards' } });
    const many = Array.from({ length: maxPresentationStandards + 1 }, (_, i) => `S.${String(i)}`);
    expect(ask(many)).toMatchObject({ error: { field: 'standards', code: 'out_of_range' } });
    expect(ask(many.slice(1)).ok).toBe(true);
  });

  it('keeps them when the slides change, and in the list', () => {
    const set = setPresentationStandards(
      deck(),
      { standards: ['4.N.1.1'], classIds: [math] },
      later,
    );
    if (!set.ok) throw new Error('refused');
    const kept = { standards: ['4.N.1.1'], classIds: [math] };
    expect(updatePresentation(set.value, { name: 'New name', slides }, later)).toMatchObject({
      ok: true,
      value: { name: 'New name', ...kept },
    });
    expect(presentationSummary(set.value)).toMatchObject(kept);
  });
});
