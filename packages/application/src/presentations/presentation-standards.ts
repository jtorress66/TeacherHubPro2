import {
  setPresentationStandards,
  type ClassId,
  type Presentation,
  type PresentationId,
  type Result,
  type User,
} from '@thp/domain';
import type { ClassRepository, Clock, PresentationRepository } from '@thp/ports';
import { findOwned } from '../assistant/owned.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import type { UseCaseError } from '../errors.ts';

/**
 * The teacher chooses the standards their presentation teaches and the classes it is for. They
 * count as planned on those classes' curriculum maps. Only classes the teacher manages.
 */
export class SetPresentationStandards {
  constructor(
    private readonly deps: {
      readonly presentations: PresentationRepository;
      readonly classes: ClassRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly presentationId: PresentationId;
    readonly standards: readonly string[];
    readonly classIds: readonly ClassId[];
  }): Promise<Result<Presentation, UseCaseError>> {
    const { actor, standards, classIds } = input;
    const found = await findOwned(this.deps.presentations, actor, input.presentationId);
    if (!found.ok) return found;
    for (const classId of classIds) {
      const cls = await findManagedClass(this.deps.classes, actor, classId);
      if (!cls.ok) return cls;
    }
    const set = setPresentationStandards(
      found.value,
      { standards, classIds },
      this.deps.clock.now(),
    );
    if (set.ok) await this.deps.presentations.save(set.value);
    return set;
  }
}
