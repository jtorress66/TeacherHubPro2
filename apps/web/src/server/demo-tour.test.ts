import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { catalogs, locales } from '@thp/i18n';
import { filmedChapters, tourChapters, tourImage, tourScreens, tourSteps } from './demo-tour.ts';
import { chapterVideo } from './demo-videos.ts';

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));

const text = (locale: (typeof locales)[number], path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (node, key) => (node as Record<string, unknown> | undefined)?.[key],
      catalogs[locale],
    );

describe('the demo tour', () => {
  it('numbers its steps once each, in chapter order', () => {
    const ids = tourSteps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(tourSteps.map((s) => s.number)).toEqual(ids.map((_, i) => i + 1));
    expect(tourSteps[0]?.chapter).toBe(tourChapters[0]?.id);
  });

  it('picks one of its own screens to stand for each chapter in the overview video', () => {
    for (const chapter of tourChapters) {
      const own = tourSteps.filter((s) => s.chapter === chapter.id).map((s) => s.id);
      expect(own, chapter.id).toContain(chapter.hero);
    }
  });

  it('gives every chapter and step a title and words in every language', () => {
    for (const locale of locales) {
      for (const chapter of tourChapters) {
        expect(text(locale, `demo.chapters.${chapter.id}.title`), chapter.id).toEqual(
          expect.any(String),
        );
        expect(text(locale, `demo.chapters.${chapter.id}.intro`), chapter.id).toEqual(
          expect.any(String),
        );
      }
      for (const step of tourSteps) {
        for (const part of ['title', 'text', 'alt']) {
          expect(text(locale, `demo.steps.${step.id}.${part}`), `${locale}:${step.id}`).toEqual(
            expect.any(String),
          );
        }
      }
    }
  });

  it('has a screenshot of every step in every language', () => {
    const missing = locales.flatMap((locale) =>
      tourSteps
        .map((step) => tourImage(locale, step.id))
        .filter((src) => !existsSync(`${publicDir}${src}`)),
    );
    expect(missing).toEqual([]);
  });

  it('shows TeacherHubPro 2.0 and learning-differences support in their chapters', () => {
    const chapterOf = (id: string) => tourSteps.find((s) => s.id === id)?.chapter;
    expect(tourSteps.filter((s) => s.chapter === 'students').map((s) => s.id)).toEqual([
      'questionStandards',
      'skillGroups',
      'supportPlan',
      'followUp',
      'learningProfile',
      'learningSupports',
      'observations',
      'adaptedAssignment',
      'adaptedGame',
    ]);
    expect(tourSteps.filter((s) => s.chapter === 'growth').map((s) => s.id)).toEqual([
      'growthCoach',
      'sharedLibrary',
    ]);
    expect(['studyHelper', 'projects'].map(chapterOf)).toEqual(['learning', 'learning']);
    expect(['schoolStandards', 'findState', 'ownStandards'].map(chapterOf)).toEqual([
      'planning',
      'planning',
      'planning',
    ]);
    expect(['familyCards', 'familySupports'].map(chapterOf)).toEqual(['families', 'families']);
    expect(['schoolLearning', 'impactReport', 'privacyCenter', 'pilot'].map(chapterOf)).toEqual([
      'schools',
      'schools',
      'schools',
      'schools',
    ]);
    // Supports in a live game follow the ordinary player's screen, on the student's phone.
    const live = tourSteps.filter((s) => s.chapter === 'live').map((s) => s.id);
    expect(live.indexOf('liveSupports')).toBe(live.indexOf('livePlayer') + 1);
    expect(tourSteps.find((s) => s.id === 'liveSupports')?.device).toBe('phone');
    // Students and families see theirs on a phone.
    expect(tourSteps.find((s) => s.id === 'studyHelper')?.device).toBe('phone');
    expect(tourSteps.find((s) => s.id === 'familyCards')?.device).toBe('phone');
    expect(tourSteps.find((s) => s.id === 'familySupports')?.device).toBe('phone');
    // The new chapter follows the gradebook; growing as a teacher is the last one filmed.
    const order = tourChapters.map((c) => c.id);
    expect(order.indexOf('students')).toBe(order.indexOf('gradebook') + 1);
    expect(filmedChapters.at(-1)?.id).toBe('growth');
  });

  it('shows Courses last, with its screens only until it is filmed', () => {
    expect(tourSteps.filter((s) => s.chapter === 'courses').map((s) => [s.id, s.device])).toEqual([
      ['courseOutline', 'desktop'],
      ['courseLesson', 'desktop'],
      ['courseStudent', 'phone'],
    ]);
    // Films show their chapter's number, so a chapter without one never comes before them.
    expect(tourChapters.slice(0, filmedChapters.length)).toEqual(filmedChapters);
    expect(chapterVideo('en', 'courses')).toBeNull();
    expect(chapterVideo('en', 'growth')?.src).toMatch(/chapter-growth\.mp4$/u);
  });

  it('keeps each screenshot in its language folder, and shows students’ screens on a phone', () => {
    expect(tourImage('es', 'attendance')).toBe('/tour/es/attendance.jpg');
    expect(tourSteps.find((s) => s.id === 'studentAnswer')?.device).toBe('phone');
    expect(tourSteps.find((s) => s.id === 'gradebook')?.device).toBe('desktop');
    expect(tourScreens.phone.width).toBeLessThan(tourScreens.desktop.width);
  });
});
