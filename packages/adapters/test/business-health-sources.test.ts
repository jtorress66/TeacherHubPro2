import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AnthropicCostReport } from '../src/business/anthropic-cost-report.ts';
import { BunnyMonthBill } from '../src/business/bunny-month-bill.ts';
import {
  SampleAiCostSource,
  SampleIncomeSource,
  SampleMonthToDateBill,
  UnconnectedHealthSource,
} from '../src/business/sample-health-sources.ts';
import { StripeIncome } from '../src/business/stripe-income.ts';
import { fakeStripe } from './stripe/fake-stripe.ts';

// Recorded shapes, trimmed to the fields read: Stripe's balance transactions list, Anthropic's
// Admin API cost report (amounts in cents as decimal strings) and Bunny's billing details
// (amounts in dollars). Nothing calls Stripe, Anthropic or Bunny.

const server = setupServer();
beforeAll(() => {
  server.listen();
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

const from = new Date('2026-11-30T04:00:00Z');
const to = new Date('2026-12-07T04:00:00Z');

const tx = (type: string, amount: number, fee: number, currency = 'usd') => ({
  object: 'balance_transaction',
  id: `txn_${type}_${String(amount)}`,
  type,
  amount,
  fee,
  currency,
});

describe('StripeIncome', () => {
  it('adds up payments, their fees and refunds in the period, across pages', async () => {
    const { stripe, requests } = fakeStripe([
      (request) => {
        if (request.path !== '/v1/balance_transactions') return undefined;
        const after = request.params.get('starting_after');
        return after === null
          ? {
              body: {
                object: 'list',
                has_more: true,
                data: [tx('charge', 999, 59), tx('payment', 7900, 259)],
              },
            }
          : {
              body: {
                object: 'list',
                has_more: false,
                data: [
                  tx('refund', -999, 0),
                  tx('stripe_fee', -150, 0),
                  tx('payout', -5000, 0),
                  tx('charge', 500, 30, 'eur'),
                ],
              },
            };
      },
    ]);

    expect(await new StripeIncome(stripe).incomeBetween(from, to)).toEqual({
      ok: true,
      value: { grossCents: 8899, feeCents: 59 + 259 + 150, refundCents: 999 },
    });
    expect(requests[0]?.params.get('created[gte]')).toBe(String(from.getTime() / 1000));
    expect(requests[0]?.params.get('created[lt]')).toBe(String(to.getTime() / 1000));
    expect(new StripeIncome(stripe).sample).toBe(false);
  });

  it('reports a Stripe error as unavailable', async () => {
    const { stripe } = fakeStripe([
      () => ({
        status: 401,
        body: { error: { type: 'invalid_request_error', message: 'bad key' } },
      }),
    ]);
    expect(await new StripeIncome(stripe).incomeBetween(from, to)).toEqual({
      ok: false,
      error: 'unavailable',
    });
  });
});

const costApi = 'https://api.anthropic.com/v1/organizations/cost_report';
const bucket = (day: string, amounts: string[]) => ({
  starting_at: `${day}T00:00:00Z`,
  ending_at: `${day}T23:59:59Z`,
  results: amounts.map((amount) => ({ amount, currency: 'USD' })),
});

describe('AnthropicCostReport', () => {
  it('adds up the daily costs (in cents) of every page, with the Admin key', async () => {
    const seen: { key: string | null; version: string | null; query: URLSearchParams }[] = [];
    server.use(
      http.get(costApi, ({ request }) => {
        const url = new URL(request.url);
        seen.push({
          key: request.headers.get('x-api-key'),
          version: request.headers.get('anthropic-version'),
          query: url.searchParams,
        });
        return url.searchParams.get('page') === null
          ? HttpResponse.json({
              data: [bucket('2026-11-30', ['123.45', '10.10']), bucket('2026-12-01', [])],
              has_more: true,
              next_page: 'page-2',
            })
          : HttpResponse.json({
              data: [bucket('2026-12-02', ['66.6'])],
              has_more: false,
              next_page: null,
            });
      }),
    );

    const report = new AnthropicCostReport({ adminKey: 'sk-ant-admin01-test' });
    expect(await report.costCentsBetween(from, to)).toEqual({ ok: true, value: 200 });
    expect(seen[0]?.key).toBe('sk-ant-admin01-test');
    expect(seen[0]?.version).toBe('2023-06-01');
    expect(seen[0]?.query.get('starting_at')).toBe(from.toISOString());
    expect(seen[0]?.query.get('ending_at')).toBe(to.toISOString());
    expect(seen[0]?.query.get('limit')).toBe('31');
    expect(seen[1]?.query.get('page')).toBe('page-2');
  });

  it('logs why Anthropic refused, with its message and never the key', async () => {
    server.use(
      http.get(costApi, () =>
        HttpResponse.json(
          { type: 'error', error: { type: 'invalid_request_error', message: 'bad ending_at' } },
          { status: 400 },
        ),
      ),
    );
    const lines: string[] = [];
    const report = new AnthropicCostReport({
      adminKey: 'sk-ant-admin01-secret',
      log: (line) => lines.push(line),
    });
    expect(await report.costCentsBetween(from, to)).toEqual({ ok: false, error: 'unavailable' });
    expect(lines).toEqual(['Reading the Claude bill failed: HTTP 400, bad ending_at.\n']);
  });

  it('reports a refused key or an outage as unavailable', async () => {
    server.use(http.get(costApi, () => HttpResponse.json({ error: {} }, { status: 401 })));
    const report = new AnthropicCostReport({ adminKey: 'sk-ant-admin01-bad' });
    expect(await report.costCentsBetween(from, to)).toEqual({ ok: false, error: 'unavailable' });
    server.use(http.get(costApi, () => HttpResponse.error()));
    expect(await report.costCentsBetween(from, to)).toEqual({ ok: false, error: 'unavailable' });
  });
});

const bunnyApi = 'https://api.bunny.net/billing';

describe('BunnyMonthBill', () => {
  it('reads this month’s charges so far (in dollars) with the account key', async () => {
    let key: string | null = null;
    server.use(
      http.get(bunnyApi, ({ request }) => {
        key = request.headers.get('AccessKey');
        return HttpResponse.json({ Balance: 18.2, ThisMonthCharges: 1.237, BillingRecords: [] });
      }),
    );
    expect(await new BunnyMonthBill({ apiKey: 'bunny-key' }).monthToDateCents()).toEqual({
      ok: true,
      value: 124,
    });
    expect(key).toBe('bunny-key');
  });

  it('logs why Bunny refused, never the key', async () => {
    server.use(
      http.get(bunnyApi, () => HttpResponse.json({ Message: 'Unauthorized' }, { status: 401 })),
    );
    const lines: string[] = [];
    const bill = new BunnyMonthBill({ apiKey: 'bunny-secret', log: (line) => lines.push(line) });
    expect(await bill.monthToDateCents()).toEqual({ ok: false, error: 'unavailable' });
    expect(lines).toEqual([
      'Reading the Bunny bill failed: HTTP 401, Unauthorized. BUNNY_API_KEY must be the account API key.\n',
    ]);
  });

  it('reports a refused key or an odd answer as unavailable', async () => {
    server.use(http.get(bunnyApi, () => HttpResponse.json({}, { status: 401 })));
    const bill = new BunnyMonthBill({ apiKey: 'bad' });
    expect(await bill.monthToDateCents()).toEqual({ ok: false, error: 'unavailable' });
    server.use(http.get(bunnyApi, () => HttpResponse.json({ ThisMonthCharges: 'lots' })));
    expect(await bill.monthToDateCents()).toEqual({ ok: false, error: 'unavailable' });
  });
});

describe('sample and unconnected sources', () => {
  it('gives labelled sample numbers in development, and "not connected" in production', async () => {
    expect(new SampleIncomeSource().sample).toBe(true);
    expect((await new SampleIncomeSource().incomeBetween(from, to)).ok).toBe(true);
    expect((await new SampleAiCostSource().costCentsBetween(from, to)).ok).toBe(true);
    expect((await new SampleMonthToDateBill().monthToDateCents()).ok).toBe(true);

    const off = new UnconnectedHealthSource();
    expect(off.sample).toBe(false);
    expect(await off.incomeBetween()).toEqual({ ok: false, error: 'not_connected' });
    expect(await off.costCentsBetween()).toEqual({ ok: false, error: 'not_connected' });
    expect(await off.monthToDateCents()).toEqual({ ok: false, error: 'not_connected' });
  });
});
