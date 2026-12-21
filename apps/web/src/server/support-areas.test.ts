import { describe, expect, it } from 'vitest';
import { parseContentForm, parsePresentationRequestForm } from './assistant-forms.ts';
import { parseRubricDraftForm } from './rubric-forms.ts';
import { supportsField } from './support-areas.ts';

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
};

describe('the learning-support switches on AI forms', () => {
  it('sends every ticked area, and nothing when none is ticked', () => {
    expect(
      supportsField(
        form([
          ['supports', 'reading'],
          ['supports', 'math'],
        ]),
      ),
    ).toEqual({ supports: ['reading', 'math'] });
    expect(supportsField(form([]))).toEqual({});
  });

  it('carries the ticked areas on assistant, presentation and rubric requests', () => {
    const ticked = form([
      ['locale', 'en'],
      ['supports', 'attention'],
    ]);
    expect(parseContentForm(ticked).input.supports).toEqual(['attention']);
    expect(parsePresentationRequestForm(ticked).input.supports).toEqual(['attention']);
    expect(parseRubricDraftForm(ticked).input.supports).toEqual(['attention']);
    expect(parseContentForm(form([['locale', 'en']])).input).not.toHaveProperty('supports');
  });
});
