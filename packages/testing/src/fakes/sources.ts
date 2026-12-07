import {
  err,
  ok,
  type GenerationId,
  type GenerationSources,
  type Result,
  type Source,
  type UserId,
} from '@thp/domain';
import type {
  DraftError,
  GenerationSourcesRepository,
  LlmError,
  SourceCache,
  SourceCheck,
  SourceFinder,
  SourceRequest,
  WebCitation,
  WebSearchClient,
  WebSearchRequest,
  WebSearchResponse,
} from '@thp/ports';

/** Answers each search with the next scripted reply; keeps what it was asked. */
export class FakeWebSearchClient implements WebSearchClient {
  readonly requests: WebSearchRequest[] = [];
  private readonly replies: Result<WebSearchResponse, LlmError>[] = [];

  replyWith(
    text: string,
    citations: readonly WebCitation[],
    searches = 1,
    results: readonly WebCitation[] = citations,
  ): this {
    this.replies.push(ok({ text, citations, results, searches, stopReason: 'end' }));
    return this;
  }

  failWith(code: LlmError['code']): this {
    this.replies.push(err({ code }));
    return this;
  }

  search(request: WebSearchRequest): Promise<Result<WebSearchResponse, LlmError>> {
    this.requests.push(request);
    return Promise.resolve(this.replies.shift() ?? err({ code: 'unavailable' }));
  }
}

export class InMemorySourceStore implements GenerationSourcesRepository, SourceCache {
  private readonly records = new Map<GenerationId, GenerationSources>();
  private readonly cache = new Map<string, { sources: readonly Source[]; at: Date }>();

  find(generationId: GenerationId) {
    return Promise.resolve(this.records.get(generationId) ?? null);
  }

  save(record: GenerationSources) {
    this.records.set(record.generationId, record);
    return Promise.resolve();
  }

  countFreshSince(teacherId: UserId, since: Date) {
    return Promise.resolve(
      [...this.records.values()].filter(
        (r) => r.teacherId === teacherId && r.fresh && r.createdAt >= since,
      ).length,
    );
  }

  get(key: string, newerThan: Date) {
    const hit = this.cache.get(key);
    return Promise.resolve(hit === undefined || hit.at < newerThan ? null : hit.sources);
  }

  put(key: string, sources: readonly Source[], at: Date) {
    this.cache.set(key, { sources, at });
    return Promise.resolve();
  }
}

export const aSource = (overrides: Partial<Source> = {}): Source => ({
  url: 'https://www.britannica.com/science/photosynthesis',
  title: 'Photosynthesis | Britannica',
  site: 'britannica.com',
  ...overrides,
});

export const someGenerationSources = (
  overrides: Partial<GenerationSources> = {},
): GenerationSources => ({
  generationId: 'gen-1' as GenerationId,
  schoolId: 'school-1' as GenerationSources['schoolId'],
  teacherId: 'teacher-1' as UserId,
  status: 'found',
  sources: [aSource()],
  unconfirmed: [],
  fresh: true,
  createdAt: new Date('2026-12-07T12:00:00Z'),
  ...overrides,
});

/** Finds fixed sources, or fails; keeps what it was asked. */
export class FakeSourceFinder implements SourceFinder {
  readonly requests: SourceRequest[] = [];

  constructor(
    private readonly outcome: Result<SourceCheck, DraftError> = ok({
      sources: [aSource()],
      unconfirmed: ['Plants eat soil.'],
    }),
  ) {}

  find(request: SourceRequest): Promise<Result<SourceCheck, DraftError>> {
    this.requests.push(request);
    return Promise.resolve(this.outcome);
  }
}
