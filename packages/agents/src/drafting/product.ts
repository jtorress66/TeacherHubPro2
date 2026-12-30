import type { Language } from '@thp/domain';

// How the writers present TeacherHubPro: the same words as the website, so a blog post, a social
// post, an email and the home page all say the same thing.

/** What TeacherHubPro is called, as the website says it in each language. */
export const productNames: Readonly<Record<Language, string>> = {
  en: 'The intelligent education operating system',
  es: 'El sistema operativo educativo inteligente',
  fr: 'Le système d’exploitation éducatif intelligent',
  pt: 'O sistema operacional inteligente da educação',
  de: 'Das intelligente Betriebssystem für Bildung',
  it: 'Il sistema operativo educativo intelligente',
  zh: '智能教育操作系统',
};

/** What TeacherHubPro is, for the first line of a writer's instructions. */
export const productIs =
  'the intelligent education operating system for teachers, schools and homeschool families';

/** For text other people read: which words describe TeacherHubPro, and what is never promised. */
export const productVoice = `When you say what TeacherHubPro is, use its own name for that in the language you write in (${Object.values(productNames).join('; ')}), then say in plain words that it connects planning, teaching, grading, student support and families in one place. Never call it an AI workspace or a set of AI tools. It helps teachers improve learning, but never promise better grades or results.`;
