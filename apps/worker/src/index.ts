import { setTimeout as sleep } from 'node:timers/promises';
import { businessCapCents } from '@thp/domain';
import {
  emailLinksLine,
  parseDatabaseConfig,
  parseLlmConfig,
  parseLtiConfig,
  parseMailConfig,
  parseSeoConfig,
  parseHealthConfig,
  parseTtsConfig,
  parsePictureConfig,
} from './config.ts';
import { checkClaudeKey, createJobRunner } from './container.ts';
import { runWorkerLoop } from './worker-loop.ts';

/** `pnpm --filter @thp/worker start`: runs background jobs until SIGTERM or SIGINT. */
const database = parseDatabaseConfig(process.env);
const llm = parseLlmConfig(process.env);
const tts = parseTtsConfig(process.env);
const mail = parseMailConfig(process.env);
const lti = parseLtiConfig(process.env);
const seo = parseSeoConfig(process.env);
const health = parseHealthConfig(process.env);
const pictures = parsePictureConfig(process.env);
for (const config of [database, llm, tts, mail, lti, seo, health, pictures]) {
  if (!config.ok) {
    process.stderr.write(`${config.error}\n`);
    process.exit(1);
  }
}
if (
  !database.ok ||
  !llm.ok ||
  !tts.ok ||
  !mail.ok ||
  !lti.ok ||
  !seo.ok ||
  !health.ok ||
  !pictures.ok
) {
  process.exit(1);
}

const runner = createJobRunner(
  database.value,
  llm.value,
  tts.value,
  mail.value,
  lti.value,
  businessCapCents(process.env.BUSINESS_AI_MONTHLY_CAP_CENTS),
  seo.value,
  health.value,
  pictures.value,
);
let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    stopping = true;
  });
}

process.stdout.write(
  `Worker started (${llm.value.provider} model, ${tts.value.provider} voice, ${mail.value.provider} mail).\n`,
);
process.stdout.write(`Lesson illustrations: ${pictures.value.provider}.\n`);
process.stdout.write(`${emailLinksLine(mail.value)}\n`);
process.stdout.write(`${await checkClaudeKey(llm.value)}\n`);
await runWorkerLoop({
  runNext: () => runner.runNext.execute(),
  sweep: () => runner.housekeeping(),
  sleep: (ms) => sleep(ms),
  now: () => Date.now(),
  stopped: () => stopping,
  // Only the kind of failure is printed: prompts, student work and secrets never reach the log.
  onError: (error) => {
    process.stderr.write(
      `Worker iteration failed: ${error instanceof Error ? error.name : 'unknown'}\n`,
    );
  },
});
await runner.close();
process.stdout.write('Worker stopped.\n');
