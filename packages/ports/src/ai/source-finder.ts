import type {
  GenerationId,
  GenerationSources,
  Language,
  Result,
  Source,
  UserId,
} from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

export interface SourceRequest {
  readonly topic: string;
  readonly subject: string;
  readonly grade: string;
  readonly language: Language;
  /** The content whose facts are checked: the teacher's worksheet, quiz or rubric. */
  readonly content: string;
}

export interface SourceCheck {
  readonly sources: readonly Source[];
  /** Statements no trusted source confirmed, in the content's language. */
  readonly unconfirmed: readonly string[];
}

/** Finds trusted websites that support a piece of content, and the statements none confirmed. */
export interface SourceFinder {
  find(request: SourceRequest): Promise<Result<SourceCheck, DraftError>>;
}

/** The sources asked for each piece of content; read only by its teacher (the use cases check). */
export interface GenerationSourcesRepository {
  find(generationId: GenerationId): Promise<GenerationSources | null>;
  save(record: GenerationSources): Promise<void>;
  /** Fresh searches a teacher asked for since a time (cached ones are free). */
  countFreshSince(teacherId: UserId, since: Date): Promise<number>;
}

/** Sources found for a topic, shared by every teacher who asks for the same one. */
export interface SourceCache {
  get(key: string, newerThan: Date): Promise<readonly Source[] | null>;
  put(key: string, sources: readonly Source[], at: Date): Promise<void>;
}
