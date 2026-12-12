import { defaultGameModes } from '@thp/domain';
import {
  createDatabase,
  createPostgresRepositories,
  HmacTicketSigner,
  SystemClock,
} from '@thp/adapters';
import { createLiveCommands } from './commands.ts';
import type { RealtimeConfig } from './config.ts';
import { createLessonCommands } from './lesson-commands.ts';
import { LessonHub } from './lesson-hub.ts';
import { LiveHub } from './live-hub.ts';
import { createRealtimeServer, timerScheduler } from './server.ts';

// Composition root: the only place in the realtime app where concrete adapters are created.

export function createRealtime(config: RealtimeConfig) {
  const db = createDatabase(config.databaseUrl);
  const deps = {
    ...createPostgresRepositories(db),
    ticketSigner: new HmacTicketSigner(config.ticketSecret),
    clock: new SystemClock(),
    gameModes: defaultGameModes,
  };
  const hubs = {
    '/live': new LiveHub(createLiveCommands(deps), timerScheduler),
    '/lesson': new LessonHub(createLessonCommands(deps)),
  };
  const server = createRealtimeServer(hubs, { allowedOrigin: config.allowedOrigin });
  return { server, close: () => db.destroy() };
}
