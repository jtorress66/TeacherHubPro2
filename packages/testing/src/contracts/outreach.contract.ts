import { describe, expect, it } from 'vitest';
import type { LeadId } from '@thp/domain';
import type { OutreachLetterRepository } from '@thp/ports';
import { anOutreachLetter } from '../fakes/outreach.ts';

const lead = (id: string) => id as LeadId;

export function outreachLetterRepositoryContract(
  name: string,
  make: () => Promise<OutreachLetterRepository>,
): void {
  describe(`${name} (OutreachLetterRepository contract)`, () => {
    it('keeps a letter, finds it, and updates it when saved again', async () => {
      const letters = await make();
      const drafting = anOutreachLetter({ status: 'drafting', subject: '', body: '' });
      await letters.save(drafting);
      expect(await letters.findById('letter-1')).toEqual(drafting);
      expect(await letters.findById('nope')).toBeNull();
      const sent = anOutreachLetter({ status: 'sent', closedAt: new Date('2026-12-11T10:00:00Z') });
      await letters.save(sent);
      expect(await letters.findById('letter-1')).toEqual(sent);
    });

    it('gives the newest letter of each lead asked for', async () => {
      const letters = await make();
      await letters.save(
        anOutreachLetter({
          id: 'old',
          leadId: lead('a'),
          createdAt: new Date('2026-12-01T00:00:00Z'),
        }),
      );
      await letters.save(
        anOutreachLetter({
          id: 'new',
          leadId: lead('a'),
          createdAt: new Date('2026-12-05T00:00:00Z'),
        }),
      );
      await letters.save(anOutreachLetter({ id: 'b1', leadId: lead('b') }));
      await letters.save(anOutreachLetter({ id: 'c1', leadId: lead('c') }));
      const latest = await letters.latestForLeads([lead('a'), lead('b'), lead('z')]);
      expect(latest.map((l) => l.id).sort()).toEqual(['b1', 'new']);
      expect(await letters.latestForLeads([])).toEqual([]);
    });
  });
}
