import { describe, expect, it } from 'vitest';
import type { InboxMessage } from '@thp/domain';
import type { InboxRepository } from '@thp/ports';
import { anInboxMessage } from '../fakes/inbox.ts';

const id = (value: string) => value as InboxMessage['id'];

export function inboxRepositoryContract(name: string, make: () => Promise<InboxRepository>): void {
  describe(`${name} (InboxRepository contract)`, () => {
    it('keeps an email with its draft, and finds it by id and by the provider’s id', async () => {
      const inbox = await make();
      const message = anInboxMessage();
      await inbox.save(message);
      expect(await inbox.findById(message.id)).toEqual(message);
      expect(await inbox.findByProviderId('provider-1')).toEqual(message);
      expect(await inbox.findById(id('nope'))).toBeNull();
      expect(await inbox.findByProviderId('nope')).toBeNull();
    });

    it('keeps one without a draft, Message-ID or reply', async () => {
      const inbox = await make();
      const flagged = anInboxMessage({ status: 'flagged', draft: null, messageId: null });
      await inbox.save(flagged);
      expect(await inbox.findById(flagged.id)).toEqual(flagged);
    });

    it('lists open emails oldest first, and closed ones most recently closed first', async () => {
      const inbox = await make();
      const at = (iso: string) => new Date(iso);
      await inbox.save(
        anInboxMessage({ id: id('b'), providerId: 'p-b', receivedAt: at('2026-12-02T00:00:00Z') }),
      );
      await inbox.save(
        anInboxMessage({
          id: id('a'),
          providerId: 'p-a',
          status: 'flagged',
          draft: null,
          receivedAt: at('2026-12-01T00:00:00Z'),
        }),
      );
      const replied = anInboxMessage({
        id: id('c'),
        providerId: 'p-c',
        status: 'replied',
        reply: {
          language: 'es',
          subject: 'Re: Precios',
          body: 'Hola',
          sentAt: at('2026-12-03T00:00:00Z'),
        },
        closedAt: at('2026-12-03T00:00:00Z'),
      });
      const dismissed = anInboxMessage({
        id: id('d'),
        providerId: 'p-d',
        status: 'dismissed',
        closedAt: at('2026-12-04T00:00:00Z'),
      });
      await inbox.save(replied);
      await inbox.save(dismissed);
      expect((await inbox.listOpen()).map((m) => m.id)).toEqual(['a', 'b']);
      expect((await inbox.listClosed(10)).map((m) => m.id)).toEqual(['d', 'c']);
      expect((await inbox.listClosed(1)).map((m) => m.id)).toEqual(['d']);
      expect(await inbox.findById(id('c'))).toEqual(replied);

      // Saving again updates it.
      await inbox.save({
        ...anInboxMessage({ id: id('b'), providerId: 'p-b' }),
        status: 'waiting',
      });
      expect((await inbox.findById(id('b')))?.status).toBe('waiting');
    });
  });
}
