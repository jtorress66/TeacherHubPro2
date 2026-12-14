import { describe, expect, it } from 'vitest';
import { testimonials, testimonialsFor, type Testimonial } from './testimonials.ts';

const one: Testimonial = {
  id: 'nancy',
  name: 'Nancy F.',
  language: 'en',
  quote: 'It helps me plan.',
};

describe('testimonials', () => {
  it('shows nothing until there are real, approved quotes', () => {
    expect(testimonialsFor('en', [])).toEqual([]);
  });

  it('shows a quote in its own words on a page in its language', () => {
    expect(testimonialsFor('en', [one])).toEqual([
      {
        id: 'nancy',
        name: 'Nancy F.',
        quote: 'It helps me plan.',
        lang: 'en',
        from: 'en',
        translated: false,
      },
    ]);
  });

  it('marks a quote shown in another language as translated', () => {
    const [shown] = testimonialsFor('es', [one], () => 'Me ayuda a planificar.');
    expect(shown).toMatchObject({
      quote: 'Me ayuda a planificar.',
      lang: 'es',
      from: 'en',
      translated: true,
    });
  });

  it('shows a quote written in Spanish word for word on Spanish pages, translated elsewhere', () => {
    const spanish: Testimonial = {
      id: 'johana',
      name: 'Johana G.',
      language: 'es',
      quote: 'Fácil.',
    };
    expect(testimonialsFor('es', [spanish])[0]).toMatchObject({
      quote: 'Fácil.',
      translated: false,
    });
    expect(testimonialsFor('en', [spanish], () => 'Easy.')[0]).toMatchObject({
      quote: 'Easy.',
      from: 'es',
      translated: true,
    });
  });

  it('publishes the teachers’ approved words exactly as given', () => {
    expect(testimonials.map((t) => t.name)).toEqual(['Nancy F.', 'Omayra R.', 'Johana G.']);
    expect(testimonials[2]).toMatchObject({ language: 'es' });
    expect(testimonials[2]?.quote).toMatch(/^Entré a la aplicación\./u);
    expect(testimonials[0]?.quote).toMatch(
      /^TeacherHubPro has helped me simplify lesson planning/u,
    );
    expect(testimonials[1]?.quote).toMatch(
      /manage my daily teaching responsibilities more effectively\.$/u,
    );
  });
});
