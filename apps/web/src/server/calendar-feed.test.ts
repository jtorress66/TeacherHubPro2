import { describe, expect, it } from 'vitest';
import {
  calendarHeaders,
  calendarLabels,
  calendarToken,
  familyCalendarLabels,
  familyCalendarUrl,
} from './calendar-feed.ts';

describe('calendarToken', () => {
  const token = 'Ab9_-'.repeat(9);

  it('accepts the token with or without a trailing .ics', () => {
    expect(calendarToken(token)).toBe(token);
    expect(calendarToken(`${token}.ics`)).toBe(token);
  });

  it('refuses anything that cannot be a link token', () => {
    expect(calendarToken('')).toBeNull();
    expect(calendarToken('.ics')).toBeNull();
    expect(calendarToken('short')).toBeNull();
    expect(calendarToken(`${token}/x`)).toBeNull();
    expect(calendarToken(`${token}.txt`)).toBeNull();
    expect(calendarToken('x'.repeat(300))).toBeNull();
  });
});

describe('calendarLabels', () => {
  it('names the calendar and its entries in the teacher’s language', () => {
    const english = calendarLabels('en');
    const spanish = calendarLabels('es');

    expect(english.calendarName).toBe('TeacherHubPro: plans and due dates');
    expect(english.untitledPlan).toBe('Lesson plan');
    expect(english.due('Quiz', 'Science 5')).toBe('Due: Quiz (Science 5)');
    expect(spanish.due('Prueba', 'Ciencias 5')).toBe('Entrega: Prueba (Ciencias 5)');
    expect(spanish.noSchool('Día del Trabajo')).toBe('No hay clases: Día del Trabajo');
  });
});

describe('familyCalendarUrl', () => {
  it('is a webcal address, so a phone subscribes and keeps it up to date', () => {
    expect(familyCalendarUrl('https://teacherhubpro.com', 'tok_en', 'es')).toBe(
      'webcal://teacherhubpro.com/api/calendar/family/tok_en.ics?lang=es',
    );
    expect(familyCalendarUrl('http://localhost:3000', 'abc', 'en')).toBe(
      'webcal://localhost:3000/api/calendar/family/abc.ics?lang=en',
    );
  });
});

describe('familyCalendarLabels', () => {
  it('names a family’s school calendar after the school, in the link’s language', () => {
    expect(familyCalendarLabels('en').calendarName('Escuela Luna')).toBe(
      'Escuela Luna: school calendar',
    );
    expect(familyCalendarLabels('es').noSchool('Feriado')).toBe('No hay clases: Feriado');
  });
});

describe('calendarHeaders', () => {
  it('serves iCalendar text privately, briefly cached, and kept out of search engines', () => {
    expect(calendarHeaders).toEqual({
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="teacherhubpro.ics"',
      'Cache-Control': 'private, max-age=300',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    });
  });
});
