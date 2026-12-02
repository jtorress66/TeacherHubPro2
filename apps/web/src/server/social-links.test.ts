import { describe, expect, it } from 'vitest';
import { socialLinks } from './social-links.ts';

describe('TeacherHubPro’s social profiles', () => {
  it('links the company page on LinkedIn and the channel on YouTube, over https', () => {
    expect(socialLinks).toEqual({
      linkedin: 'https://www.linkedin.com/company/teacherhubpro',
      youtube: 'https://www.youtube.com/channel/UCEiSkVpVz0thN9RPVPhJWMA',
    });
  });
});
