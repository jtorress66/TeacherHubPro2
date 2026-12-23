import { describe, expect, it } from 'vitest';
import { parseContentForm } from './assistant-forms.ts';
import { parseGameDraftForm } from './game-forms.ts';
import { classDefaults, parsePrepForm } from './prep-forms.ts';
import { standardsField } from './standards-field.ts';

const form = (value?: string) => {
  const data = new FormData();
  data.set('locale', 'es');
  if (value !== undefined) data.set('standardsList', value);
  return data;
};

describe('the standards list on AI forms', () => {
  it('is read as sent, and left out when the form has none', () => {
    expect(standardsField(form('puerto_rico'))).toEqual({ standardsList: 'puerto_rico' });
    expect(standardsField(form(''))).toEqual({});
    expect(standardsField(form())).toEqual({});
  });

  it('reaches the assistant, the game writer and the prep agent', () => {
    const sent = form('puerto_rico');
    expect(parseContentForm(sent).input.standardsList).toBe('puerto_rico');
    expect(parseGameDraftForm(sent).input.standardsList).toBe('puerto_rico');
    expect(parsePrepForm(sent).input.standardsList).toBe('puerto_rico');
  });

  it('starts the prep agent on Spanish for a Spanish class', () => {
    expect(classDefaults({ subject: 'Español', grade: '3' }).subject).toBe('spanish');
    expect(classDefaults({ subject: 'Spanish 1', grade: null }).subject).toBe('spanish');
  });
});
