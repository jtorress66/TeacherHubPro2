import { describe, expect, it } from 'vitest';
import type { GenerationId, UserId } from '@thp/domain';
import type { GenerationSourcesRepository, SourceCache } from '@thp/ports';
import { aSource, someGenerationSources } from '../fakes/sources.ts';

/** `make` returns a store whose generations gen-1, gen-2 and gen-3 exist (for real databases). */
export function sourceStoreContract(
  name: string,
  make: () => Promise<GenerationSourcesRepository & SourceCache>,
): void {
  describe(`${name} (GenerationSourcesRepository and SourceCache contract)`, () => {
    it('keeps the sources of a piece of content and updates them', async () => {
      const store = await make();
      const finding = someGenerationSources({ status: 'finding', sources: [], unconfirmed: [] });
      await store.save(finding);
      expect(await store.find('gen-1' as GenerationId)).toEqual(finding);
      const found = someGenerationSources({ unconfirmed: ['Plants eat soil.'] });
      await store.save(found);
      expect(await store.find('gen-1' as GenerationId)).toEqual(found);
      expect(await store.find('gen-9' as GenerationId)).toBeNull();
    });

    it('counts a teacher’s fresh searches since a time, not cached ones', async () => {
      const store = await make();
      const teacher = 'teacher-1' as UserId;
      await store.save(someGenerationSources());
      await store.save(
        someGenerationSources({ generationId: 'gen-2' as GenerationId, fresh: false }),
      );
      await store.save(
        someGenerationSources({
          generationId: 'gen-3' as GenerationId,
          createdAt: new Date('2026-11-20T00:00:00Z'),
        }),
      );
      expect(await store.countFreshSince(teacher, new Date('2026-12-01T00:00:00Z'))).toBe(1);
      expect(await store.countFreshSince('other' as UserId, new Date(0))).toBe(0);
    });

    it('shares sources by topic, while they are recent enough', async () => {
      const store = await make();
      const at = new Date('2026-12-07T12:00:00Z');
      expect(await store.get('es|science|4|worksheet|fotosintesis', new Date(0))).toBeNull();
      await store.put('es|science|4|worksheet|fotosintesis', [aSource()], at);
      expect(await store.get('es|science|4|worksheet|fotosintesis', new Date(0))).toEqual([
        aSource(),
      ]);
      expect(
        await store.get('es|science|4|worksheet|fotosintesis', new Date('2026-12-08T00:00:00Z')),
      ).toBeNull();
      await store.put('es|science|4|worksheet|fotosintesis', [aSource({ title: 'New' })], at);
      expect(
        (await store.get('es|science|4|worksheet|fotosintesis', new Date(0)))?.[0]?.title,
      ).toBe('New');
    });
  });
}
