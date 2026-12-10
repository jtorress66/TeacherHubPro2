'use client';

import { createContext, useContext } from 'react';

/**
 * The language of the text inside a form, when AI wrote it in another language than the page
 * (for example a Spanish plan in the English app). Text fields carry it as `lang`, so screen
 * readers read the words in the right voice (WCAG 3.1.2). Labels keep the page's language.
 */
export const ContentLanguage = createContext<string | null>(null);

export const useContentLanguage = (): string | null => useContext(ContentLanguage);
