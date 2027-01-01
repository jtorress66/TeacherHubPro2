import { describe, expect, it } from 'vitest';
import {
  blogCategories,
  blogKinds,
  blogSection,
  isBlogKind,
  maxImageCreditLength,
  publishProblems,
  readingMinutes,
  slugify,
  validateBlogTranslation,
  imageCreditParts,
  validateImageCredit,
  type BlogTranslation,
} from '../index.ts';

const now = new Date('2026-12-03T12:00:00Z');
const good = {
  locale: 'es' as const,
  slug: 'planes-de-leccion-en-espanol',
  title: 'Planes de lección en español, alineados a los estándares',
  description:
    'Cómo preparar una semana de clases en español con los estándares de Puerto Rico, paso a paso.',
  body: `## Por qué importa\n\n${'Un párrafo útil para maestros. '.repeat(20)}`,
  coverAlt: '',
};

describe('blog slugs', () => {
  it('turn a title into a short web address, without accents or punctuation', () => {
    expect(slugify('Planes de lección: ¿cómo empezar?')).toBe('planes-de-leccion-como-empezar');
    expect(slugify('  Grading   & feedback 101 ')).toBe('grading-feedback-101');
    expect(slugify('Über Lernziele')).toBe('uber-lernziele');
  });

  it('are empty for a title with no Latin letters, so the caller picks one', () => {
    expect(slugify('人工智能课堂')).toBe('');
  });

  it('stay under 80 characters, never ending in a dash', () => {
    const slug = slugify('word '.repeat(40));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('a blog translation', () => {
  it('keeps what was typed, trimmed', () => {
    const saved = validateBlogTranslation({ ...good, title: `  ${good.title} ` });
    expect(saved).toEqual({ ok: true, value: { ...good, body: good.body.trim() } });
  });

  it('needs a title and a valid web address', () => {
    expect(validateBlogTranslation({ ...good, title: ' ' })).toEqual({
      ok: false,
      error: { field: 'title', code: 'required' },
    });
    expect(validateBlogTranslation({ ...good, slug: 'Bad Slug!' })).toEqual({
      ok: false,
      error: { field: 'slug', code: 'invalid_format' },
    });
  });

  it('turns down a title or description too long for search results', () => {
    expect(validateBlogTranslation({ ...good, title: 'x'.repeat(121) }).ok).toBe(false);
    expect(validateBlogTranslation({ ...good, description: 'x'.repeat(301) }).ok).toBe(false);
  });
});

describe('publishing a translation', () => {
  const draft: BlogTranslation = {
    ...good,
    status: 'draft',
    publishedAt: null,
    updatedAt: now,
  };

  it('is allowed when the post is complete', () => {
    expect(publishProblems(draft, { hasCover: false })).toEqual([]);
  });

  it('lists what is missing: description, body, and a cover description when there is a cover', () => {
    expect(
      publishProblems({ ...draft, description: 'Short.', body: 'Too short.' }, { hasCover: true }),
    ).toEqual(['description', 'body', 'coverAlt']);
  });
});

describe('reading time', () => {
  it('counts about 200 words a minute, at least one', () => {
    expect(readingMinutes('word '.repeat(1000), 'en')).toBe(5);
    expect(readingMinutes('short', 'en')).toBe(1);
  });

  it('counts Chinese by characters, about 400 a minute', () => {
    expect(readingMinutes('字'.repeat(1200), 'zh')).toBe(3);
  });
});

describe('blog categories', () => {
  it('cover the themes the blog writes about', () => {
    expect(blogCategories).toEqual([
      'lesson-planning',
      'grading',
      'homeschooling',
      'families',
      'puerto-rico',
      'ai-classroom',
      'schools',
    ]);
  });
});

describe('kinds of posts', () => {
  it('are articles on the blog and free resources on their own pages', () => {
    expect(blogKinds).toEqual(['article', 'resource']);
    expect(blogSection('article')).toBe('blog');
    expect(blogSection('resource')).toBe('resources');
    expect(isBlogKind('resource')).toBe(true);
    expect(isBlogKind('video')).toBe(false);
  });
});

describe('imageCreditParts', () => {
  it.each([
    ['Imagen por Ricardo Oliveira', 'image', 'Ricardo Oliveira'],
    [
      'Image by Ana from [Pixabay](https://pixabay.com)',
      'image',
      'Ana · [Pixabay](https://pixabay.com)',
    ],
    ['Photo by Ana Ruiz on Unsplash', 'photo', 'Ana Ruiz · Unsplash'],
    [
      'Foto de [Ana](https://pixabay.com/users/ana) en Pixabay',
      'photo',
      '[Ana](https://pixabay.com/users/ana) · Pixabay',
    ],
    ['Fotografía por Ana Ruiz', 'photo', 'Ana Ruiz'],
    ['Foto: Ana Ruiz', 'photo', 'Ana Ruiz'],
    ['Photo de Ana Ruiz sur Pixabay', 'photo', 'Ana Ruiz · Pixabay'],
    ['Image de Ana Ruiz', 'image', 'Ana Ruiz'],
    ['Bild von Ana Ruiz auf Pixabay', 'image', 'Ana Ruiz · Pixabay'],
    ['Immagine di Ana Ruiz da Pixabay', 'image', 'Ana Ruiz · Pixabay'],
    ['Imagem de Ana Ruiz', 'image', 'Ana Ruiz'],
    ['图片来源：Ana Ruiz', 'image', 'Ana Ruiz'],
    ['照片：Ana Ruiz', 'photo', 'Ana Ruiz'],
  ] as const)('reads "%s" as a %s credit to "%s"', (typed, kind, credit) => {
    expect(imageCreditParts(typed)).toEqual({ kind, credit });
  });

  it('keeps a credit with no "photo by" or "image by" as typed', () => {
    expect(imageCreditParts(' Ricardo Oliveira ')).toEqual({
      kind: null,
      credit: 'Ricardo Oliveira',
    });
    expect(imageCreditParts('Fotografía Estudio Rivera')).toEqual({
      kind: null,
      credit: 'Fotografía Estudio Rivera',
    });
  });
});

describe('an image credit', () => {
  it('is tidied, may be empty, and has a length limit', () => {
    expect(validateImageCredit('  Image by Ana from [Pixabay](https://pixabay.com)  ')).toEqual({
      ok: true,
      value: 'Image by Ana from [Pixabay](https://pixabay.com)',
    });
    expect(validateImageCredit('')).toEqual({ ok: true, value: '' });
    expect(validateImageCredit('x'.repeat(maxImageCreditLength + 1))).toEqual({
      ok: false,
      error: { field: 'imageCredit', code: 'too_long' },
    });
  });
});
