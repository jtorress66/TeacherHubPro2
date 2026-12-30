import { describe, expect, it } from 'vitest';
import { languages } from '@thp/domain';
import {
  blogPostSystemPrompt,
  blogTopicSystemPrompt,
  blogTranslationSystemPrompt,
  chatbotSystemPrompt,
  resourceTopicSystemPrompt,
  resourceWriterSystemPrompt,
} from '../index.ts';
import { briefSystemPrompt } from '../brief-writer/brief-writer.ts';
import { healthNotesSystemPrompt } from '../health-notes/health-notes.ts';
import { inboxSystemPrompt } from '../inbox-writer/inbox-writer.ts';
import { outreachSystemPrompt } from '../outreach-writer/outreach-writer.ts';
import { snippetSystemPrompt } from '../seo-writer/snippet-writer.ts';
import { socialSystemPrompt } from '../social-writer/social-writer.ts';
import { productIs, productNames, productVoice } from './product.ts';

const about = {
  chatbotSystemPrompt,
  blogTopicSystemPrompt,
  blogPostSystemPrompt,
  resourceTopicSystemPrompt,
  resourceWriterSystemPrompt,
  socialSystemPrompt,
  snippetSystemPrompt,
  outreachSystemPrompt,
  inboxSystemPrompt,
  briefSystemPrompt,
  healthNotesSystemPrompt,
};

/** Text other people read, so it must describe TeacherHubPro in the website's words. */
const published = {
  chatbotSystemPrompt,
  blogPostSystemPrompt,
  blogTranslationSystemPrompt,
  resourceWriterSystemPrompt,
  socialSystemPrompt,
  outreachSystemPrompt,
  inboxSystemPrompt,
};

describe('how the writers present TeacherHubPro', () => {
  it('tells every writer it is the intelligent education operating system', () => {
    for (const [name, prompt] of Object.entries(about)) {
      expect(prompt, name).toContain(productIs);
      expect(prompt, name).not.toContain('TeacherHubPro, an AI workspace');
      expect(prompt, name).not.toContain('TeacherHubPro is an AI workspace');
    }
  });

  it('gives the writers of published text its name in every language, and no promise of results', () => {
    for (const [name, prompt] of Object.entries(published))
      expect(prompt, name).toContain(productVoice);
    for (const language of languages) expect(productVoice).toContain(productNames[language]);
    expect(productVoice).toContain('never promise better grades or results');
  });
});
