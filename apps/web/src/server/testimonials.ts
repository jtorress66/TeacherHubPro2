import { createTranslator, type Locale } from '@thp/i18n';

export type TestimonialId = 'nancy' | 'omayra' | 'johana';

/** A teacher's own words, published with their approval: never written or changed by us. */
export interface Testimonial {
  readonly id: TestimonialId;
  /** First name and initial only, as the teacher agreed. */
  readonly name: string;
  readonly language: Locale;
  readonly quote: string;
}

/** Approved by each teacher for the website (owner confirmed, 2026-12-13). */
export const testimonials: readonly Testimonial[] = [
  {
    id: 'nancy',
    name: 'Nancy F.',
    language: 'en',
    quote:
      'TeacherHubPro has helped me simplify lesson planning, organize classroom activities, and reduce the time I spend on administrative tasks. Having these tools in one platform allows me to dedicate more time to teaching and addressing my students’ individual learning needs.',
  },
  {
    id: 'omayra',
    name: 'Omayra R.',
    language: 'en',
    quote:
      'TeacherHubPro provides practical tools that make classroom management and instructional planning more efficient. Its AI-assisted features help me prepare educational materials, support student engagement, and manage my daily teaching responsibilities more effectively.',
  },
  // Written in Spanish; only typing slips and accents were fixed (owner to confirm, 2026-12-13).
  {
    id: 'johana',
    name: 'Johana G.',
    language: 'es',
    quote:
      'Entré a la aplicación. Exploré la parte de generar con IA, hice una clase, escogí estándares, creé una tarea, juego, entre otras. Encontré fácil manejar la aplicación. Generó rápido las tareas, me permitió guardar en formato PDF. Observé que genera notas, informes de puntuaciones, presentaciones. Creo que es una buena aplicación para venderla a las escuelas, puesto que está al día con la modernidad con herramientas de IA.',
  },
];

export interface ShownTestimonial {
  readonly id: TestimonialId;
  readonly name: string;
  readonly quote: string;
  readonly lang: Locale;
  /** The language the teacher wrote it in. */
  readonly from: Locale;
  /** Shown in the page's language rather than the teacher's own, and labelled so. */
  readonly translated: boolean;
}

/** The quotes for a page: in the teacher's words, or a marked translation in other languages. */
export function testimonialsFor(
  locale: Locale,
  list: readonly Testimonial[] = testimonials,
  translate: (id: TestimonialId) => string = (id) =>
    createTranslator(locale)(`marketing.testimonials.${id}`),
): ShownTestimonial[] {
  const shown = (item: Testimonial) => ({
    id: item.id,
    name: item.name,
    lang: locale,
    from: item.language,
  });
  return list.map((item) =>
    item.language === locale
      ? { ...shown(item), quote: item.quote, translated: false }
      : { ...shown(item), quote: translate(item.id), translated: true },
  );
}
