import {
  err,
  maxSourceSearches,
  ok,
  trustedSourceDomains,
  trustedSources,
  type Result,
} from '@thp/domain';
import type {
  DraftError,
  SourceCheck,
  SourceFinder,
  SourceRequest,
  WebSearchClient,
} from '@thp/ports';
import { parseJsonObject, texts } from '../drafting/json-reply.ts';
import { languageNames } from '../drafting/language.ts';

// "Add sources (optional)" on the AI Assistant: the model searches trusted, child-safe sites for
// the content's main facts. The sources listed are the pages the search tool returned and the
// model cited, never links the model typed; the model only names what it could not confirm.

export const sourceSystemPrompt = `You check the facts of classroom content that TeacherHubPro's AI assistant wrote for a teacher, and find trusted web pages that support it.
Rules:
1. Search the web for the content's main facts. Search with the topic and the facts only: never with names of people in the content.
2. Use at most two searches. Prefer pages written for students and teachers.
3. Then reply with one JSON object only: { "supporting": string[], "unconfirmed": string[] }.
4. "supporting": the URLs, copied exactly from your search results, of up to six pages that support the content's main facts. Best first.
5. "unconfirmed": in the content's language, up to five statements from the content that no page you found supports or that a page contradicts, each copied or summed up in one short sentence. List nothing for opinions, instructions, questions or answers that depend on the student.
6. Never invent links or sources: list only pages your searches returned.`;

const maxContentLength = 6000;
const maxUnconfirmed = 5;
const maxStatementLength = 300;

/** The JSON object in a reply that may have cited text before it. */
function jsonIn(reply: string) {
  const start = reply.lastIndexOf('{');
  return start === -1 ? null : parseJsonObject(reply.slice(start));
}

function unconfirmedIn(json: ReturnType<typeof jsonIn>): string[] {
  return texts(json?.unconfirmed)
    .map((statement) => statement.trim())
    .filter((statement) => statement !== '' && statement.length <= maxStatementLength)
    .slice(0, maxUnconfirmed);
}

export class SourceAgent implements SourceFinder {
  constructor(private readonly web: WebSearchClient) {}

  async find(request: SourceRequest): Promise<Result<SourceCheck, DraftError>> {
    const prompt = [
      `Topic: ${request.topic}`,
      `Subject: ${request.subject}\nGrade: ${request.grade}\nLanguage: ${languageNames[request.language]}`,
      `The content:\n${request.content.slice(0, maxContentLength)}`,
    ].join('\n\n');
    const reply = await this.web.search({
      system: sourceSystemPrompt,
      prompt,
      allowedDomains: trustedSourceDomains,
      maxSearches: maxSourceSearches,
      maxTokens: 1500,
    });
    if (!reply.ok) return err({ code: 'ai_unavailable' });
    const json = jsonIn(reply.value.text);
    // Only pages the search tool returned: a URL the model named but the search never gave is
    // dropped, so a link is never made up.
    const named = texts(json?.supporting).flatMap((url) =>
      reply.value.results.filter((page) => page.url === url.trim()),
    );
    return ok({
      sources: trustedSources([...reply.value.citations, ...named]),
      unconfirmed: unconfirmedIn(json),
    });
  }
}
