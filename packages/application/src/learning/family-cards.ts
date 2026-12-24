import {
  checkFamilyCardText,
  classSkills,
  editCardTranslations,
  editFamilyCard,
  err,
  failCardTranslations,
  finishCardTranslations,
  languages as appLanguages,
  newFamilyCard,
  ok,
  redraftFamilyCard,
  shareFamilyCard,
  startCardTranslations,
  stopSharingFamilyCard,
  type Class,
  type ClassId,
  type FamilyCard,
  type FamilyCardEdits,
  type FamilyCardId,
  type FamilyCardText,
  type FamilyCardTextEdits,
  type FamilyCardTranslation,
  type Job,
  type JobFailure,
  type Language,
  type ParentEmail,
  type Result,
  type StandardInfo,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  FamilyCardRepository,
  FamilyCardWriter,
  IdGenerator,
  JobQueue,
  MessageTranslator,
  SampleSchoolRepository,
  SchoolRepository,
  StudentRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';
import { loadClassEvidence, type ClassEvidenceDeps } from '../students/class-evidence.ts';

export const familyCardJobKind = 'family_card.draft';
export const familyCardTranslateJobKind = 'family_card.translate';

/** One standard of a class, for the class's teacher or a school admin. */
export interface FamilyCardRef {
  readonly actor: User;
  readonly classId: ClassId;
  readonly standard: string;
}

interface CardDeps {
  readonly classes: ClassRepository;
  readonly familyCards: FamilyCardRepository;
}
type EvidenceDeps = ClassEvidenceDeps & { readonly classes: ClassRepository };
interface AiAccessDeps {
  readonly subscriptions: SubscriptionRepository;
  readonly schools: SchoolRepository;
  readonly sampleSchools: SampleSchoolRepository;
  readonly clock: Clock;
}

/** The class, if the actor manages it and the standard is one its work tests. */
async function classStandard(deps: EvidenceDeps, input: FamilyCardRef) {
  const cls = await findManagedClass(deps.classes, input.actor, input.classId);
  if (!cls.ok) return cls;
  const evidence = await loadClassEvidence(deps, cls.value);
  const tested = classSkills(evidence).some((skill) => skill.standard.code === input.standard);
  return tested ? ok(cls.value) : fail('not_found');
}

async function findCard(
  deps: CardDeps,
  input: FamilyCardRef,
): Promise<Result<FamilyCard, UseCaseError>> {
  const cls = await findManagedClass(deps.classes, input.actor, input.classId);
  if (!cls.ok) return cls;
  const card = await deps.familyCards.findByStandard(
    cls.value.schoolId,
    cls.value.id,
    input.standard,
  );
  return card === null ? fail('not_found') : ok(card);
}

/** The languages, other than `own`, that the class's families read, in the app's order. */
async function familyLanguagesOf(
  students: StudentRepository,
  cls: Class,
  own: Language,
): Promise<Language[]> {
  const roster = await students.listByClass(cls.schoolId, cls.id);
  const read = new Set(roster.map((student) => student.familyLanguage));
  return appLanguages.filter((language) => language !== own && read.has(language));
}

interface DraftPayload {
  readonly classId: ClassId;
  readonly standard: string;
  readonly language: Language;
}

/**
 * TeacherHubPro 2.0: asks the AI for a family card on one standard the class's work tests. For
 * the class's teacher or a school admin, with AI access.
 */
export class RequestFamilyCard {
  constructor(private readonly deps: EvidenceDeps & AiAccessDeps & { readonly jobs: JobQueue }) {}

  async execute(input: FamilyCardRef): Promise<Result<Job, UseCaseError>> {
    const cls = await classStandard(this.deps, input);
    if (!cls.ok) return cls;
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const payload: DraftPayload = {
      classId: cls.value.id,
      standard: input.standard,
      language: input.actor.language,
    };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: input.actor.schoolId,
        ownerId: input.actor.id,
        kind: familyCardJobKind,
        payload,
      }),
    );
  }
}

/**
 * Drafts the card and keeps it hidden from families until the teacher shares it; a new draft
 * of a card replaces its words and hides it again. The AI is sent the standard, the class's
 * subject and grade and the language: nothing about any student.
 */
export class FamilyCardHandler implements JobHandler {
  readonly kind = familyCardJobKind;

  constructor(
    private readonly deps: CardDeps &
      SchoolBookDeps & {
        readonly familyCardWriter: FamilyCardWriter;
        readonly ids: IdGenerator;
        readonly clock: Clock;
      },
  ) {}

  async handle(
    job: Job,
  ): Promise<Result<{ readonly cardId: FamilyCardId }, { readonly code: JobFailure }>> {
    const payload = job.payload as DraftPayload;
    const cls = await this.deps.classes.findById(job.schoolId, payload.classId);
    if (cls === null) return err({ code: 'failed' });
    const { code, description } = (await schoolBook(this.deps, job.schoolId)).describe(
      payload.standard,
    );
    const draft = await this.deps.familyCardWriter.write({
      standard: { code, description },
      subject: cls.subject,
      grade: cls.grade,
      language: payload.language,
    });
    if (!draft.ok) return draft;
    const now = this.deps.clock.now();
    const existing = await this.deps.familyCards.findByStandard(cls.schoolId, cls.id, code);
    const card =
      existing === null
        ? newFamilyCard(
            {
              id: this.deps.ids.next() as FamilyCardId,
              schoolId: cls.schoolId,
              classId: cls.id,
              standard: code,
              language: payload.language,
            },
            draft.value,
            now,
          )
        : redraftFamilyCard(existing, draft.value, payload.language, now);
    await this.deps.familyCards.save(card);
    return ok({ cardId: card.id });
  }
}

/** A standard's card as the teacher opens it, with the other languages its families read. */
export interface FamilyCardView {
  readonly cls: Class;
  readonly standard: StandardInfo;
  /** Null until the AI has drafted it. */
  readonly card: FamilyCard | null;
  readonly languages: readonly Language[];
}

export class GetFamilyCard {
  constructor(
    private readonly deps: EvidenceDeps & { readonly familyCards: FamilyCardRepository },
  ) {}

  async execute(input: FamilyCardRef): Promise<Result<FamilyCardView, UseCaseError>> {
    const cls = await classStandard(this.deps, input);
    if (!cls.ok) return cls;
    const card = await this.deps.familyCards.findByStandard(
      cls.value.schoolId,
      cls.value.id,
      input.standard,
    );
    return ok({
      cls: cls.value,
      standard: (await schoolBook(this.deps, input.actor.schoolId)).describe(input.standard),
      card,
      languages: await familyLanguagesOf(
        this.deps.students,
        cls.value,
        card?.language ?? input.actor.language,
      ),
    });
  }
}

/** A class's cards, most recently changed first. */
export class ListFamilyCards {
  constructor(private readonly deps: CardDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
  }): Promise<Result<readonly FamilyCard[], UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    return ok(await this.deps.familyCards.listByClass(cls.value.schoolId, cls.value.id));
  }
}

/**
 * Saves the teacher's words and their checks of the translations. New words drop the
 * translations of the old ones; a shared card stays shared, since the teacher wrote the change.
 */
export class UpdateFamilyCard {
  constructor(private readonly deps: CardDeps & { readonly clock: Clock }) {}

  async execute(
    input: FamilyCardRef & {
      readonly edits: FamilyCardEdits;
      readonly translations: readonly (FamilyCardTextEdits & { readonly language: Language })[];
    },
  ): Promise<Result<FamilyCard, UseCaseError>> {
    const found = await findCard(this.deps, input);
    if (!found.ok) return found;
    const checked =
      input.translations.length === 0
        ? found
        : editCardTranslations(found.value, input.translations);
    if (!checked.ok) return checked;
    const card = editFamilyCard(checked.value, input.edits, this.deps.clock.now());
    if (!card.ok) return card;
    await this.deps.familyCards.save(card.value);
    return card;
  }
}

/** The card's words as an email the translator keeps the shape of: one bullet per step. */
export const cardAsEmail = (text: FamilyCardText): ParentEmail => ({
  subject: text.title,
  body: `${text.meaning}\n\n${text.steps.map((step) => `• ${step}`).join('\n')}`,
});

/** The card's words back from a translated email; null if they no longer fit a card. */
export function cardFromEmail(email: ParentEmail): FamilyCardText | null {
  const lines = email.body.split('\n').map((line) => line.trim());
  const isStep = (line: string) => line.startsWith('•');
  const checked = checkFamilyCardText({
    title: email.subject,
    meaning: lines.filter((line) => line !== '' && !isStep(line)).join(' '),
    steps: lines.filter(isStep).map((line) => line.replace(/^•\s*/u, '')),
  });
  return checked.ok ? checked.value : null;
}

interface TranslatePayload {
  readonly cardId: FamilyCardId;
  /** The words as they were when the teacher asked; changed words drop the drafts. */
  readonly source: FamilyCardText;
}

/**
 * Asks the AI to draft the card in each language the class's families read, other than the
 * card's own. Needs AI access; the teacher checks the drafts before sharing.
 */
export class RequestFamilyCardTranslations {
  constructor(
    private readonly deps: CardDeps &
      AiAccessDeps & { readonly students: StudentRepository; readonly jobs: JobQueue },
  ) {}

  async execute(input: FamilyCardRef): Promise<Result<FamilyCard, UseCaseError>> {
    const found = await findCard(this.deps, input);
    if (!found.ok) return found;
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const card = found.value;
    const cls = await this.deps.classes.findById(card.schoolId, card.classId);
    if (cls === null) return fail('not_found');
    const started = startCardTranslations(
      card,
      await familyLanguagesOf(this.deps.students, cls, card.language),
    );
    if (!started.ok) return started;
    const source = started.value.translations?.source;
    if (source === undefined) return started;
    await this.deps.familyCards.save(started.value);
    await this.deps.jobs.enqueue({
      schoolId: card.schoolId,
      ownerId: input.actor.id,
      kind: familyCardTranslateJobKind,
      payload: { cardId: card.id, source } satisfies TranslatePayload,
    });
    return started;
  }
}

/** Drafts each translation and keeps them on the card for the teacher to check. */
export class TranslateFamilyCardHandler implements JobHandler {
  readonly kind = familyCardTranslateJobKind;

  constructor(
    private readonly deps: {
      readonly familyCards: FamilyCardRepository;
      readonly messageTranslator: MessageTranslator;
    },
  ) {}

  async handle(job: Job): Promise<Result<true, { readonly code: JobFailure }>> {
    const { cardId, source } = job.payload as TranslatePayload;
    const card = await this.deps.familyCards.findById(job.schoolId, cardId);
    if (card?.translations?.status !== 'running') return err({ code: 'failed' });
    const items: FamilyCardTranslation[] = [];
    for (const language of card.translations.languages) {
      const draft = await this.deps.messageTranslator.translate({
        email: cardAsEmail(source),
        from: card.language,
        to: language,
      });
      const text = draft.ok ? cardFromEmail(draft.value) : null;
      if (text === null) {
        await this.saveLatest(job, cardId, (latest) => failCardTranslations(latest, source));
        return draft.ok ? err({ code: 'failed' }) : draft;
      }
      items.push({ language, ...text });
    }
    await this.saveLatest(job, cardId, (latest) => finishCardTranslations(latest, source, items));
    return ok(true);
  }

  /** Reads the card again, so a change the teacher made meanwhile is kept. */
  private async saveLatest(job: Job, id: FamilyCardId, change: (card: FamilyCard) => FamilyCard) {
    const latest = await this.deps.familyCards.findById(job.schoolId, id);
    if (latest !== null) await this.deps.familyCards.save(change(latest));
  }
}

/** Shows the card to the class's families, and logs the teacher's approval. */
export class ShareFamilyCard {
  constructor(private readonly deps: CardDeps & ApprovalLogDeps & { readonly clock: Clock }) {}

  async execute(input: FamilyCardRef): Promise<Result<FamilyCard, UseCaseError>> {
    const found = await findCard(this.deps, input);
    if (!found.ok) return found;
    const shared = shareFamilyCard(found.value, this.deps.clock.now());
    if (!shared.ok) return shared;
    await this.deps.familyCards.save(shared.value);
    await recordApproval(this.deps, {
      actor: input.actor,
      action: 'ai_family_card_shared',
      schoolId: shared.value.schoolId,
      targetId: shared.value.id,
      classId: shared.value.classId,
    });
    return shared;
  }
}

/** Takes the card off the class's family portals; the teacher can share it again. */
export class StopSharingFamilyCard {
  constructor(private readonly deps: CardDeps & { readonly clock: Clock }) {}

  async execute(input: FamilyCardRef): Promise<Result<FamilyCard, UseCaseError>> {
    const found = await findCard(this.deps, input);
    if (!found.ok) return found;
    const stopped = stopSharingFamilyCard(found.value, this.deps.clock.now());
    await this.deps.familyCards.save(stopped);
    return ok(stopped);
  }
}
