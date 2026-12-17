import { describe, expect, it } from 'vitest';
import { profileChoices } from './profile-form.ts';

describe('the supports form', () => {
  it('reads every ticked support and every interest box', () => {
    const data = new FormData();
    data.append('supports', 'visuals');
    data.append('supports', 'extra_time');
    for (const interest of ['Baseball', '', 'Drawing']) data.append('interest', interest);

    expect(profileChoices(data)).toEqual({
      supports: ['visuals', 'extra_time'],
      interests: ['Baseball', '', 'Drawing'],
    });
  });

  it('is empty when nothing was sent', () => {
    expect(profileChoices(new FormData())).toEqual({ supports: [], interests: [] });
  });
});
