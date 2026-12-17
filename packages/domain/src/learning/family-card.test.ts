import { describe, expect, it } from 'vitest';
import type { ClassId, FamilyCardId, SchoolId } from '../shared/ids.ts';
import {
  checkFamilyCardContent,
  editCardTranslations,
  editFamilyCard,
  failCardTranslations,
  familyCardIn,
  familyCardLimits,
  finishCardTranslations,
  newFamilyCard,
  redraftFamilyCard,
  shareFamilyCard,
  startCardTranslations,
  stopSharingFamilyCard,
  type FamilyCard,
  type FamilyCardContent,
} from './family-card.ts';

const content: FamilyCardContent = {
  title: 'Comparing fractions',
  meaning: 'Your child is learning to tell which of two fractions is bigger.',
  steps: ['Cut a sandwich into 4 and another into 8.', 'Ask: is 3/4 or 3/8 more to eat?'],
  minutes: 10,
};

const monday = new Date('2026-12-14T15:00:00Z');
const tuesday = new Date('2026-12-15T15:00:00Z');

const card = (): FamilyCard =>
  newFamilyCard(
    {
      id: 'card-1' as FamilyCardId,
      schoolId: 'school-1' as SchoolId,
      classId: 'class-1' as ClassId,
      standard: 'CCSS.Math.Content.4.NF.A.2',
      language: 'en',
    },
    content,
    monday,
  );

const translated = (base: FamilyCard = card()): FamilyCard => {
  const started = startCardTranslations(base, ['es']);
  if (!started.ok) throw new Error('could not start');
  return finishCardTranslations(started.value, base, [
    {
      language: 'es',
      title: 'Comparar fracciones',
      meaning: 'Su hijo aprende a saber cuál de dos fracciones es mayor.',
      steps: ['Corten un sándwich en 4 y otro en 8.', 'Pregunte: ¿qué es más, 3/4 o 3/8?'],
    },
  ]);
};

describe('a family card', () => {
  it('starts as a draft families cannot see, with no translations', () => {
    expect(card()).toMatchObject({ ...content, sharedAt: null, translations: null });
    expect(card().updatedAt).toEqual(monday);
  });

  it('accepts a title, a meaning, 1 to 5 steps and 5 to 30 minutes, dropping empty steps', () => {
    expect(
      checkFamilyCardContent({ ...content, title: '  Fractions ', steps: [' Cut ', '', '  '] }),
    ).toEqual({ ok: true, value: { ...content, title: 'Fractions', steps: ['Cut'] } });
  });

  it.each([
    [{ title: ' ' }, 'title', 'required'],
    [{ title: 'x'.repeat(familyCardLimits.title + 1) }, 'title', 'too_long'],
    [{ meaning: '' }, 'meaning', 'required'],
    [{ meaning: 'x'.repeat(familyCardLimits.meaning + 1) }, 'meaning', 'too_long'],
    [{ steps: ['', ' '] }, 'steps', 'required'],
    [{ steps: ['1', '2', '3', '4', '5', '6'] }, 'steps', 'too_long'],
    [{ steps: ['x'.repeat(familyCardLimits.step + 1)] }, 'steps', 'too_long'],
    [{ minutes: 4 }, 'minutes', 'out_of_range'],
    [{ minutes: 31 }, 'minutes', 'out_of_range'],
    [{ minutes: 7.5 }, 'minutes', 'out_of_range'],
  ])('refuses %o', (change, field, code) => {
    expect(checkFamilyCardContent({ ...content, ...change })).toMatchObject({
      ok: false,
      error: { field, code },
    });
  });

  it('is shared with families when the teacher shares it, and hidden again when they stop', () => {
    const shared = shareFamilyCard(card(), tuesday);
    expect(shared).toMatchObject({ ok: true, value: { sharedAt: tuesday, updatedAt: tuesday } });
    if (!shared.ok) return;
    expect(stopSharingFamilyCard(shared.value, monday)).toMatchObject({ sharedAt: null });
  });

  it('cannot be shared while its translations are still being drafted', () => {
    const started = startCardTranslations(card(), ['es']);
    if (!started.ok) throw new Error('could not start');
    expect(shareFamilyCard(started.value, tuesday)).toMatchObject({
      ok: false,
      error: { field: 'translations', code: 'not_allowed' },
    });
  });

  it('keeps its translations when only the minutes change, and drops them when the words do', () => {
    const minutesOnly = editFamilyCard(translated(), { ...content, minutes: 15 }, tuesday);
    expect(minutesOnly).toMatchObject({ ok: true, value: { minutes: 15 } });
    expect(minutesOnly.ok && minutesOnly.value.translations?.items).toHaveLength(1);
    const reworded = editFamilyCard(translated(), { ...content, title: 'Fractions' }, tuesday);
    expect(reworded).toMatchObject({ ok: true, value: { title: 'Fractions', translations: null } });
  });

  it('stays shared after the teacher edits it, since the teacher wrote the change', () => {
    const shared = shareFamilyCard(card(), monday);
    if (!shared.ok) throw new Error('could not share');
    const edited = editFamilyCard(shared.value, { ...content, title: 'Fractions' }, tuesday);
    expect(edited).toMatchObject({ ok: true, value: { sharedAt: monday, updatedAt: tuesday } });
  });

  it('goes back to a hidden draft when the AI drafts it again', () => {
    const shared = shareFamilyCard(translated(), monday);
    if (!shared.ok) throw new Error('could not share');
    const again = redraftFamilyCard(
      shared.value,
      { ...content, title: 'Fractions' },
      'es',
      tuesday,
    );
    expect(again).toMatchObject({
      title: 'Fractions',
      language: 'es',
      sharedAt: null,
      translations: null,
      updatedAt: tuesday,
    });
  });
});

describe('a family card in other languages', () => {
  it('needs at least one language other than its own', () => {
    expect(startCardTranslations(card(), [])).toMatchObject({
      ok: false,
      error: { field: 'languages', code: 'required' },
    });
    expect(startCardTranslations(card(), ['en'])).toMatchObject({
      ok: false,
      error: { field: 'languages', code: 'required' },
    });
  });

  it('keeps the drafts for the teacher to check once they are ready', () => {
    expect(translated().translations).toMatchObject({
      status: 'ready',
      languages: ['es'],
      items: [{ language: 'es', title: 'Comparar fracciones' }],
    });
  });

  it('ignores drafts for words the teacher has changed since asking', () => {
    const started = startCardTranslations(card(), ['es']);
    if (!started.ok) throw new Error('could not start');
    const edited = editFamilyCard(started.value, { ...content, title: 'Fractions' }, tuesday);
    if (!edited.ok) throw new Error('could not edit');
    const late = finishCardTranslations(edited.value, card(), [
      { language: 'es', title: 'x', meaning: 'x', steps: ['x'] },
    ]);
    expect(late.translations).toBeNull();
    expect(failCardTranslations(edited.value, card()).translations).toBeNull();
  });

  it('records a failed attempt so the teacher can try again', () => {
    const started = startCardTranslations(card(), ['es']);
    if (!started.ok) throw new Error('could not start');
    expect(failCardTranslations(started.value, card()).translations?.status).toBe('failed');
  });

  it('takes the teacher’s changes to a draft, checked like the card itself', () => {
    const edited = editCardTranslations(translated(), [
      { language: 'es', title: ' Fracciones ', meaning: 'Comparar.', steps: ['Uno', ''] },
    ]);
    expect(edited.ok && edited.value.translations?.items).toEqual([
      { language: 'es', title: 'Fracciones', meaning: 'Comparar.', steps: ['Uno'] },
    ]);
    expect(
      editCardTranslations(translated(), [
        { language: 'fr', title: 'x', meaning: 'x', steps: ['x'] },
      ]),
    ).toMatchObject({ ok: false, error: { field: 'language', code: 'not_allowed' } });
    expect(
      editCardTranslations(translated(), [
        { language: 'es', title: '', meaning: 'x', steps: ['x'] },
      ]),
    ).toMatchObject({ ok: false, error: { field: 'title', code: 'required' } });
  });

  it('shows a family the checked translation in their language, or else the teacher’s words', () => {
    expect(familyCardIn(translated(), 'es')).toEqual({
      title: 'Comparar fracciones',
      meaning: 'Su hijo aprende a saber cuál de dos fracciones es mayor.',
      steps: ['Corten un sándwich en 4 y otro en 8.', 'Pregunte: ¿qué es más, 3/4 o 3/8?'],
      minutes: 10,
      language: 'es',
      translated: true,
    });
    expect(familyCardIn(translated(), 'fr')).toEqual({
      ...content,
      language: 'en',
      translated: false,
    });
    expect(familyCardIn(card(), 'en')).toMatchObject({ translated: false, language: 'en' });
  });
});
