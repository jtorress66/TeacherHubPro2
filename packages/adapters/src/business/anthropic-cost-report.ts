import { z } from 'zod';
import { err, ok, type Result } from '@thp/domain';
import type { AiCostSource, HealthSourceError } from '@thp/ports';

export interface AnthropicCostReportConfig {
  /** An Admin API key (sk-ant-admin…), made in the Claude Console by an organization admin. */
  readonly adminKey: string;
  readonly baseUrl?: string;
  readonly timeoutMs?: number;
  /** Gets one line when Anthropic refuses, with its reason; never the key. */
  readonly log?: (line: string) => void;
}

/** Anthropic's error message from a refused request, or nothing. */
async function reasonOf(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: unknown };
  } | null;
  const message = body?.error?.message;
  return typeof message === 'string' ? `, ${message.slice(0, 300)}` : '';
}

const report = z.object({
  data: z.array(
    z.object({ results: z.array(z.object({ amount: z.string(), currency: z.string() })) }),
  ),
  has_more: z.boolean(),
  next_page: z.string().nullable(),
});

/** The most pages read for one period, so a broken cursor never loops. */
const maxPages = 10;

/**
 * What the organization's Claude use cost, from Anthropic's Admin API cost report: daily buckets
 * (UTC) whose amounts are US cents as decimal strings ("123.45" is $1.23).
 */
export class AnthropicCostReport implements AiCostSource {
  readonly sample = false;

  constructor(private readonly config: AnthropicCostReportConfig) {}

  async costCentsBetween(from: Date, to: Date): Promise<Result<number, HealthSourceError>> {
    let cents = 0;
    let page: string | null = null;
    for (let read = 0; read < maxPages; read++) {
      const url = new URL(
        '/v1/organizations/cost_report',
        this.config.baseUrl ?? 'https://api.anthropic.com',
      );
      url.searchParams.set('starting_at', from.toISOString());
      url.searchParams.set('ending_at', to.toISOString());
      url.searchParams.set('limit', '31');
      if (page !== null) url.searchParams.set('page', page);
      let body: unknown;
      try {
        const response = await fetch(url, {
          headers: { 'x-api-key': this.config.adminKey, 'anthropic-version': '2023-06-01' },
          signal: AbortSignal.timeout(this.config.timeoutMs ?? 30_000),
        });
        if (!response.ok) {
          const reason = await reasonOf(response);
          this.config.log?.(
            `Reading the Claude bill failed: HTTP ${String(response.status)}${reason}.\n`,
          );
          return err('unavailable');
        }
        body = await response.json();
      } catch {
        return err('unavailable');
      }
      const parsed = report.safeParse(body);
      if (!parsed.success) return err('unavailable');
      for (const bucket of parsed.data.data) {
        for (const result of bucket.results) {
          if (result.currency === 'USD') cents += Number(result.amount) || 0;
        }
      }
      if (!parsed.data.has_more || parsed.data.next_page === null) return ok(Math.round(cents));
      page = parsed.data.next_page;
    }
    return ok(Math.round(cents));
  }
}
